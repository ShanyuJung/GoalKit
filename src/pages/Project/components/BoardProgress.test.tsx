import { act, render, screen } from "@testing-library/react";
import BoardProgress from "./BoardProgress";

const done = { id: "saved", title: "Saved", complete: true };
const lists = (complete: boolean) => [{ id: "a", title: "Done", cards: [
  done, { id: "last", title: "Final check", complete },
] }];

test("初次載入、空看板與刪除未完成的卡片都不慶祝", () => {
  const { rerender } = render(<BoardProgress lists={lists(true)} />);
  expect(screen.getByRole("status")).toHaveTextContent("2 of 2 complete");
  rerender(<BoardProgress lists={[]} />);
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  rerender(<BoardProgress lists={lists(true)} />);
  expect(screen.queryByText("All cards done!")).toBeNull();
  rerender(<BoardProgress lists={lists(false)} />);
  rerender(<BoardProgress lists={[{ id: "a", title: "Done", cards: [done] }]} />);
  expect(screen.getByRole("status")).toHaveTextContent("1 of 1 complete");
});

test("完成時立即更新比例，等詳情關閉後才慶祝一次，取消勾選時清除提示", () => {
  vi.useFakeTimers();
  try {
    const { rerender } = render(<BoardProgress lists={lists(false)} cardOpen />);
    rerender(<BoardProgress lists={lists(true)} cardOpen />);
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
    expect(screen.queryByText("All cards done!")).toBeNull();
    rerender(<BoardProgress lists={lists(true)} />);
    expect(screen.getByRole("status")).toHaveTextContent("All cards done!");
    act(() => vi.advanceTimersByTime(2500));
    rerender(<BoardProgress lists={lists(true)} />);
    expect(screen.queryByText("All cards done!")).toBeNull();
    rerender(<BoardProgress lists={lists(false)} />);
    rerender(<BoardProgress lists={lists(true)} />);
    expect(screen.getByRole("status")).toHaveTextContent("All cards done!");
    rerender(<BoardProgress lists={lists(false)} />);
    expect(screen.getByRole("status")).toHaveTextContent("1 of 2 complete");
  } finally {
    vi.useRealTimers();
  }
});

test("慶祝期間重新開啟卡片，關閉後不重播", () => {
  const { rerender } = render(<BoardProgress lists={lists(false)} cardOpen />);
  const completed = lists(true);
  rerender(<BoardProgress lists={completed} cardOpen />);
  rerender(<BoardProgress lists={completed} />);
  expect(screen.getByRole("status")).toHaveTextContent("All cards done!");
  rerender(<BoardProgress lists={completed} cardOpen />);
  rerender(<BoardProgress lists={completed} />);
  expect(screen.getByRole("status")).toHaveTextContent("2 of 2 complete");
});
