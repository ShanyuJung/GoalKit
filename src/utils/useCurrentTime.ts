import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let currentTime = Date.now();
let timer: ReturnType<typeof setInterval>;

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    currentTime = Date.now();
    timer = setInterval(() => {
      currentTime = Date.now();
      listeners.forEach(notify => notify());
    }, 60_000);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) clearInterval(timer);
  };
}

const readCurrentTime = () => currentTime;

export const useCurrentTime = () => useSyncExternalStore(subscribe, readCurrentTime);
