import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { readMyTasks } from "../readMyTasks";
import MyTasks from "./MyTasks";

vi.mock("../readMyTasks", () => ({ readMyTasks: vi.fn() }));

const read = vi.mocked(readMyTasks);
const room = { id: "space", title: "Studio", members: ["alex"], owner: "alex",
  projects: [{ id: "one", title: "Website" }, { id: "two", title: "Mobile" }] };
const task = { id: "one", title: "Draft", complete: false };

function view(rooms = [room]) {
  return <MemoryRouter><MyTasks rooms={rooms} uid="alex" /></MemoryRouter>;
}

function apply() {
  fireEvent.click(screen.getByRole("button", { name: "Show tasks" }));
}

beforeEach(() => { read.mockReset(); });

const shared = { ...room, id: "guest", title: "設計小組", owner: "casey",
  projects: [{ id: "web", title: "Website" }, { id: "extra", title: "Illustrations" }] };

function search(value: string) {
  fireEvent.change(screen.getByRole("searchbox"), { target: { value } });
}

test("分組搜尋和只看已選都保留跨組選取，套用時只讀取已選看板", async () => {
  read.mockResolvedValue([]);
  render(view([room, shared]));
  const studio = within(screen.getByRole("group", { name: "Studio" }));
  fireEvent.click(studio.getByRole("checkbox", { name: "Website" }));
  search(" 設計 ");
  expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  fireEvent.click(screen.getByRole("checkbox", { name: "Website" }));
  search("  WeB  ");
  expect(screen.getByText("2 selected · 2 shown")).toBeVisible();
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(2);
  search("  ");
  expect(screen.getAllByRole("checkbox")).toHaveLength(4);
  fireEvent.click(screen.getByRole("radio", { name: "Selected 2" }));
  expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  search(".*");
  expect(screen.getByText(/No matching boards/)).toBeVisible();
  expect(screen.getByText("2 selected · 0 shown")).toBeVisible();
  search("studio");
  expect(screen.getByText("2 selected · 1 shown")).toBeVisible();
  expect(read).not.toHaveBeenCalled();
  apply();
  expect(await screen.findByText("2 of 2 boards loaded")).toBeVisible();
  expect(read.mock.calls.map(([board]) => board.path)).toEqual([
    "/workspace/space/project/one", "/workspace/guest/project/web",
  ]);
});

test("取消編輯不套用新範圍或讀取任務，重新編輯沿用上次已套用的清單", async () => {
  read.mockResolvedValue([task]);
  render(view([room, shared]));
  fireEvent.click(screen.getByRole("checkbox", { name: "Mobile" }));
  apply();
  expect(await screen.findByText("Draft")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Edit boards" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Mobile" }));
  search("Illustrations");
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByText("Draft")).toBeVisible();
  expect(screen.getByRole("heading", { name: "My tasks" })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Edit boards" }));
  expect(screen.getByRole("searchbox")).toHaveValue("");
  expect(screen.getByRole("checkbox", { name: "Mobile" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Illustrations" })).not.toBeChecked();
  expect(read).toHaveBeenCalledOnce();
});

test("等待驗證時隱藏選取，撤權再加入也不恢復已移除的勾選", async () => {
  read.mockResolvedValue([]);
  const { rerender } = render(view([room, shared]));
  fireEvent.click(screen.getByRole("checkbox", { name: "Illustrations" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Mobile" }));
  fireEvent.click(screen.getByRole("radio", { name: "Selected 2" }));
  rerender(<MemoryRouter><MyTasks uid="alex" /></MemoryRouter>);
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(screen.queryByText("設計小組")).not.toBeInTheDocument();
  rerender(view([room]));
  expect(screen.getByRole("radio", { name: "Selected 1" })).toBeChecked();
  rerender(view([room, shared]));
  expect(screen.queryByText("Illustrations")).not.toBeInTheDocument();
  expect(read).not.toHaveBeenCalled();
  apply();
  expect(await screen.findByText("1 of 1 board loaded")).toBeVisible();
  expect(read).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: "two" }), "alex");
});

test("勾選後才載入，部分讀取失敗只重試失敗的看板，空結果與錯誤分開", async () => {
  read.mockResolvedValueOnce([task]).mockRejectedValueOnce({ code: "unavailable" }).mockResolvedValueOnce([]);
  render(view());
  fireEvent.click(screen.getByRole("checkbox", { name: /Website/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Mobile/ }));
  expect(read).not.toHaveBeenCalled();
  apply();
  expect(await screen.findByRole("alert")).toHaveTextContent("Mobile");
  expect(screen.getByText("Draft")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Due today/ }));
  expect(screen.getByText("No open tasks due today.")).toBeVisible();
  expect(read).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "Retry failed boards" }));
  expect(await screen.findByText("2 of 2 boards loaded")).toBeVisible();
  expect(read).toHaveBeenCalledTimes(3);
  expect(read).toHaveBeenLastCalledWith(expect.objectContaining({ id: "two" }), "alex");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("撤權後即使重新加入，也不顯示先前尚未完成的查詢", async () => {
  let finish!: (tasks: typeof task[]) => void;
  read.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const { rerender } = render(view());
  fireEvent.click(screen.getByRole("checkbox", { name: /Website/ }));
  apply();
  rerender(view([]));
  expect(screen.getByText(/No boards available/)).toBeVisible();
  rerender(view());
  await act(async () => finish([task]));
  expect(screen.queryByText("Draft")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Show tasks" })).toBeDisabled();
});

test("等待伺服器確認時隱藏摘要，恢復連線後只保留仍有權限的看板", async () => {
  read.mockResolvedValueOnce([task]).mockResolvedValueOnce([{ ...task, title: "Mobile review" }]);
  const { rerender } = render(view());
  fireEvent.click(screen.getByRole("checkbox", { name: /Website/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Mobile/ }));
  apply();
  expect(await screen.findByText("2 of 2 boards loaded")).toBeVisible();
  rerender(<MemoryRouter><MyTasks uid="alex" /></MemoryRouter>);
  expect(screen.queryByText("Draft")).not.toBeInTheDocument();
  expect(screen.queryByText("Mobile review")).not.toBeInTheDocument();
  rerender(view([{ ...room, projects: room.projects.slice(1) }]));
  expect(screen.queryByText("Draft")).not.toBeInTheDocument();
  expect(screen.getByText("Mobile review")).toBeVisible();
  expect(read).toHaveBeenCalledTimes(2);
});

test("變更選取範圍後丟棄較舊的回應，全數失敗不顯示零筆統計", async () => {
  let finish!: (tasks: typeof task[]) => void;
  read.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }))
    .mockRejectedValueOnce({ code: "permission-denied" }).mockResolvedValueOnce([]);
  render(view());
  fireEvent.click(screen.getByRole("checkbox", { name: /Website/ }));
  apply();
  fireEvent.click(screen.getByRole("button", { name: "Edit boards" }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Website/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Mobile/ }));
  apply();
  expect(await screen.findByRole("alert")).toHaveTextContent("do not have access");
  await act(async () => finish([task]));
  expect(screen.queryByText("Draft")).not.toBeInTheDocument();
  expect(screen.queryByRole("group", { name: "Task filters" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Retry failed boards" }));
  expect(await screen.findByText(/No tasks assigned/)).toBeVisible();
});
