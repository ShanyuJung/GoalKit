import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Dashboard from "./Dashboard";
import WorkspaceOverview from "./components/WorkspaceOverview";

const mocks = vi.hoisted(() => ({
  user: { uid: "first", displayName: "First" },
  listen: vi.fn(),
}));
vi.mock("../../contexts/AuthContext", () => ({ useAuth: () => ({ currentUser: mocks.user }) }));
vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  query: (_ref: unknown, filter: unknown) => filter,
  where: (field: string, _op: string, value: unknown) => ({ field, value }),
  or: (...filters: unknown[]) => filters,
  onSnapshot: mocks.listen,
}));
vi.mock("./components/DashboardSidebar", () => ({ default: () => null }));
vi.mock("./components/Profile", () => ({ default: () => null }));

beforeEach(() => {
  mocks.user = { uid: "first", displayName: "First" };
  mocks.listen.mockReset().mockImplementation(() => vi.fn());
});

const snapshot = (owners: string[], fromCache = false) => ({
  metadata: { fromCache },
  docs: owners.map(owner => ({
    id: owner,
    data: () => ({ owner, title: owner + " workspace", members: [owner], projects: [] }),
  })),
});

test("切換帳號時停止舊監聽，拒絕快取與過期回呼，撤權同步移除捷徑", () => {
  const dashboard = () => <MemoryRouter><Dashboard /></MemoryRouter>;
  const { rerender } = render(dashboard());
  const first = mocks.listen.mock.calls[0][2];
  act(() => first(snapshot(["first"])));
  expect(screen.getByText("first workspace")).toBeVisible();
  mocks.user = { uid: "second", displayName: "Second" };
  rerender(dashboard());
  expect(mocks.listen.mock.results[0].value).toHaveBeenCalledOnce();
  expect(screen.queryByText("first workspace")).not.toBeInTheDocument();
  const [filters, , second] = mocks.listen.mock.calls[1];
  expect(filters).toEqual([{ field: "owner", value: "second" }, { field: "members", value: "second" }]);
  act(() => second(snapshot(["host"], true)));
  expect(screen.queryByText("host workspace")).not.toBeInTheDocument();
  act(() => second(snapshot(["second", "host"])));
  act(() => first(snapshot(["first"])));
  expect(screen.getByText("second workspace")).toBeVisible();
  expect(screen.queryByText("host workspace")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("radio", { name: "Shared with me 1" }));
  expect(screen.getByText("host workspace")).toBeVisible();
  expect(screen.queryByText("first workspace")).not.toBeInTheDocument();
  act(() => second(snapshot(["second"])));
  expect(screen.queryByText("host workspace")).not.toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "Shared with me 0" })).toBeChecked();
  expect(screen.getByText(/To join a workspace/)).toBeVisible();
  expect(mocks.listen).toHaveBeenCalledTimes(2);
});

test("監聽失敗後清空畫面，重試須等伺服器確認", () => {
  render(<MemoryRouter><Dashboard /></MemoryRouter>);
  const [, , next, error] = mocks.listen.mock.calls[0];
  act(() => next(snapshot(["first"])));
  act(() => error({ code: "permission-denied" }));
  expect(screen.queryByText("first workspace")).not.toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent("do not have access");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(screen.getByRole("status")).toBeVisible();
  act(() => mocks.listen.mock.calls[1][2](snapshot(["first"])));
  expect(screen.getByText("first workspace")).toBeVisible();
});

const room = {
  id: "studio", title: "Design studio", owner: "alex", members: ["alex", "jay"],
  projects: ["Launch", "Portfolio", "Store"].map(title => ({ title, id: title.toLowerCase() })),
};

test("首次建立工作區時直接聚焦名稱，取消後可重新建立", () => {
  const create = vi.fn();
  render(<MemoryRouter><WorkspaceOverview name="Alex" owned={[]} guest={[]} onCreate={create} /></MemoryRouter>);
  expect(screen.getByText(/Create your first workspace/)).toBeVisible();
  const open = screen.getByRole("button", { name: "Create New Workspace" });
  fireEvent.click(open);
  const input = screen.getByLabelText("New workspace");
  expect(input).toHaveFocus();
  fireEvent.keyDown(input, { key: "Escape" });
  expect(input).not.toBeInTheDocument();
  expect(open).toHaveFocus();
  fireEvent.click(open);
  fireEvent.change(screen.getByLabelText("New workspace"), { target: { value: "   " } });
  fireEvent.click(screen.getByRole("button", { name: "Add new workspace" }));
  expect(screen.getByRole("alert")).toHaveTextContent("1 and 40");
  expect(screen.getByLabelText("New workspace")).toHaveFocus();
  expect(create).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("New workspace"), { target: { value: "  Studio  " } });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Add new workspace" }));
  expect(create).toHaveBeenCalledWith("Studio");
});

test("新增入口位於分組前，總數與前兩個專案捷徑正確", () => {
  const other = { ...room, id: "web", title: "Website", projects: [] };
  render(<MemoryRouter><WorkspaceOverview name="Alex" owned={[room, other]} guest={[]} onCreate={vi.fn()} /></MemoryRouter>);
  expect(screen.getByText("2 workspaces · 3 projects")).toBeVisible();
  expect(screen.getByText("3 projects · 2 members")).toBeVisible();
  expect(screen.getByRole("link", { name: "Launch" })).toHaveAttribute("href", "/workspace/studio/project/launch");
  expect(screen.getByRole("link", { name: "Portfolio" })).toBeVisible();
  expect(screen.queryByText("Store")).not.toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "My workspaces 2" })).toBeChecked();
  expect(screen.getByRole("button", { name: "Create New Workspace" }).compareDocumentPosition(screen.getByRole("radiogroup")))
    .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

test("只有受邀工作區時直接顯示共用清單，首次收到邀請也會更新", () => {
  const dashboard = (guest: typeof room[]) =>
    <MemoryRouter><WorkspaceOverview name="Jay" owned={[]} guest={guest} onCreate={vi.fn()} /></MemoryRouter>;
  const { rerender } = render(dashboard([]));
  rerender(dashboard([room]));
  expect(screen.getByRole("link", { name: room.title })).toHaveAttribute("href", "/workspace/studio");
  expect(screen.getByRole("radio", { name: "Shared with me 1" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "My workspaces 0" }));
  expect(screen.queryByRole("link", { name: room.title })).not.toBeInTheDocument();
  expect(screen.getByText(/don’t own any workspaces/)).toBeVisible();
  expect(screen.getByRole("button", { name: "Create New Workspace" })).toBeVisible();
});
