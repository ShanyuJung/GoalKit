import { runTransaction } from "firebase/firestore";
import { ListInterface } from "../../types";
import { updateCard } from "./updateCard";

jest.mock("../../firebase", () => ({ db: {} }));
jest.mock("firebase/firestore", () => ({ doc: jest.fn(), runTransaction: jest.fn() }));

const snapshot = (lists: ListInterface[]) => ({
  data: () => ({ lists }),
});

test("a transaction retry preserves another member's edit and follows a moved card", async () => {
  const original = [{ id: "todo", title: "To do", cards: [
    { id: "a", title: "A" }, { id: "b", title: "B" },
  ] }];
  const latest = [
    { id: "todo", title: "To do", cards: [{ id: "b", title: "B edited" }] },
    { id: "done", title: "Done", cards: [{ id: "a", title: "A", description: "Other edit" }] },
  ];
  const firstUpdate = jest.fn();
  const retryUpdate = jest.fn();
  (runTransaction as jest.Mock).mockImplementation(async (_db, callback) => {
    await callback({ get: async () => snapshot(original), update: firstUpdate });
    await callback({ get: async () => snapshot(latest), update: retryUpdate });
  });

  await updateCard("project", "a", () => ({ title: "A edited" }));
  expect(firstUpdate).toHaveBeenCalledTimes(1);
  expect(retryUpdate).toHaveBeenCalledWith(undefined, {
    lists: [latest[0], { ...latest[1], cards: [
      { id: "a", title: "A edited", description: "Other edit" },
    ] }],
  });
});

test("a card deleted by another member is never recreated", async () => {
  const update = jest.fn();
  (runTransaction as jest.Mock).mockImplementation((_db, callback) =>
    callback({ get: async () => snapshot([]), update })
  );

  await expect(updateCard("project", "deleted", () => ({ title: "New title" })))
    .rejects.toThrow("Card no longer exists.");
  expect(update).not.toHaveBeenCalled();
});

test("editing a title still works when an unchanged legacy date is incomplete", async () => {
  const card = { id: "a", title: "Old title", time: { start: 100 } };
  const list = { id: "l", title: "List", cards: [card] };
  const update = jest.fn();
  (runTransaction as jest.Mock).mockImplementation((_db, callback) =>
    callback({ get: async () => snapshot([list]), update })
  );
  await updateCard("project", "a", () => ({ title: "New title" }));
  expect(update).toHaveBeenCalledWith(undefined, {
    lists: [{ ...list, cards: [{ ...card, title: "New title" }] }],
  });
});

test("invalid changes are rejected before the transaction writes", async () => {
  const update = jest.fn();
  (runTransaction as jest.Mock).mockImplementation((_db, callback) =>
    callback({ get: async () => snapshot([
      { id: "l", title: "List", cards: [{ id: "a", title: "A" }] },
    ]), update })
  );
  await expect(updateCard("project", "a", () => ({ time: { start: 200, deadline: 100 } })))
    .rejects.toThrow("later deadline");
  expect(update).not.toHaveBeenCalled();
});
