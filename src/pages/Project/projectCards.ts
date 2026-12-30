import {
  arrayUnion, collection, doc, onSnapshot, runTransaction, type DocumentData, type DocumentReference,
  type FirestoreError, type Transaction,
} from "firebase/firestore";
import type { CardInterface, ListInterface, ProjectInterface } from "../../types";
import { validateCardChanges } from "./cardFields";
import type { CardDrop } from "./boardDrag";

const boardCardLimit = 400;
type StoredProject = ProjectInterface & { boardLists?: string[] };
type StoredCard = Omit<CardInterface, "todo"> & { listId: string; position: number; todo?: string[] };
type BoardRef = DocumentReference<DocumentData>;

const cardRef = (ref: BoardRef, id: string) => doc(ref, "cards", id);

// Escape the list separator without changing punctuation or Unicode in displayed titles.
const encodeTitle = (title: string) => title.replaceAll("%", "%25").replaceAll("|", "%7C");
const decodeTitle = (title: string) => title.replace(/%25|%7C/g, token => token === "%25" ? "%" : "|");
const encodeLists = (lists: ListInterface[]) => lists.map(({ id, title }) => `${id}:${encodeTitle(title)}`);

const packCard = ({ todo, ...card }: CardInterface, listId: string, position: number): StoredCard => ({
  ...card, listId, position,
  ...(todo && { todo: todo.map(({ id, title, isDone }) => `${id}:${isDone ? 1 : 0}:${encodeTitle(title)}`) }),
});

const unpackCard = ({ todo, listId, position, ...card }: StoredCard): CardInterface => ({
  ...card,
  ...(todo && { todo: todo.map(entry => {
    const separator = entry.indexOf(":");
    return {
      id: entry.slice(0, separator),
      isDone: entry[separator + 1] === "1",
      title: decodeTitle(entry.slice(separator + 3)),
    };
  }) }),
});

type ListCache = Map<string, { input: StoredCard[]; list: ListInterface }>;

const restoreBoard = (
  project: StoredProject, cards: Map<string, StoredCard>,
  cache?: ListCache, unpack = unpackCard,
): ProjectInterface => {
  if (!project.cardIds) return project;

  const byList = new Map<string, StoredCard[]>();
  for (const id of project.cardIds) {
    const card = cards.get(id);
    if (!card) continue;
    const inList = byList.get(card.listId) ?? [];
    inList.push(card);
    byList.set(card.listId, inList);
  }

  const previousLists = cache && new Map(cache);
  cache?.clear();
  const lists = (project.boardLists ?? []).map(entry => {
    const separator = entry.indexOf(":");
    const id = entry.slice(0, separator);
    const title = decodeTitle(entry.slice(separator + 1));
    const items = byList.get(id) ?? [];
    // Compare index order before sorting. Positions can repeat or have gaps.
    const old = previousLists?.get(id);
    if (old?.list.title === title && old.input.length === items.length &&
        items.every((card, index) => old.input[index] === card)) {
      cache?.set(id, old);
      return old.list;
    }
    const list = { id, title, cards: [...items].sort((a, b) => a.position - b.position).map(unpack) };
    cache?.set(id, { input: items, list });
    return list;
  });
  return { ...project, lists };
};

export const observeBoard = (
  ref: BoardRef, onBoard: (board: ProjectInterface | undefined) => void, onError: (error: FirestoreError) => void,
) => {
  let project: StoredProject | undefined;
  let cards: Map<string, StoredCard> | undefined;
  let stopCards: (() => void) | undefined;
  let active = true;
  const fail = (error: FirestoreError) => {
    if (!active) return;
    active = false;
    stopCards?.();
    stopBoard();
    onError(error);
  };
  const cache: ListCache = new Map();
  const decoded = new WeakMap<StoredCard, CardInterface>();
  const unpack = (card: StoredCard) => {
    const item = decoded.get(card) ?? unpackCard(card);
    decoded.set(card, item);
    return item;
  };
  const publish = () => {
    if (!project || !cards) return;
    onBoard(restoreBoard(project, cards, cache, unpack));
  };
  const stopBoard = onSnapshot(ref, snapshot => {
    if (!active) return;
    project = snapshot.data() as StoredProject | undefined;
    if (!project?.cardIds) {
      stopCards?.();
      stopCards = undefined;
      cards = undefined;
      cache.clear();
      onBoard(project);
      return;
    }
    publish();
    stopCards ??= onSnapshot(collection(ref, "cards"), snapshot => {
      if (!active || !project?.cardIds) return;
      cards ??= new Map();
      for (const { type, doc } of snapshot.docChanges()) {
        if (type === "removed") cards.delete(doc.id);
        else cards.set(doc.id, doc.data() as StoredCard);
      }
      publish();
    }, fail);
  }, fail);

  return () => {
    if (!active) return;
    active = false;
    stopBoard();
    stopCards?.();
  };
};

