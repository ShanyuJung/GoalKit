import type { Mock } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { getDocs, onSnapshot } from "firebase/firestore";
import { useChatMessages, useWorkspaceChat } from "./useChatMessages";

vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  doc: vi.fn(), collection: vi.fn(), query: vi.fn(), orderBy: vi.fn(),
  limit: vi.fn(), startAfter: vi.fn(), getDocs: vi.fn(), onSnapshot: vi.fn(),
}));
const snapshotDoc = (n: number, pending = false) => ({
  id: String(n), metadata: { hasPendingWrites: pending },
  data: () => ({ userID: "member", message: String(n), time: { toMillis: () => n } }),
});
const page = (numbers: number[]) => ({
  docs: numbers.map(n => snapshotDoc(n)), size: numbers.length, metadata: { fromCache: false },
});
const emit = (snapshot: unknown) => act(() => (onSnapshot as Mock).mock.calls.slice(-1)[0][2](snapshot));
beforeEach(() => {
  vi.clearAllMocks();
  (onSnapshot as Mock).mockReturnValue(vi.fn());
});

test("a workspace reads no messages until chat is opened and reuses the listener on reopen", () => {
  const unsubscribe = vi.fn();
  (onSnapshot as Mock).mockReturnValue(unsubscribe);
  const { result, rerender } = renderHook(({ id }) => useWorkspaceChat(id, true), {
    initialProps: { id: "a" },
  });
  expect(onSnapshot).not.toHaveBeenCalled();
  expect(result.current.isOpen).toBe(false);

  act(() => result.current.toggleChat());
  expect(onSnapshot).toHaveBeenCalledTimes(2);
  expect(result.current.isOpen).toBe(true);
  act(() => result.current.closeChat());
  expect(result.current.isOpen).toBe(false);
  act(() => result.current.toggleChat());
  expect(onSnapshot).toHaveBeenCalledTimes(2);

  rerender({ id: "b" });
  expect(unsubscribe).toHaveBeenCalledTimes(2);
  expect(result.current.isOpen).toBe(false);
  expect(onSnapshot).toHaveBeenCalledTimes(2);
  rerender({ id: "a" });
  expect(result.current.isOpen).toBe(false);
  expect(onSnapshot).toHaveBeenCalledTimes(2);
});

test("閒置時收到工作區撤權通知會清除對話，舊的訊息回呼不能恢復內容", () => {
  const stopWorkspace = vi.fn();
  const stopMessages = vi.fn();
  vi.mocked(onSnapshot).mockReturnValueOnce(stopWorkspace).mockReturnValueOnce(stopMessages);
  const { result } = renderHook(() => useWorkspaceChat("a", true, "alex"));
  act(() => result.current.toggleChat());
  const [, , membership, denied] = (onSnapshot as Mock).mock.calls[0];
  emit({ ...page([1]), metadata: { fromCache: true } });
  expect(result.current.messages).toEqual([]);
  act(() => membership({ metadata: {}, exists: () => true, data: () => ({ members: ["alex"] }) }));
  emit(page([2]));
  expect(result.current.messages.map(message => message.id)).toEqual(["2"]);
  act(() => result.current.closeChat());
  act(() => denied({ code: "permission-denied" }));
  emit(page([3]));
  expect(result.current.accessLost).toBe(true);
  expect(result.current.messages).toEqual([]);
  expect(stopWorkspace).toHaveBeenCalledOnce();
  expect(stopMessages).toHaveBeenCalledOnce();
});

