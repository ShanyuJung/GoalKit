import type { DropResult } from "@hello-pangea/dnd";
import type { ListInterface } from "../../types";
import { createDropBuffer, prepareBoardDrag } from "./boardDrag";

const visible: ListInterface[] = [
  { id: "todo", title: "To do", cards: [{ id: "a", title: "A" }, { id: "b", title: "B" }] },
  { id: "done", title: "Done", cards: [{ id: "c", title: "C" }] },
];
const drop: DropResult = {
  draggableId: "a", type: "LIST", reason: "DROP", mode: "FLUID", combine: null,
  source: { droppableId: "todo", index: 0 }, destination: { droppableId: "done", index: 0 },
};

const makeMove = (result: DropResult) => {
  const move = prepareBoardDrag(visible, result);
  if (!move) throw new Error("Expected a board move");
  return move;
};

test("a drag uses the newest card data and keeps concurrently added cards", () => {
  const latest = [
    { ...visible[0], cards: [{ id: "a", title: "Edited elsewhere" }, visible[0].cards[1]] },
    { ...visible[1], cards: [{ id: "d", title: "New card" }, visible[1].cards[0]] },
  ];
  const move = makeMove(drop);

  expect(move(latest)).toEqual([
    { ...latest[0], cards: [visible[0].cards[1]] },
    { ...latest[1], cards: [latest[1].cards[0], latest[0].cards[0], visible[1].cards[0]] },
  ]);
  expect(latest[0].cards).toHaveLength(2);
});

test("a drag rejects a card moved or deleted while the board was stale", () => {
  const move = makeMove(drop);
  expect(move([{ ...visible[0], cards: [visible[0].cards[1]] }, visible[1]])).toBeNull();
  expect(move([visible[0]])).toBeNull();
});

test("same-list reorder uses the requested position and cancellation makes no move", () => {
  const move = makeMove({ ...drop, destination: { droppableId: "todo", index: 1 } });
  expect(move(visible)?.[0].cards.map(card => card.id)).toEqual(["b", "a"]);
  expect(prepareBoardDrag(visible, { ...drop, destination: null, reason: "CANCEL" })).toBeNull();
  expect(prepareBoardDrag(visible, { ...drop, destination: drop.source })).toBeNull();
});

test("moving a list retains its newest contents and newly added lists", () => {
  const move = makeMove({
    ...drop, type: "BOARD", draggableId: "todo",
    source: { droppableId: "board", index: 0 }, destination: { droppableId: "board", index: 1 },
  });
  const updated = { ...visible[0], title: "Renamed elsewhere" };
  const added = { id: "new", title: "New", cards: [] };
  expect(move([updated, visible[1], added])).toEqual([visible[1], updated, added]);
  const buffer = createDropBuffer();
  buffer.saved(visible, move, visible);
  expect(buffer.receive([updated, visible[1]])).toEqual([visible[1], updated]);
});

test("a delayed snapshot keeps the drop but still shows edits, then releases future moves", () => {
  const buffer = createDropBuffer();
  const move = makeMove(drop);
  const edited = [{ ...visible[0], cards: [{ id: "a", title: "Updated" }, visible[0].cards[1]] }, visible[1]];
  expect(buffer.saved(visible, move, edited)).toEqual(move(edited));
  expect(buffer.receive(edited)[1].cards[0].title).toBe("Updated");
  const synced = move(edited)!;
  expect(buffer.receive(synced)).toBe(synced);
  expect(buffer.receive(visible)).toBe(visible);
});

test("a snapshot that already changed the order wins over a late save callback", () => {
  const buffer = createDropBuffer();
  const newer = [{ ...visible[0], cards: [visible[0].cards[1]] }, visible[1]];
  expect(buffer.saved(visible, makeMove(drop), newer)).toBe(newer);
  expect(buffer.receive(visible)).toBe(visible);
});

test("consecutive drops survive an intermediate snapshot without duplicating cards", () => {
  const buffer = createDropBuffer();
  const first = buffer.saved(visible, makeMove(drop), visible);
  const next = prepareBoardDrag(first, {
    ...drop, source: { droppableId: "done", index: 0 }, destination: { droppableId: "done", index: 1 },
  })!;
  const second = buffer.saved(first, next, first);
  expect(buffer.receive(visible)).toEqual(second);
  expect(buffer.receive(first)).toEqual(second);
  expect(buffer.receive(second)).toBe(second);
  expect(buffer.receive(first)).toBe(first);
});
