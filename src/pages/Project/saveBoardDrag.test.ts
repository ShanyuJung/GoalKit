import type { Mock } from "vitest";
import { doc, runTransaction, updateDoc } from "firebase/firestore";
import { startBoardDrag } from "./saveBoardDrag";

vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  doc: vi.fn(),
  arrayUnion: (value: unknown) => ({ add: value }),
  arrayRemove: (value: unknown) => ({ remove: value }),
  runTransaction: vi.fn(),
  updateDoc: vi.fn(),
}));

const marker = { cardID: "a", displayName: "Member" };
const latest = [{ id: "list", title: "To do", cards: [{ id: "a", title: "Latest title" }] }];
const moved = [{ ...latest[0], id: "done" }];
const transactionUpdate = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  (doc as Mock).mockReturnValue("project-ref");
  (updateDoc as Mock).mockResolvedValue(undefined);
  (runTransaction as Mock).mockImplementation((_db, apply) =>
    apply({ get: async () => ({ data: () => ({ lists: latest }) }), update: transactionUpdate })
  );
});

test("a successful drop saves position and removes the marker in one write", async () => {
  const finish = startBoardDrag("p", "a", "LIST", "Member");
  const move = vi.fn().mockReturnValue(moved);
  await finish?.(move);
  expect(move).toHaveBeenCalledWith(latest);
  expect(updateDoc).toHaveBeenCalledTimes(1);
  expect(updateDoc).toHaveBeenCalledWith("project-ref", { draggingCards: { add: marker } });
  expect(transactionUpdate).toHaveBeenCalledTimes(1);
  expect(transactionUpdate).toHaveBeenCalledWith("project-ref", {
    lists: moved, draggingCards: { remove: marker },
  });
});

test("新格式欄位換位只讀看板，保留同步新增的清單與編碼標題", async () => {
  const get = vi.fn().mockResolvedValue({ data: () => ({
    lists: [], boardLists: ["a:A%7CB", "b:B", "c:C"], cardIds: ["x", "y"],
  }) });
  (runTransaction as Mock).mockImplementationOnce((_db, apply) => apply({ get, update: transactionUpdate }));
  await startBoardDrag("p", "b", "BOARD", "Member")?.(lists => [lists[1], lists[0], lists[2]]);
  expect(get).toHaveBeenCalledTimes(1);
  expect(transactionUpdate).toHaveBeenCalledWith("project-ref", {
    boardLists: ["b:B", "a:A%7CB", "c:C"],
    draggingLists: { remove: { listID: "b", displayName: "Member" } },
  });
});

test("cancel waits for the initial marker write, then clears it without moving cards", async () => {
  let resolveMarker: () => void = () => undefined;
  (updateDoc as Mock).mockReturnValueOnce(new Promise<void>(resolve => {
    resolveMarker = resolve;
  }));
  const finish = startBoardDrag("p", "a", "LIST", "Member");
  const pending = finish?.();
  expect(updateDoc).toHaveBeenCalledTimes(1);
  resolveMarker();
  await pending;
  expect(updateDoc).toHaveBeenNthCalledWith(2, "project-ref", { draggingCards: { remove: marker } });
  expect(runTransaction).not.toHaveBeenCalled();
});

test("a rejected move attempts to clear the marker and preserves the original error", async () => {
  const failedMove = new Error("Move rejected");
  (runTransaction as Mock).mockRejectedValueOnce(failedMove);
  (updateDoc as Mock).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("Cleanup rejected"));
  const finish = startBoardDrag("p", "a", "LIST", "Member");
  await expect(finish?.(() => moved)).rejects.toBe(failedMove);
  expect(updateDoc).toHaveBeenNthCalledWith(2, "project-ref", { draggingCards: { remove: marker } });
});

test("a rejected marker write does not block the move or write an unnecessary cleanup", async () => {
  (updateDoc as Mock).mockRejectedValueOnce(new Error("Mark failed"));
  const finish = startBoardDrag("p", "a", "LIST", "Member");
  await finish?.(() => moved);
  expect(updateDoc).toHaveBeenCalledTimes(1);
  expect(transactionUpdate).toHaveBeenCalledWith("project-ref", { lists: moved });
});
