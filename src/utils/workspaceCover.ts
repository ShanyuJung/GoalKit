import { useSyncExternalStore } from "react";

export const covers = [
  { id: "default", name: "Theme default" },
  { id: "alpine", name: "Alpine lake" },
  { id: "lighthouse", name: "Lighthouse" },
  { id: "orbit", name: "Orbit" },
] as const;

export type Cover = typeof covers[number]["id"];

const temporary = new Map<string, { id: Cover; isTemporary: true }>();
const change = "goalkit:cover";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(change, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(change, refresh);
  };
}

function read(key: string) {
  const fallback = temporary.get(key);
  if (fallback) return fallback;
  try {
    const value = localStorage.getItem(key);
    return covers.find(option => option.id === value) ?? covers[0];
  } catch {
    return covers[0];
  }
}

export function useWorkspaceCover(uid: string | undefined, workspaceID: string) {
  const key = uid && workspaceID ? "goalkit.cover." + JSON.stringify([uid, workspaceID]) : null;
  const selected = useSyncExternalStore(subscribe, () => key ? read(key) : covers[0]);

  function save(next: Cover) {
    if (!key) return;
    try {
      if (next === "default") localStorage.removeItem(key);
      else localStorage.setItem(key, next);
      temporary.delete(key);
    } catch {
      // 保留這個分頁的選擇，讓返回 Dashboard 時仍能顯示相同封面。
      temporary.set(key, { id: next, isTemporary: true });
    }
    window.dispatchEvent(new Event(change));
  }

  return { cover: selected.id, save, isTemporary: "isTemporary" in selected };
}
