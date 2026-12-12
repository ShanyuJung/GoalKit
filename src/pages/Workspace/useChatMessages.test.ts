import { act, renderHook, waitFor } from "@testing-library/react";
import { getDocs, onSnapshot } from "firebase/firestore";
import { useChatMessages, useWorkspaceChat } from "./useChatMessages";

jest.mock("../../firebase", () => ({ db: {} }));
jest.mock("firebase/firestore", () => ({
  collection: jest.fn(), query: jest.fn(), orderBy: jest.fn(),
  limit: jest.fn(), startAfter: jest.fn(), getDocs: jest.fn(), onSnapshot: jest.fn(),
}));
const snapshotDoc = (n: number, pending = false) => ({
  id: String(n), metadata: { hasPendingWrites: pending },
  data: () => ({ userID: "member", message: String(n), time: { toMillis: () => n } }),
});
const page = (numbers: number[]) => ({
  docs: numbers.map(n => snapshotDoc(n)), size: numbers.length, metadata: { fromCache: false },
});
const emit = (snapshot: unknown) => act(() => (onSnapshot as jest.Mock).mock.calls.slice(-1)[0][2](snapshot));
beforeEach(() => {
  jest.clearAllMocks();
  (onSnapshot as jest.Mock).mockReturnValue(jest.fn());
});

test("a workspace reads no messages until chat is opened and reuses the listener on reopen", () => {
  const unsubscribe = jest.fn();
  (onSnapshot as jest.Mock).mockReturnValue(unsubscribe);
  const { result, rerender } = renderHook(({ id }) => useWorkspaceChat(id, true), {
    initialProps: { id: "a" },
  });
  expect(onSnapshot).not.toHaveBeenCalled();
  expect(result.current.isOpen).toBe(false);

  act(() => result.current.toggleChat());
  expect(onSnapshot).toHaveBeenCalledTimes(1);
  expect(result.current.isOpen).toBe(true);
  act(() => result.current.closeChat());
  expect(result.current.isOpen).toBe(false);
  act(() => result.current.toggleChat());
  expect(onSnapshot).toHaveBeenCalledTimes(1);

  rerender({ id: "b" });
  expect(unsubscribe).toHaveBeenCalledTimes(1);
  expect(result.current.isOpen).toBe(false);
  expect(onSnapshot).toHaveBeenCalledTimes(1);
  rerender({ id: "a" });
  expect(result.current.isOpen).toBe(false);
  expect(onSnapshot).toHaveBeenCalledTimes(1);
});
test("history pages merge without duplicate messages and survive live window changes", async () => {
  const { result } = renderHook(() => useChatMessages("a", true));
  emit(page(Array.from({ length: 50 }, (_, i) => 100 - i)));
  expect(result.current.hasOlder).toBe(true);
  (getDocs as jest.Mock).mockResolvedValue(page([51, 50, 49]));
  await act(async () => { await result.current.loadOlder(); });
  emit(page(Array.from({ length: 50 }, (_, i) => 101 - i)));
  expect(result.current.messages.map(message => message.id)).toEqual(Array.from({ length: 53 }, (_, i) => String(49 + i)));
  expect(result.current.hasOlder).toBe(false);
});
test("changing workspace discards a late history response", async () => {
  const { result, rerender } = renderHook(({ id }) => useChatMessages(id, true), { initialProps: { id: "a" } });
  emit(page(Array.from({ length: 50 }, (_, i) => 100 - i)));
  let resolvePage: (value: unknown) => void = () => undefined;
  (getDocs as jest.Mock).mockReturnValue(new Promise(resolve => { resolvePage = resolve; }));
  let pending: Promise<void>;
  act(() => { pending = result.current.loadOlder(); });
  rerender({ id: "b" });
  emit(page([200]));
  await act(async () => { resolvePage(page([1])); await pending; });
  expect(result.current.messages.map(message => message.id)).toEqual(["200"]);
});
test("permission loss clears displayed data and exposes an error", async () => {
  const { result } = renderHook(() => useChatMessages("a", true));
  emit(page([3, 2, 1]));
  act(() => (onSnapshot as jest.Mock).mock.calls[0][3](new Error("permission-denied")));
  expect(result.current.messages).toEqual([]);
  expect(result.current.chatError).toBe(true);
});
test("a rejected pending write is not preserved as history", async () => {
  const { result } = renderHook(() => useChatMessages("a", true));
  emit({ ...page([1]), docs: [snapshotDoc(2, true), snapshotDoc(1)] });
  emit(page([1]));
  await waitFor(() => expect(result.current.messages.map(message => message.id)).toEqual(["1"]));
});
