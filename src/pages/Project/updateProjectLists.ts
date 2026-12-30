import { doc, runTransaction } from "firebase/firestore";
import { db } from "../../firebase";
import { applyBoardAction, type BoardAction } from "./boardActions";
import { appendIndexedCard, readBoard, readProject, updateBoardLayout, writeBoard } from "./projectCards";

export const updateProjectLists = (
  projectID: string,
  action: BoardAction,
  indexedUserID?: string,
) => {
  if (indexedUserID && /^[\w-]+$/.test(projectID) && (action.type === "moveAll" || action.type === "deleteList")) {
    return import("./indexedListTransaction").then(({ updateIndexedList }) =>
      updateIndexedList(projectID, action, indexedUserID));
  }
  const projectRef = doc(db, "projects", projectID);
  return runTransaction(db, async transaction => {
    if (action.type === "addList" && !action.list.cards.length) {
      return updateBoardLayout(transaction, projectRef, lists => applyBoardAction(lists, action));
    }
    const stored = await readProject(transaction, projectRef);
    if (action.type === "addCard" && stored.cardIds) {
      return appendIndexedCard(transaction, projectRef, stored, action.listID, action.card);
    }
    if (action.type === "deleteCard" && stored.cardIds) {
      const id = action.cardID;
      if (!stored.cardIds.includes(id)) return;
      // Preserve the remaining index order and retry if a comment arrives during deletion.
      const [card, thread] = await Promise.all([
        transaction.get(doc(projectRef, "cards", id)),
        transaction.get(doc(projectRef, "threads", id)),
      ]);
      if (!card.exists()) return;
      if (thread.exists()) transaction.delete(thread.ref);
      transaction.delete(card.ref);
      transaction.update(projectRef, { cardIds: stored.cardIds.filter(key => key !== id) });
      return;
    }
    const current = await readBoard(transaction, projectRef, stored);
    const { lists, cardIds } = current.project;
    const next = applyBoardAction(lists, action);
    if (next !== lists && (action.type === "deleteList" || action.type === "deleteCard")) {
      const listIndex = lists.findIndex(list => action.type === "deleteList"
        ? list.id === action.listID : list.cards.some(card => card.id === action.cardID));
      const removed = lists[listIndex].cards.flatMap((card, index) =>
        action.type === "deleteList" || card.id === action.cardID ? [[card.id, index] as const] : []);
      // Reading before deletion makes a concurrent post retry against the latest board.
      const threads = await Promise.all(removed.map(([id]) => transaction.get(doc(projectRef, "threads", id))));
      const existing = threads.filter(thread => thread.exists());
      for (const thread of existing) transaction.delete(thread.ref);
      if (!cardIds && existing.length) {
        writeBoard(transaction, projectRef, current, next, {
          legacyRemoval: { listIndex, cardIndices: Object.fromEntries(removed) },
        });
        return;
      }
    }
    writeBoard(transaction, projectRef, current, next);
  });
};
