import { afterAll, beforeAll, expect, test, vi } from "vitest";
import recordUsage from "../recordUsage.cjs";
import { deleteApp, initializeApp } from "firebase/app";
import {
  connectFirestoreEmulator, doc, getDocFromServer, getFirestore, runTransaction,
  serverTimestamp, setDoc, updateDoc, writeBatch,
} from "firebase/firestore";
import { prepareBoardDrag } from "../../src/pages/Project/boardDrag";
import { editBoardCard, moveIndexedCard, readBoard, readProject } from "../../src/pages/Project/projectCards";
import { startBoardDrag } from "../../src/pages/Project/saveBoardDrag";
import { updateProjectLists } from "../../src/pages/Project/updateProjectLists";

// Leave all reads, writes and retries to the real SDK. Only count application calls.
const metrics = vi.hoisted(() => ({ attempts: [], markers: 0 }));
vi.mock("firebase/firestore", async importOriginal => {
  const sdk = await importOriginal();
  return {
    ...sdk,
    updateDoc(...args) {
      if ("draggingCards" in args[1] || "draggingLists" in args[1]) metrics.markers++;
      return sdk.updateDoc(...args);
    },
    runTransaction(db, action, options) {
      return sdk.runTransaction(db, async transaction => {
        const counts = { reads: 0, writes: 0, deletes: 0 };
        metrics.attempts.push(counts);
        for (const [method, key] of Object.entries({
          get: "reads", set: "writes", update: "writes", delete: "deletes",
        })) {
          const original = transaction[method].bind(transaction);
          transaction[method] = (...args) => {
            counts[key]++;
            return original(...args);
          };
        }
        const result = await action(transaction);
        if (metrics.beforeCommit && metrics.attempts.length === 1) await metrics.beforeCommit();
        return result;
      }, options);
    },
  };
});

const clients = vi.hoisted(() => ({}));
vi.mock("../../src/firebase", () => ({ get db() { return clients.owner; } }));

const projectId = "demo-goalkit-security";
const apps = [];
beforeAll(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8088" || process.env.GCLOUD_PROJECT !== projectId) {
    throw new Error("Use npm run test:transactions with the local emulator.");
  }
  for (const uid of ["owner", "member"]) {
    const app = initializeApp({ projectId }, uid);
    apps.push(app);
    clients[uid] = getFirestore(app);
    connectFirestoreEmulator(clients[uid], "127.0.0.1", 8088, { mockUserToken: { sub: uid } });
  }
  const workspace = doc(clients.owner, "workspaces", "metrics");
  await setDoc(workspace, { id: "metrics", title: "Metrics", members: ["owner"], owner: "owner", projects: [] });
  await updateDoc(workspace, { members: ["owner", "member"] });
});
afterAll(() => Promise.all(apps.map(deleteApp)));

async function seed(size) {
  const id = "board" + size;
  const ref = doc(clients.owner, "projects", id);
  await setDoc(ref, { id, title: id, workspaceID: "metrics", lists: [], boardLists: [], cardIds: [] });
  const batch = writeBatch(clients.owner);
  const cards = Array.from({ length: size }, (_, index) => ({ id: "c" + index, title: "Card " + index }));
  const lists = [
    { id: "a", title: "A", cards: cards.slice(0, -1) },
    { id: "b", title: "B", cards: cards.slice(-1) },
    { id: "c", title: "C", cards: [] },
  ];
  batch.update(ref, { cardIds: cards.map(card => card.id), boardLists: ["a:A", "b:B", "c:C"] });
  for (const list of lists) {
    list.cards.forEach((card, position) => {
      batch.set(doc(ref, "cards", card.id), { ...card, listId: list.id, position });
    });
  }
  await batch.commit();
  return { ref, lists };
}

async function measure(label, action, reads, writes, markers = 0, deletes = 0, size = "—") {
  metrics.attempts = [];
  metrics.markers = 0;
  await action();
  recordUsage(label, size, metrics.attempts, metrics.markers);
  console.log(label, JSON.stringify({ ...metrics, retries: Math.max(0, metrics.attempts.length - 1) }));
  expect(metrics.markers).toBe(markers);
  expect(metrics.attempts).toEqual(reads ? [{ reads, writes, deletes }] : []);
}

