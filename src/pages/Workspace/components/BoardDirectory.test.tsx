import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import BoardDirectory, { boardMark } from "./BoardDirectory";

test("看板取前兩個詞的首字，保留中文、組合字元和完整表情符號", () => {
  expect(boardMark("  brand   design review ").initials).toBe("BD");
  expect(boardMark("新產品規劃").initials).toBe("新");
  expect(boardMark("e\u0301quipe").initials).toBe("E\u0301");
  expect(boardMark("👩‍💻 設計").initials).toBe("👩‍💻");
  expect(boardMark("產品 規劃").initials).toBe("產");
  expect(boardMark("   ").initials).toBe("?");
});

test("同名看板依 ID 連到各自的頁面，排序變動後仍保留辨識色", () => {
  const boards = [{ id: "a", title: "Summer launch" }, { id: "b", title: "Summer launch" }];
  const show = (projects: typeof boards) => (
    <MemoryRouter>
      <BoardDirectory projects={projects} busy={false} />
    </MemoryRouter>
  );
  const { rerender } = render(show(boards));
  const links = screen.getAllByRole("link", { name: "Summer launch" });
  expect(links[0]).toHaveAttribute("href", "/project/a");
  expect(links[1]).toHaveAttribute("href", "/project/b");
  const color = getComputedStyle(screen.getAllByText("SL")[0]).backgroundColor;
  rerender(show([boards[1], { id: "c", title: "Other" }, boards[0]]));
  expect(getComputedStyle(screen.getAllByText("SL")[1]).backgroundColor).toBe(color);
  expect(screen.queryByRole("button", { name: "New board" })).not.toBeInTheDocument();
});

test("空工作區區分擁有者與受邀成員，建立期間停用重複操作", () => {
  const { rerender } = render(<BoardDirectory projects={[]} busy={false} />);
  expect(screen.getByText("No boards in this workspace yet.")).toBeVisible();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  rerender(<BoardDirectory projects={[]} onCreate={vi.fn()} busy />);
  expect(screen.getByText(/Choose New board/)).toBeVisible();
  expect(screen.getByRole("button", { name: "New board" })).toBeDisabled();
});
