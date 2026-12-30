import type { DocumentReference } from "firebase/firestore";
import { observeBoard } from "./projectCards";

const listen = vi.hoisted(() => vi.fn());
vi.mock("firebase/firestore", () => ({ collection: vi.fn(), onSnapshot: listen }));

test("400 張卡片中編輯一張只重建該卡與所在清單，跨欄及刪除仍同步", () => {
  const stop = vi.fn();
  listen.mockReturnValue(stop);
  const publish = vi.fn();
  const unsubscribe = observeBoard({} as DocumentReference, publish, vi.fn());
  const cardIds = Array.from({ length: 400 }, (_, i) => String(i));
  const board = { cardIds, boardLists: ["a:A", "b:B"] };
  listen.mock.calls[0][1]({ data: () => board });
  const receive = listen.mock.calls[1][1];
  const change = (id: string, listId: string, position: number, type = "added") => ({
    type, doc: { id, data: () => ({ id, listId, position, title: type }) },
  });
  receive({ docChanges: () => cardIds.map((id, i) => change(id, i < 200 ? "a" : "b", i % 200)) });
  const original = publish.mock.calls[0][0].lists;
  receive({ docChanges: () => [change("0", "a", 0, "modified")] });
  const edited = publish.mock.calls[1][0].lists;
  expect(edited[1]).toBe(original[1]);
  expect(edited[0].cards[1]).toBe(original[0].cards[1]);
  expect(edited[0].cards[0].title).toBe("modified");
  expect(original[0].cards[0].title).toBe("added");
  receive({ docChanges: () => [change("0", "b", 200, "modified"), change("1", "a", 1, "removed")] });
  const moved = publish.mock.calls[2][0].lists;
  expect(moved[0].cards).toHaveLength(198);
  expect(moved[1].cards[200].id).toBe("0");
  receive({ docChanges: () => [change("0", "b", 399, "modified"), change("399", "b", 399, "modified")] });
  const tied = publish.mock.calls[3][0].lists;
  expect(tied[1].cards.slice(-2).map((card: { id: string }) => card.id)).toEqual(["0", "399"]);
  listen.mock.calls[0][1]({ data: () => ({ ...board, cardIds: [...cardIds.slice(1), "0"] }) });
  const reordered = publish.mock.calls[4][0].lists;
  expect(reordered[0]).toBe(tied[0]);
  expect(reordered[1].cards[200].id).toBe("0");
  receive({ docChanges: () => [change("2", "a", 2, "modified")] });
  expect(publish.mock.calls[5][0].lists[1]).toBe(reordered[1]);
  unsubscribe();
  expect(stop).toHaveBeenCalledTimes(2);
});