test.each([10, 100, 399, 400])("independent cards: %i", async size => {
  const atSize = (label, action, reads, writes, markers, deletes) =>
    measure(label, action, reads, writes, markers, deletes, label === "delete" ? size + 1 : size);
  const { ref, lists } = await seed(size);
  const id = ref.id;
  const start = () => startBoardDrag(id, "c0", "LIST", "Owner");
  await atSize("cancel", () => start()(), 0, 0, 2);
  await atSize("edit", () => runTransaction(clients.owner, tx =>
    editBoardCard(tx, ref, "c0", card => ({ ...card, title: "Edited" }))), 2, 1);
  await atSize("list", () => updateProjectLists(id, {
    type: "addList", list: { id: "d", title: "D", cards: [] },
  }), 1, 1);
  const reorder = prepareBoardDrag(lists, {
    type: "BOARD", draggableId: "b", source: { droppableId: "board", index: 1 },
    destination: { droppableId: "board", index: 0 },
  });
  await atSize("reorder", () => startBoardDrag(id, "b", "BOARD", "Owner")(reorder), 1, 1, 1);

  let visible = lists;
  for (const [from, sourceIndex, to, index, moveReads] of [
    ["a", 0, "a", size - 2, 3],
    ["a", size - 2, "b", 0, 3],
    ["b", 0, "c", 0, 2],
  ]) {
    const move = prepareBoardDrag(visible, {
      type: "LIST", draggableId: "c0", source: { droppableId: from, index: sourceIndex },
      destination: { droppableId: to, index },
    });
    await atSize(from + "->" + to, () => start()(move), moveReads, 2, 1);
    const moved = await getDocFromServer(doc(clients.member, ref.path, "cards", "c0"));
    expect(moved.data()).toMatchObject({ listId: to, title: "Edited" });
    visible = move(visible);
    const { project } = await runTransaction(clients.member, tx =>
      readBoard(tx, doc(clients.member, "projects", id)));
    const ids = list => list.cards.map(card => card.id);
    expect(ids(project.lists.find(list => list.id === to))).toEqual(ids(visible.find(list => list.id === to)));
  }
  const add = () => updateProjectLists(id, { type: "addCard", listID: "a", card: { id: "new", title: "New" } });
  if (size === 400) {
    await atSize("full", () => expect(add()).rejects.toThrow("already has 400"), 1, 0);
  } else {
    await atSize("add", add, 2, 2);
    await atSize("delete", () => updateProjectLists(id, { type: "deleteCard", cardID: "new" }), 3, 1, 0, 1);
    await atSize("already removed", () => updateProjectLists(id, { type: "deleteCard", cardID: "new" }), 1, 0);
  }
  const other = doc(clients.member, "projects", id);
  const { project } = await runTransaction(clients.member, tx => readBoard(tx, other));
  expect(project.lists).toEqual([
    lists[1], { ...lists[0], cards: lists[0].cards.slice(1) },
    { ...lists[2], cards: [{ id: "c0", title: "Edited" }] },
    { id: "d", title: "D", cards: [] },
  ]);
  expect(project.draggingCards).toEqual([]);
  expect(project.draggingLists).toEqual([]);
});

