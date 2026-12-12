import { applyBoardAction } from "./boardActions";

const latest = [
  { id: "todo", title: "To do", cards: [{ id: "a", title: "Edited elsewhere" }, { id: "b", title: "Added elsewhere" }] },
  { id: "done", title: "Done", cards: [{ id: "c", title: "C" }] },
];

test("adding a card or list preserves changes already on the board", () => {
  const card = { id: "d", title: "My card" };
  const list = { id: "next", title: "Next", cards: [] };
  const withCard = applyBoardAction(latest, { type: "addCard", listID: "todo", card });
  expect(withCard).toEqual([{ ...latest[0], cards: [...latest[0].cards, card] }, latest[1]]);
  expect(applyBoardAction(latest, { type: "addList", list })).toEqual([...latest, list]);
});

test("deleting a card only removes that ID even if it was moved", () => {
  expect(applyBoardAction(latest, { type: "deleteCard", cardID: "c" })).toEqual([
    latest[0], { ...latest[1], cards: [] },
  ]);
  expect(applyBoardAction(latest, { type: "deleteCard", cardID: "missing" })).toBe(latest);
});

test("a new card cannot be added with an invalid title", () => {
  expect(() => applyBoardAction(latest, {
    type: "addCard", listID: "todo", card: { id: "d", title: " " },
  })).toThrow("card title");
});

test("deleting a list requires confirmation again when its cards changed", () => {
  expect(() => applyBoardAction(latest, { type: "deleteList", listID: "todo", cardIDs: ["a"] }))
    .toThrow("The list's cards changed");
  expect(applyBoardAction(latest, { type: "deleteList", listID: "todo", cardIDs: ["b", "a"] }))
    .toEqual([latest[1]]);
});

test("bulk move carries the current cards and keeps cards already at the destination", () => {
  expect(applyBoardAction(latest, { type: "moveAll", fromID: "todo", toID: "done" })).toEqual([
    { ...latest[0], cards: [] },
    { ...latest[1], cards: [...latest[1].cards, ...latest[0].cards] },
  ]);
  expect(() => applyBoardAction(latest, { type: "moveAll", fromID: "todo", toID: "missing" }))
    .toThrow("The list no longer exists");
});
