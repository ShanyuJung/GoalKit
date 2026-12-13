import { act, renderHook } from "@testing-library/react";
import { useCurrentTime } from "./useCurrentTime";

test("clock readers share one timer and stop it when the final reader leaves", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-13T00:00:00Z"));
  try {
    const first = renderHook(useCurrentTime);
    const second = renderHook(useCurrentTime);
    expect(first.result.current).toBe(Date.now());
    expect(second.result.current).toBe(first.result.current);
    expect(vi.getTimerCount()).toBe(1);
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(first.result.current).toBe(Date.now());
    expect(second.result.current).toBe(first.result.current);
    first.unmount();
    expect(vi.getTimerCount()).toBe(1);
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
