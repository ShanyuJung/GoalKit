import { act, renderHook } from "@testing-library/react";
import { useWorkspaceCover } from "./workspaceCover";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

test("依帳號與工作區分開保存，還原時只移除指定封面", () => {
  const { result, rerender } = renderHook(([uid, room]) => useWorkspaceCover(uid, room), {
    initialProps: ["a:b", "c"],
  });
  act(() => result.current.save("alpine"));
  rerender(["a", "b:c"]);
  expect(result.current.cover).toBe("default");
  act(() => result.current.save("orbit"));
  rerender(["a", "c"]);
  expect(result.current.cover).toBe("default");
  rerender(["a:b", "c"]);
  expect(result.current.cover).toBe("alpine");
  act(() => result.current.save("default"));
  expect(localStorage.length).toBe(1);
  rerender(["a", "b:c"]);
  expect(result.current.cover).toBe("orbit");
});

test("重新讀取其他分頁的設定，未知圖案回到風格預設值", () => {
  const { result } = renderHook(() => useWorkspaceCover("alex", "studio"));
  act(() => result.current.save("orbit"));
  const key = localStorage.key(0)!;
  for (const id of ["lighthouse", "https://example.com/photo"]) {
    localStorage.setItem(key, id);
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key })); });
    expect(result.current.cover).toBe(id === "lighthouse" ? id : "default");
  }
});

test("停用本機儲存時，選擇只保留在分頁，恢復後可重試同一款封面", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error(); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error(); });
  const open = () => renderHook(() => useWorkspaceCover("kai", "home"));
  const header = open();
  expect(header.result.current.cover).toBe("default");
  act(() => header.result.current.save("orbit"));
  header.unmount();
  const { result } = open();
  expect(result.current).toMatchObject({ cover: "orbit", isTemporary: true });
  vi.restoreAllMocks();
  act(() => result.current.save("orbit"));
  expect(result.current).toMatchObject({ cover: "orbit", isTemporary: false });
});