test("deleting an indexed card retries when a member adds a comment before commit", async () => {
  const { ref } = await seed(8);
  const thread = doc(clients.member, ref.path, "threads", "c2");
  metrics.attempts = [];
  metrics.beforeCommit = () => setDoc(thread, {
    listIndex: 0, cardIndex: 2, changed: "reply",
    items: { reply: { author: "member", text: "Updated", time: serverTimestamp() } },
  });
  try {
    await updateProjectLists(ref.id, { type: "deleteCard", cardID: "c2" });
  } finally {
    delete metrics.beforeCommit;
  }
  recordUsage("delete with concurrent comment", 8, metrics.attempts);
  expect(metrics.attempts).toEqual([
    { reads: 3, writes: 1, deletes: 1 },
    { reads: 3, writes: 1, deletes: 2 },
  ]);
  expect((await getDocFromServer(thread)).exists()).toBe(false);
  expect((await getDocFromServer(doc(clients.member, ref.path, "cards", "c2"))).exists()).toBe(false);
  const { project } = await runTransaction(clients.member, tx => readBoard(tx, doc(clients.member, ref.path)));
  expect(project.cardIds).toEqual(["c0", "c1", "c3", "c4", "c5", "c6", "c7"]);
  expect(project.lists[0].cards.map(card => card.id)).toEqual(["c0", "c1", "c3", "c4", "c5", "c6"]);
});

test("a concurrent member edit forces a retry without losing the edit", async () => {
  const { ref, lists } = await seed(3);
  const other = doc(clients.member, ref.path, "cards", "c0");
  const move = prepareBoardDrag(lists, {
    type: "LIST", draggableId: "c0", source: { droppableId: "a", index: 0 },
    destination: { droppableId: "c", index: 0 },
  });
  metrics.attempts = [];
  metrics.markers = 0;
  metrics.beforeCommit = () => updateDoc(other, { title: "Member edit" });
  try {
    await startBoardDrag(ref.id, "c0", "LIST", "Owner")(move);
  } finally {
    delete metrics.beforeCommit;
  }
  const attempt = { reads: 2, writes: 2, deletes: 0 };
  recordUsage("move with concurrent edit", 3, metrics.attempts, metrics.markers);
  console.log("conflict", JSON.stringify({ ...metrics, retries: metrics.attempts.length - 1 }));
  expect(metrics.attempts).toEqual([attempt, attempt]);
  expect(metrics.markers).toBe(1);
  expect((await getDocFromServer(other)).data()).toMatchObject({ title: "Member edit", listId: "c", position: 399 });
});

test("legacy board: moving a card keeps the embedded format", async () => {
  const id = "legacy";
  const ref = doc(clients.owner, "projects", id);
  await setDoc(ref, { id, title: id, workspaceID: "metrics", lists: [] });
  const card = { id: "legacyCard", title: "Legacy" };
  const lists = [{ id: "a", title: "A", cards: [card] }, { id: "b", title: "B", cards: [] }];
  await updateDoc(ref, { lists });
  const move = prepareBoardDrag(lists, {
    type: "LIST", draggableId: card.id, source: { droppableId: "a", index: 0 },
    destination: { droppableId: "b", index: 0 },
  });
  await measure("legacy", () => startBoardDrag(id, card.id, "LIST", "Owner")(move), 1, 1, 1, 0, 1);
  const saved = (await getDocFromServer(doc(clients.member, ref.path))).data();
  expect(saved.cardIds).toBeUndefined();
  expect(saved.lists).toEqual([{ ...lists[0], cards: [] }, { ...lists[1], cards: [card] }]);
});

test("two members inserting at the same anchor preserve both cards and the original target", async () => {
  const { ref } = await seed(5);
  const move = (client, id) => runTransaction(client, async tx => {
    const board = doc(client, ref.path);
    const stored = await readProject(tx, board);
    await moveIndexedCard(tx, board, stored, id, { sourceId: "a", targetId: "b", after: "c4" }, {});
  });
  await Promise.all([move(clients.owner, "c0"), move(clients.member, "c1")]);
  const reload = async client => {
    const { project } = await runTransaction(client, tx => readBoard(tx, doc(client, ref.path)));
    return project.lists.map(list => list.cards.map(card => card.id));
  };
  const result = await reload(clients.owner);
  expect(await reload(clients.member)).toEqual(result);
  expect(result[0]).toEqual(["c2", "c3"]);
  expect(result[1].slice(0, 2).sort()).toEqual(["c0", "c1"]);
  expect(result[1][2]).toBe("c4");
  expect(result.flat()).toHaveLength(5);
});

