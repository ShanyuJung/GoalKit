import { useEffect, useSyncExternalStore, type RefObject } from "react";

const mobileQuery = window.matchMedia?.("(max-width: 808px)");
function subscribeMobile(onChange: () => void) {
  mobileQuery?.addEventListener("change", onChange);
  return () => mobileQuery?.removeEventListener("change", onChange);
}

export function useMobileNavigation() {
  return useSyncExternalStore(subscribeMobile, () => mobileQuery?.matches ?? false);
}

type Event = MouseEvent | TouchEvent;

export const useOnClickOutside = <T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  handler: (event: Event) => void
) => {
  useEffect(() => {
    const listener = (event: Event) => {
      const el = ref?.current;

      if (!el || el.contains((event?.target as Node) || null)) {
        return;
      }

      handler(event);
    };

    document.addEventListener("mousedown", listener);
    document.addEventListener("touchstart", listener);

    return () => {
      document.removeEventListener("mousedown", listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [ref, handler]);
};
