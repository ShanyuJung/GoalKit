import { act, renderHook } from "@testing-library/react";
import { useBoardComments } from "./useBoardComments";

const listen = vi.hoisted(() => vi.fn());
vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  collection: (_db: unknown, ...segments: string[]) => segments.join("/"),
  query: (path: string, count: number) => ({ path, count }),
  limit: (count: number) => count,
  onSnapshot: listen,
}));

const snapshot = (metadata = {}, size = 1) => ({
  metadata,
  size,
  docs: [{ id: "card", data: () => ({ items: {
    older: { text: "A", time: { seconds: 5, nanoseconds: 1 } },
    newer: { text: "B", time: { seconds: 5, nanoseconds: 2 } },
  } }) }],
});

beforeEach(() => listen.mockReset().mockImplementation(() => vi.fn()));

test("只排序異動留言，待寫入快照之後重新取得完整內容", () => {
  const { result } = renderHook(() => useBoardComments("one"));
  const receive = listen.mock.calls[0][2];
  act(() => receive(snapshot()));
  const original = result.current.threads;
  const other = { ...snapshot().docs[0], id: "other" };
  const change = (type: string) => receive({
    ...snapshot(), docChanges: () => [{ type, doc: other }],
  });
  act(() => change("added"));
  expect(original?.has("other")).toBe(false);
  expect(result.current.threads?.get("card")).toBe(original?.get("card"));
  expect(result.current.threads?.get("other")).toHaveLength(2);
  act(() => change("removed"));
  expect(result.current.threads?.has("other")).toBe(false);
  act(() => receive(snapshot({ hasPendingWrites: true })));
  act(() => receive({ ...snapshot(), docs: [other], docChanges: () => [] }));
  expect([...result.current.threads!.keys()]).toEqual(["other"]);
});

test("每個看板共用單一監聽，切換看板或撤權後不保留上一份留言", () => {
  const { result, rerender, unmount } = renderHook((id: string) => useBoardComments(id), { initialProps: "one" });
  const [request, , receive, fail] = listen.mock.calls[0];
  expect(request).toEqual({ path: "projects/one/threads", count: 401 });
  rerender("one");
  expect(listen).toHaveBeenCalledTimes(1);
  act(() => receive(snapshot({ fromCache: true })));
  expect(result.current.threads).toBeUndefined();
  act(() => receive(snapshot()));
  expect(result.current.threads?.get("card")?.map(item => item.text)).toEqual(["B", "A"]);
  rerender("two");
  expect(listen.mock.results[0].value).toHaveBeenCalledOnce();
  act(() => { receive(snapshot()); fail({}); });
  expect(result.current.threads).toBeUndefined();
  expect(result.current.error).toBeUndefined();
  const [, , second, denied] = listen.mock.calls[1];
  act(() => second(snapshot()));
  act(() => denied({ code: "permission-denied" }));
  expect(result.current.threads).toBeUndefined();
  expect(result.current.error).toMatch(/access/);
  unmount();
  expect(listen.mock.results[1].value).toHaveBeenCalledOnce();
});

test("略過待確認寫入，超過上限不顯示不完整統計，重試後清除錯誤", () => {
  const { result } = renderHook(() => useBoardComments("one"));
  const receive = listen.mock.calls[0][2];
  act(() => receive(snapshot({ hasPendingWrites: true })));
  expect(result.current.threads).toBeUndefined();
  act(() => receive(snapshot({}, 401)));
  expect(result.current.error).toContain("400");
  expect(result.current.threads).toBeUndefined();
  act(() => result.current.retry());
  expect(listen.mock.results[0].value).toHaveBeenCalledOnce();
  act(() => listen.mock.calls[1][2](snapshot()));
  expect(result.current.error).toBeUndefined();
  expect(result.current.threads?.get("card")).toHaveLength(2);
});