// Only list creation and list reordering may use this path. Independent card
// documents are not loaded, so never pass these empty lists to writeBoard.
export async function updateBoardLayout(
  transaction: Transaction, ref: BoardRef,
  change: (lists: ListInterface[]) => ListInterface[] | null,
  fields: DocumentData = {},
) {
  const stored = (await transaction.get(ref)).data() as StoredProject | undefined;
  if (!stored) throw new Error("The board no longer exists.");
  const { lists } = restoreBoard(stored, new Map());
  const next = change(lists);
  if (!next) throw new Error("The list changed while dragging.");
  const layout = stored.cardIds ? { boardLists: encodeLists(next) } : { lists: next };
  transaction.update(ref, { ...fields, ...layout });
}

export async function readProject(transaction: Transaction, ref: BoardRef) {
  const snapshot = await transaction.get(ref);
  const project = snapshot.data() as StoredProject | undefined;
  if (!project) throw new Error("The board no longer exists.");
  return project;
}

export async function readBoard(transaction: Transaction, ref: BoardRef, stored?: StoredProject) {
  const project = stored ?? await readProject(transaction, ref);
  const cards = new Map<string, StoredCard>();
  if (project.cardIds) {
    const snapshots = await Promise.all(project.cardIds.map(id => transaction.get(cardRef(ref, id))));
    for (const card of snapshots) {
      if (card.exists()) cards.set(card.id, card.data() as StoredCard);
    }
  }
  return { project: restoreBoard(project, cards), stored: project, cards };
}

function requireDestination(project: StoredProject, id: string) {
  if (!project.boardLists?.some(entry => entry.startsWith(id + ":"))) {
    throw new Error("The destination list no longer exists.");
  }
}

// Existing readers iterate cardIds, then perform a stable sort on position.
// Equal positions therefore preserve the index order, even on older clients.
export async function moveIndexedCard(
  transaction: Transaction, ref: BoardRef, project: StoredProject, id: string,
  drop: CardDrop, fields: DocumentData,
) {
  const { sourceId, targetId, before, after } = drop;
  requireDestination(project, targetId);
  const ids = project.cardIds ?? [];
  if (!ids.includes(id)) throw new Error("Card no longer exists.");
  const target = cardRef(ref, id);
  const moved = (await transaction.get(target)).data() as StoredCard | undefined;
  if (moved?.listId !== sourceId) throw new Error("The card changed lists while dragging.");
  const next = ids.filter(key => key !== id);
  let position = boardCardLimit - 1;
  let index = before || after ? -1 : next.length;
  for (const anchorId of [after, before]) {
    if (!anchorId || !next.includes(anchorId)) continue;
    const anchor = (await transaction.get(cardRef(ref, anchorId))).data() as StoredCard | undefined;
    if (anchor?.listId !== targetId) continue;
    position = anchor.position;
    index = next.indexOf(anchorId) + (anchorId === after ? 0 : 1);
    break;
  }
  if (index < 0) throw new Error("The destination changed while dragging.");
  transaction.update(target, { listId: targetId, position });
  if (index === ids.indexOf(id)) {
    if (Object.keys(fields).length) transaction.update(ref, fields);
  } else {
    next.splice(index, 0, id);
    transaction.update(ref, { ...fields, cardIds: next });
  }
}

export async function appendIndexedCard(
  transaction: Transaction, ref: BoardRef, project: StoredProject, listId: string, card: CardInterface,
) {
  requireDestination(project, listId);
  validateCardChanges({ title: card.title });
  const ids = project.cardIds ?? [];
  if (ids.length >= boardCardLimit) throw new Error("This board already has 400 cards.");
  const target = cardRef(ref, card.id);
  if (ids.includes(card.id) || (await transaction.get(target)).exists()) throw new Error("Card already exists.");
  transaction.set(target, packCard(card, listId, boardCardLimit - 1));
  transaction.update(ref, { cardIds: arrayUnion(card.id) });
}