test("成員清單只採信伺服器確認的撤權結果", () => {
  const { result } = renderHook(() => useWorkspaceChat("a", true, "alex"));
  act(() => result.current.toggleChat());
  const membership = (onSnapshot as Mock).mock.calls[0][2];
  const removed = { exists: () => true, data: () => ({ members: ["casey"] }) };
  emit(page([1]));
  act(() => membership({ ...removed, metadata: { fromCache: true } }));
  act(() => membership({ ...removed, metadata: { hasPendingWrites: true } }));
  expect(result.current.messages).toHaveLength(1);
  act(() => membership({ ...removed, metadata: {} }));
  expect(result.current.accessLost).toBe(true);
  expect(result.current.messages).toEqual([]);
});
test("history pages merge without duplicate messages and survive live window changes", async () => {
  const { result } = renderHook(() => useChatMessages("a", true));
  emit(page(Array.from({ length: 50 }, (_, i) => 100 - i)));
  expect(result.current.hasOlder).toBe(true);
  (getDocs as Mock).mockResolvedValue(page([51, 50, 49]));
  await act(async () => { await result.current.loadOlder(); });
  emit(page(Array.from({ length: 50 }, (_, i) => 101 - i)));
  expect(result.current.messages.map(message => message.id)).toEqual(Array.from({ length: 53 }, (_, i) => String(49 + i)));
  expect(result.current.hasOlder).toBe(false);
});
test("changing workspace discards a late history response", async () => {
  const { result, rerender } = renderHook(({ id }) => useChatMessages(id, true), { initialProps: { id: "a" } });
  emit(page(Array.from({ length: 50 }, (_, i) => 100 - i)));
  let resolvePage: (value: unknown) => void = () => undefined;
  (getDocs as Mock).mockReturnValue(new Promise(resolve => { resolvePage = resolve; }));
  let pending: Promise<void>;
  act(() => { pending = result.current.loadOlder(); });
  rerender({ id: "b" });
  emit(page([200]));
  await act(async () => { resolvePage(page([1])); await pending; });
  expect(result.current.messages.map(message => message.id)).toEqual(["200"]);
});
test("late callbacks from the previous chat cannot replace the current messages", () => {
  const { result, rerender } = renderHook(({ id }) => useChatMessages(id, true), { initialProps: { id: "a" } });
  const [, , oldSnapshot, oldError] = (onSnapshot as Mock).mock.calls[1];
  emit(page([10]));
  rerender({ id: "b" });
  emit(page([20]));
  act(() => oldSnapshot(page([11])));
  act(() => oldError(new Error("permission-denied")));
  expect(result.current.messages.map(message => message.id)).toEqual(["20"]);
  expect(result.current.chatError).toBe(false);
});
test("permission loss clears displayed data and exposes an error", async () => {
  const { result } = renderHook(() => useChatMessages("a", true));
  emit(page([3, 2, 1]));
  act(() => (onSnapshot as Mock).mock.calls[1][3](new Error("permission-denied")));
  expect(result.current.messages).toEqual([]);
  expect(result.current.chatError).toBe(true);
});
test("permission changes hide old history and ignore a pending page from the revoked session", async () => {
  const { result, rerender } = renderHook(({ enabled }) => useChatMessages("a", enabled), {
    initialProps: { enabled: true },
  });
  emit(page(Array.from({ length: 50 }, (_, i) => 100 - i)));
  let resolvePage: (value: unknown) => void = () => undefined;
  (getDocs as Mock).mockReturnValue(new Promise(resolve => { resolvePage = resolve; }));
  let pending: Promise<void>;
  act(() => { pending = result.current.loadOlder(); });
  expect(result.current.loadingOlder).toBe(true);
  rerender({ enabled: false });
  expect(result.current.messages).toEqual([]);
  expect(result.current.loadingOlder).toBe(false);
  rerender({ enabled: true });
  expect(result.current.hasOlder).toBe(false);
  await act(async () => { resolvePage(page([1])); await pending; });
  expect(result.current.messages).toEqual([]);
  emit(page([200]));
  expect(result.current.messages.map(message => message.id)).toEqual(["200"]);
});
test("a rejected pending write is not preserved as history", async () => {
  const { result } = renderHook(() => useChatMessages("a", true));
  emit({ ...page([1]), docs: [snapshotDoc(2, true), snapshotDoc(1)] });
  emit(page([1]));
  await waitFor(() => expect(result.current.messages.map(message => message.id)).toEqual(["1"]));
});

test("載入失敗後重試可顯示空聊天室，切換帳號會關閉聊天室", () => {
  const { result, rerender } = renderHook(user => useWorkspaceChat("a", true, user), { initialProps: "alex" });
  act(() => result.current.toggleChat());
  expect(result.current.ready).toBe(false);
  act(() => (onSnapshot as Mock).mock.calls[0][3]({ code: "unavailable" }));
  expect(result.current.chatError).toBe(true);
  expect(result.current.accessLost).toBe(false);
  act(() => result.current.retryChat());
  expect(onSnapshot).toHaveBeenCalledTimes(4);
  emit(page([]));
  expect(result.current.ready).toBe(true);
  expect(result.current.chatError).toBe(false);
  emit(page([5]));
  rerender("casey");
  expect(result.current.isOpen).toBe(false);
  expect(result.current.messages).toEqual([]);
});

test("翻閱舊訊息時連線失敗可重試，撤權後清除全部訊息", async () => {
  const { result } = renderHook(() => useChatMessages("a", true));
  emit(page(Array.from({ length: 50 }, (_, i) => 100 - i)));
  (getDocs as Mock).mockRejectedValueOnce({ code: "unavailable" })
    .mockRejectedValueOnce({ code: "permission-denied" });
  await act(async () => result.current.loadOlder());
  expect(result.current.historyError).toMatch(/unavailable/);
  expect(result.current.messages).toHaveLength(50);
  await act(async () => result.current.loadOlder());
  expect(result.current.accessLost).toBe(true);
  expect(result.current.messages).toEqual([]);
  emit(page([8]));
  expect(result.current.messages).toEqual([]);
});
