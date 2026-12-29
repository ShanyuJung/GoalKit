import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { deleteApp, initializeApp } from "firebase/app";
import {
  connectFirestoreEmulator, doc, getDocFromServer, getFirestore, runTransaction,
  setDoc, updateDoc, writeBatch,
} from "firebase/firestore";
import { prepareBoardDrag } from "../../src/pages/Project/boardDrag";
import { editBoardCard, readBoard } from "../../src/pages/Project/projectCards";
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

async function measure(label, action, reads, writes, markers = 0, deletes = 0) {
  metrics.attempts = [];
  metrics.markers = 0;
  await action();
  console.log(label, JSON.stringify({ ...metrics, retries: Math.max(0, metrics.attempts.length - 1) }));
  expect(metrics.markers).toBe(markers);
  expect(metrics.attempts).toEqual(reads ? [{ reads, writes, deletes }] : []);
}

test.each([10, 100, 399, 400])("independent cards: %i", async size => {
  const { ref, lists } = await seed(size);
  const id = ref.id;
  const reads = size + 1;
  const start = () => startBoardDrag(id, "c0", "LIST", "Owner");
  await measure("cancel", () => start()(), 0, 0, 2);
  await measure("edit", () => runTransaction(clients.owner, tx =>
    editBoardCard(tx, ref, "c0", card => ({ ...card, title: "Edited" }))), 2, 1);
  await measure("list", () => updateProjectLists(id, {
    type: "addList", list: { id: "d", title: "D", cards: [] },
  }), 1, 1);
  const reorder = prepareBoardDrag(lists, {
    type: "BOARD", draggableId: "b", source: { droppableId: "board", index: 1 },
    destination: { droppableId: "board", index: 0 },
  });
  await measure("reorder", () => startBoardDrag(id, "b", "BOARD", "Owner")(reorder), 1, 1, 1);

  let visible = lists;
  for (const [from, sourceIndex, to, index, writes] of [
    ["a", 0, "a", size - 2, size], // All cards in A move, plus the marker cleanup.
    ["a", size - 2, "b", 0, 3],
    ["b", 0, "c", 0, 3],
  ]) {
    const move = prepareBoardDrag(visible, {
      type: "LIST", draggableId: "c0", source: { droppableId: from, index: sourceIndex },
      destination: { droppableId: to, index },
    });
    await measure(from + "->" + to, () => start()(move), reads, writes, 1);
    const moved = await getDocFromServer(doc(clients.member, ref.path, "cards", "c0"));
    expect(moved.data()).toMatchObject({ listId: to, position: index, title: "Edited" });
    visible = move(visible);
  }
  const add = () => updateProjectLists(id, { type: "addCard", listID: "a", card: { id: "new", title: "New" } });
  if (size === 400) {
    await measure("full", () => expect(add()).rejects.toThrow("already has 400"), reads, 0);
  } else {
    await measure("add", add, reads, 2);
    await measure("delete", () => updateProjectLists(id, { type: "deleteCard", cardID: "new" }), reads + 2, 1, 0, 1);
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
  const attempt = { reads: 4, writes: 3, deletes: 0 };
  console.log("conflict", JSON.stringify({ ...metrics, retries: metrics.attempts.length - 1 }));
  expect(metrics.attempts).toEqual([attempt, attempt]);
  expect(metrics.markers).toBe(1);
  expect((await getDocFromServer(other)).data()).toMatchObject({ title: "Member edit", listId: "c", position: 0 });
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
  await measure("legacy", () => startBoardDrag(id, card.id, "LIST", "Owner")(move), 1, 1, 1);
  const saved = (await getDocFromServer(doc(clients.member, ref.path))).data();
  expect(saved.cardIds).toBeUndefined();
  expect(saved.lists).toEqual([{ ...lists[0], cards: [] }, { ...lists[1], cards: [card] }]);
});