export const editBoardCard = async (
  transaction: Transaction, ref: BoardRef, id: string, edit: (card: CardInterface) => CardInterface,
) => {
  const snapshot = await transaction.get(ref);
  const project = snapshot.data() as StoredProject | undefined;
  if (!project) throw new Error("The board no longer exists.");
  if (project.cardIds) {
    if (!project.cardIds.includes(id)) throw new Error("Card no longer exists.");
    const target = cardRef(ref, id);
    const stored = (await transaction.get(target)).data() as StoredCard | undefined;
    if (!stored) throw new Error("Card no longer exists.");
    const old = unpackCard(stored);
    const next = edit(old);
    if (next !== old) transaction.set(target, packCard(next, stored.listId, stored.position));
    return;
  }
  const list = project.lists.find(entry => entry.cards.some(card => card.id === id));
  const old = list?.cards.find(card => card.id === id);
  if (!old || !list) throw new Error("Card no longer exists.");
  const next = edit(old);
  if (next === old) return;
  transaction.update(ref, { lists: project.lists.map(entry => entry === list
    ? { ...list, cards: list.cards.map(card => card === old ? next : card) }
    : entry) });
};

const layoutsMatch = (a: ListInterface[], b: ListInterface[]) =>
  a.length === b.length && a.every((list, index) => list.id === b[index].id && list.title === b[index].title);

export function writeBoard(
  transaction: Transaction, ref: BoardRef, current: Awaited<ReturnType<typeof readBoard>>,
  lists: ListInterface[] | undefined, fields: DocumentData = {},
) {
  const patch = { ...fields };
  if (lists && lists !== current.project.lists) {
    if (!current.stored.cardIds) {
      patch.lists = lists;
    } else {
      const previous = new Map(current.project.lists.flatMap(list => list.cards.map(card => [card.id, card])));
      const next = new Map<string, { card: CardInterface; listId: string; position: number }>();
      const oldLists = new Map(current.project.lists.map(list => [list.id, list]));
      for (const list of lists) {
        // Removing a card or editing a tag does not require renumbering survivors.
        const survivors = new Set(list.cards.map(card => card.id));
        const prior = oldLists.get(list.id)?.cards.filter(card => survivors.has(card.id)) ?? [];
        const sameOrder = list.cards.every((card, index) => card.id === prior[index]?.id);
        list.cards.forEach((card, index) => {
          const position = sameOrder ? current.cards.get(card.id)?.position ?? index : index;
          next.set(card.id, { card, listId: list.id, position });
        });
      }
      if (next.size > boardCardLimit) throw new Error("This board already has 400 cards.");

      const ids = new Set(current.stored.cardIds);
      const cardIds = [...current.stored.cardIds.filter(id => next.has(id)), ...[...next.keys()].filter(id => !ids.has(id))];
      if (cardIds.length !== current.stored.cardIds.length || cardIds.some(id => !ids.has(id))) patch.cardIds = cardIds;
      if (!layoutsMatch(current.project.lists, lists)) {
        patch.boardLists = encodeLists(lists);
      }
      for (const [id, { card, listId, position }] of next) {
        const old = current.cards.get(id);
        if (!old || previous.get(id) !== card || old.listId !== listId || old.position !== position) {
          transaction.set(cardRef(ref, id), packCard(card, listId, position));
        }
      }
      for (const id of current.cards.keys()) {
        if (!next.has(id)) transaction.delete(cardRef(ref, id));
      }
    }
  }
  if (Object.keys(patch).length) transaction.update(ref, patch);
}

export const upgradeBoardCards = (ref: BoardRef) => runTransaction(ref.firestore, async transaction => {
  const { stored } = await readBoard(transaction, ref);
  if (stored.cardIds) return;
  for (const list of stored.lists) {
    for (const { id, ...fields } of list.cards) {
      try {
        validateCardChanges(fields);
      } catch {
        throw new Error(`Check the fields on card ${id} before upgrading.`);
      }
    }
  }
  const cards = stored.lists.flatMap(list => list.cards.map((card, position) => packCard(card, list.id, position)));
  if (cards.length > boardCardLimit) throw new Error("This board has more than 400 cards.");
  if (new Set(cards.map(card => card.id)).size !== cards.length) throw new Error("This board has duplicate card IDs.");
  for (const card of cards) transaction.set(cardRef(ref, card.id), card);
  transaction.update(ref, { lists: [], boardLists: encodeLists(stored.lists), cardIds: cards.map(card => card.id) });
});
