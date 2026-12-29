import { act, fireEvent, render, screen } from "@testing-library/react";
import { Timestamp } from "firebase/firestore";
import { changeComment } from "../../cardComments";
import Comments from "./Comments";

vi.mock("../../cardComments", () => ({
  changeComment: vi.fn(), maxCommentLength: 1000, maxComments: 50, CommentError: class extends Error {},
}));

const props = { projectID: "board", cardID: "task", userID: "alex", members: [] };
const comments = { threads: new Map(), error: undefined, retry: vi.fn() };

test("手機閱讀留言不搶焦點，撰寫時聚焦，收合後可繼續原草稿", () => {
  render(<Comments {...props} comments={comments} compact />);
  const toggle = screen.getByRole("button", { name: /Comments 0/ });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  toggle.focus();
  fireEvent.click(toggle);
  expect(toggle).toHaveFocus();
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole("button", { name: "Write" }));
  const box = screen.getByRole("textbox");
  expect(box).toHaveFocus();
  fireEvent.change(box, { target: { value: "Review" } });
  fireEvent.keyDown(box, { key: "Escape" });
  expect(toggle).toHaveFocus();
  expect(box).not.toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Resume draft" }));
  expect(box).toHaveFocus();
  expect(box).toHaveValue("Review");
});

test("留言送出失敗後保留內容，重試成功才清除", async () => {
  vi.mocked(changeComment).mockRejectedValueOnce({ code: "unavailable" }).mockResolvedValueOnce();
  render(<Comments {...props} comments={comments} />);
  const draft = screen.getByRole("textbox", { name: "Add a comment" });
  const post = screen.getByRole("button", { name: "Post comment" });
  fireEvent.change(draft, { target: { value: "   " } });
  expect(post).toBeDisabled();
  fireEvent.change(draft, { target: { value: "Review" } });
  await act(async () => { fireEvent.click(post); });
  expect(screen.getByRole("alert")).toHaveTextContent("unavailable");
  expect(draft).toHaveValue("Review");
  await act(async () => { fireEvent.click(post); });
  expect(changeComment).toHaveBeenLastCalledWith("board", "task", "alex", { type: "post", text: "Review" });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(draft).toHaveValue("");
});

test("達到上限仍可刪除自己的留言，收到撤權訊息後清空留言", () => {
  const items = Array.from({length: 50}, (_, i) => ({
    author: i ? "other" : "alex", id: String(i), text: "Comment " + i, time: Timestamp.fromMillis(1),
  }));
  const { rerender } = render(<Comments {...props} comments={{ ...comments, threads: new Map([["task", items]]) }} />);
  expect(screen.getByRole("status")).toHaveTextContent("50 comments");
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Delete comment" })).toHaveLength(1);
  rerender(<Comments {...props} comments={{ ...comments, threads: undefined, error: "Access denied" }} />);
  expect(screen.queryByText("Comment 1")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(comments.retry).toHaveBeenCalledOnce();
});
