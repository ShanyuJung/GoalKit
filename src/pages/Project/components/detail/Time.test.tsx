import { fireEvent, render, screen } from "@testing-library/react";
import { showAlert } from "../../../../utils/showAlert";
import Time from "./Time";

vi.mock("../../../../utils/showAlert", () => ({ showAlert: vi.fn() }));

test("手機和桌機摘要共用 UTC 跨年日期，缺少日期時仍可開啟編輯", () => {
  const props = { isComplete: false, isEdit: false, onSubmit: vi.fn(), setIsEdit: vi.fn(),
    curStart: Date.UTC(2026, 11, 31, 23), curDeadline: Date.UTC(2027, 0, 1, 1) };
  const { rerender } = render(<Time {...props} compact />);
  const edit = screen.getByRole("button", { name: "Edit Date" });
  expect(edit).toHaveAccessibleDescription(/Dec 31, 2026.*Jan 1, 2027 UTC/);
  rerender(<Time {...props} />);
  expect(screen.getByRole("button", { name: /Dec 31, 2026.*Jan 1, 2027 UTC/ })).toBeVisible();
  rerender(<Time {...props} compact curDeadline={undefined} />);
  expect(edit).toHaveAccessibleDescription("Set date");
  fireEvent.click(edit);
  expect(props.setIsEdit).toHaveBeenCalledWith(true);
});

test("排程可跨月選取閏日、驗證日期與先後順序，並以 UTC 儲存", () => {
  const onSubmit = vi.fn();
  render(<Time isEdit curStart={Date.UTC(2028, 0, 31, 9, 30)}
    curDeadline={Date.UTC(2028, 1, 1)} isComplete={false}
    onSubmit={onSubmit} setIsEdit={vi.fn()} />);
  const start = screen.getByLabelText("Start from (UTC)");
  const end = screen.getByLabelText("Deadline (UTC)");
  const save = screen.getByRole("button", { name: "Save" });
  fireEvent.click(screen.getByLabelText("Choose Start from date"));
  fireEvent.click(screen.getByLabelText("Next month"));
  fireEvent.click(screen.getByLabelText("2028-02-29"));
  expect(start).toHaveValue("2028-02-29 09:30");
  fireEvent.click(save);
  expect(showAlert).toHaveBeenCalledWith("Invalid range", expect.any(String), "warning");
  fireEvent.change(end, { target: { value: "2028-02-30 12:00" } });
  fireEvent.click(save);
  expect(showAlert).toHaveBeenCalledWith("Invalid date", expect.any(String), "warning");
  expect(onSubmit).not.toHaveBeenCalled();
  fireEvent.change(end, { target: { value: "2028-03-01 12:00" } });
  fireEvent.click(save);
  expect(onSubmit).toHaveBeenCalledWith(Date.UTC(2028, 1, 29, 9, 30), Date.UTC(2028, 2, 1, 12));
});
