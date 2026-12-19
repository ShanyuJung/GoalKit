import { render, screen } from "@testing-library/react";
import DurationChart from "./DurationChart";
import { useCurrentTime } from "../../../../utils/useCurrentTime";

vi.mock("../../../../utils/useCurrentTime", () => ({ useCurrentTime: vi.fn() }));
const day = 86_400_000;
const start = Date.UTC(2026, 11, 20);
const deadline = start + 4 * day;
const lists = [{ id: "list", title: "Tasks", cards: [
  { id: "1", title: "First", time: { start, deadline: start + day }, complete: true },
  { id: "2", title: "Second", time: { start: start + day, deadline } },
] }];

test.each([
  [-2, "Starts in 2 days", 0],
  [-0.5, "Starts in 1 day", 0],
  [0, "0% elapsed", 0],
  [1, "25% elapsed", 25],
  [3.999, "99% elapsed", 99],
  [4, "Schedule ended", 100],
  [9, "Schedule ended", 100],
] as const)("距開始 %s 天，工期限制在 0 到 100 之間", (offset, label, elapsed) => {
  vi.mocked(useCurrentTime).mockReturnValue(start + offset * day);
  render(<DurationChart lists={lists} />);
  expect(screen.getByText(label)).toBeVisible();
  expect(screen.getByRole("progressbar", { name: "Schedule elapsed" })).toHaveValue(elapsed);
});

test("缺少排程或起訖無效時說明設定方式，不能拼接不同卡片的殘缺日期", () => {
  const { rerender } = render(<DurationChart lists={lists} />);
  const times = [{ start }, { deadline }, { start, deadline: start }, { start: deadline, deadline: start },
    { start: NaN, deadline }, { start, deadline: Infinity }];
  rerender(<DurationChart lists={[{ id: "list", title: "Tasks", cards: times.map((time, i) =>
    ({ id: String(i), title: "Old card", time })) }]} />);
  expect(screen.getByText(/choose Set date/)).toBeVisible();
  expect(screen.queryByRole("progressbar")).toBeNull();
  rerender(<DurationChart lists={[]} />);
  expect(screen.getByText("No schedule")).toBeVisible();
});
