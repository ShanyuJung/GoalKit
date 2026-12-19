import { fireEvent, render, screen } from "@testing-library/react";
import Profile from "./Profile";

const save = vi.hoisted(() => vi.fn());
vi.mock("../../../contexts/AuthContext", () => ({
  useAuth: () => ({ currentUser: { displayName: "Alex", email: "alex@example.test", uid: "alex-id" },
    updateUserDisplayName: save }),
}));

test("編輯時聚焦姓名，取消或儲存後回到編輯按鈕，錯誤時保留輸入", async () => {
  render(<Profile />);
  const edit = () => screen.getByRole("button", { name: "Edit Profile" });
  fireEvent.click(edit());
  expect(screen.getByLabelText("Name")).toHaveFocus();
  fireEvent.keyDown(screen.getByLabelText("Name"), { key: "Escape" });
  expect(edit()).toHaveFocus();
  fireEvent.click(edit());
  const name = screen.getByLabelText("Name");
  const submit = screen.getByRole("button", { name: "Update Profile" });
  fireEvent.click(submit);
  expect(name).toHaveAccessibleDescription("Enter a different name.");
  fireEvent.change(name, { target: { value: "Alex Chen" } });
  save.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined);
  fireEvent.click(submit);
  expect(await screen.findByText(/Could not finish/)).toBeVisible();
  expect(name).toHaveValue("Alex Chen");
  expect(name).toHaveFocus();
  fireEvent.click(submit);
  expect(await screen.findByText("Profile updated.")).toBeVisible();
  expect(edit()).toHaveFocus();
});

test("剪貼簿不可用時保留手動複製方式", async () => {
  render(<Profile />);
  fireEvent.click(screen.getByRole("button", { name: "Copy ID" }));
  expect(await screen.findByText(/highlighted ID/)).toBeVisible();
  const id = screen.getByLabelText("Member ID") as HTMLInputElement;
  expect(id).toHaveFocus();
  expect(id.value.slice(id.selectionStart!, id.selectionEnd!)).toBe("alex-id");
});
