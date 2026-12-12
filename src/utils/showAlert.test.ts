import Swal from "sweetalert2";
import { showAlert } from "./showAlert";

vi.mock("sweetalert2", () => ({ default: { fire: vi.fn() } }));

test("dialog labels use text-only options even when they contain markup", () => {
  showAlert("Member <em>Editor</em>", "<b>Review the change</b>", "warning");
  expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({
    titleText: "Member <em>Editor</em>",
    text: "<b>Review the change</b>",
    icon: "warning",
  }));
  const options = vi.mocked(Swal.fire).mock.calls[0][0];
  expect(options).not.toHaveProperty("title");
  expect(options).not.toHaveProperty("html");
});

test("confirmation options and the confirmed result are preserved", async () => {
  const result = { isConfirmed: true, isDenied: false, isDismissed: false };
  vi.mocked(Swal.fire).mockResolvedValueOnce(result);
  await expect(showAlert({
    titleText: "Confirm",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Remove",
  })).resolves.toEqual(result);
  expect(Swal.fire).toHaveBeenLastCalledWith(expect.objectContaining({
    showCancelButton: true, confirmButtonText: "Remove",
  }));
});