test("a concurrent list addition survives an owner layout retry", async () => {
  const { ref } = await seed(9);
  metrics.attempts = [];
  metrics.beforeCommit = () => updateDoc(doc(clients.member, ref.path), {
    boardLists: ["a:A", "b:B", "c:C", "d:D"],
  });
  try {
    await updateProjectLists(ref.id, { type: "addList", list: { id: "e", title: "E", cards: [] } });
  } finally {
    delete metrics.beforeCommit;
  }
  const attempt = { reads: 1, writes: 1, deletes: 0 };
  recordUsage("concurrent lists", 9, metrics.attempts);
  expect(metrics.attempts).toEqual([attempt, attempt]);
  for (const client of [clients.owner, clients.member]) {
    const board = await getDocFromServer(doc(client, ref.path));
    expect(board.data().boardLists).toEqual(["a:A", "b:B", "c:C", "d:D", "e:E"]);
  }
});

test("a stale drag cannot move a card twice or write to a deleted list", async () => {
  const { ref, lists } = await seed(6);
  const moveTo = (id, to) => prepareBoardDrag(lists, {
    type: "LIST", draggableId: id, source: { droppableId: "a", index: 0 },
    destination: { droppableId: to, index: 0 },
  });
  const drop = (id, to) => startBoardDrag(ref.id, id, "LIST", "Owner")(moveTo(id, to));
  const other = doc(clients.member, ref.path);
  const conflict = async (id, edit, message) => {
    metrics.attempts = [];
    metrics.beforeCommit = edit;
    try {
      await expect(drop(id, "c")).rejects.toThrow(message);
      expect(metrics.attempts).toHaveLength(2);
    } finally {
      delete metrics.beforeCommit;
    }
  };
  await conflict("c0", () => {
    const batch = writeBatch(clients.member);
    batch.update(doc(other, "cards", "c0"), { listId: "b", position: 0 });
    batch.update(other, { cardIds: ["c1", "c2", "c3", "c4", "c0", "c5"] });
    return batch.commit();
  }, "changed lists");
  await conflict("c1", () => updateDoc(other, { boardLists: ["a:A", "b:B"] }), "no longer exists");
  for (const client of [clients.owner, clients.member]) {
    const { project } = await runTransaction(client, tx => readBoard(tx, doc(client, ref.path)));
    expect(project.lists.map(list => list.cards.map(card => card.id))).toEqual([
      ["c1", "c2", "c3", "c4"], ["c0", "c5"],
    ]);
    expect(project.draggingCards).toEqual([]);
  }
});

test("an unchanged card index needs no board write when there is no drag marker", async () => {
  const { ref } = await seed(4);
  await measure("same-index", () => runTransaction(clients.owner, async tx => {
    const stored = await readProject(tx, ref);
    await moveIndexedCard(tx, ref, stored, "c2", { sourceId: "a", targetId: "b", after: "c3" }, {});
  }), 3, 1, 0, 0, 4);
  const { project } = await runTransaction(clients.member, tx => readBoard(tx, doc(clients.member, ref.path)));
  expect(project.cardIds).toEqual(["c0", "c1", "c2", "c3"]);
  expect(project.lists[1].cards.map(card => card.id)).toEqual(["c2", "c3"]);
});

test("use the surviving neighbor when the next card changed lists", async () => {
  const { ref } = await seed(7);
  const other = doc(clients.member, ref.path);
  await updateDoc(doc(other, "cards", "c2"), { listId: "b" });
  await measure("fallback", () => runTransaction(clients.owner, async tx => {
    const stored = await readProject(tx, ref);
    await moveIndexedCard(tx, ref, stored, "c0", {
      sourceId: "a", targetId: "a", before: "c1", after: "c2",
    }, {});
  }), 4, 2, 0, 0, 7);
  const { project } = await runTransaction(clients.member, tx => readBoard(tx, other));
  expect(project.lists[0].cards.map(card => card.id)).toEqual(["c1", "c0", "c3", "c4", "c5"]);
});
