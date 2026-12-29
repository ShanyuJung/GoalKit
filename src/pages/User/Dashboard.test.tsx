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

test("新增入口位於分組前，總數與前兩個看板捷徑正確", () => {
  const other = { ...room, id: "web", title: "Website", projects: [] };
  render(<MemoryRouter><WorkspaceOverview name="Alex" owned={[room, other]} guest={[]} onCreate={vi.fn()} /></MemoryRouter>);
  expect(screen.getByText("2 workspaces · 3 boards")).toBeVisible();
  expect(screen.getByText("3 boards · 2 members")).toBeVisible();
  expect(screen.getByRole("link", { name: "Launch" })).toHaveAttribute("href", "/workspace/studio/project/launch");
  expect(screen.getByRole("link", { name: "Portfolio" })).toBeVisible();
  expect(screen.getByRole("link", { name: "+1 more in Design studio · View all boards" }))
    .toHaveAttribute("href", "/workspace/studio");
  expect(screen.queryByText("Store")).not.toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "My workspaces 2" })).toBeChecked();
  expect(screen.getByRole("button", { name: "Create New Workspace" }).compareDocumentPosition(screen.getByRole("radiogroup")))
    .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

test("工作區與看板同名時顯示物件類型，保留使用者輸入的 Project 和原網址", () => {
  const title = "Project Atlas";
  const studio = { ...room, title, projects: [{ id: "atlas", title }] };
  render(<MemoryRouter><WorkspaceOverview name="Alex" owned={[studio]} guest={[]} onCreate={vi.fn()} /></MemoryRouter>);
  expect(screen.getByText("1 workspace · 1 board")).toBeVisible();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "project" } });
  expect(screen.getByText("Workspace · My workspaces")).toBeVisible();
  expect(screen.getByText("Board · Project Atlas · My workspaces")).toBeVisible();
  expect(screen.getByRole("link", { name: /^Project Atlas Workspace/ })).toHaveAttribute("href", "/workspace/studio");
  expect(screen.getByRole("link", { name: /^Project Atlas Board/ })).toHaveAttribute("href", "/workspace/studio/project/atlas");
});

test("跨組搜尋中文與英文名稱，清除後恢復共用分組、最近瀏覽與鍵盤焦點", () => {
  const shared = { ...room, id: "guest", title: "設計小組", projects: [{ id: "sale", title: "Store" }] };
  const recent = [{ path: "/workspace/studio", title: room.title, context: "Workspace" }];
  render(<MemoryRouter><WorkspaceOverview name="Alex" owned={[room]} guest={[shared]} onCreate={vi.fn()}
    recent={recent} onClearRecent={vi.fn()} /></MemoryRouter>);
  const search = screen.getByRole("searchbox");
  const type = (value: string) => fireEvent.change(search, { target: { value } });
  fireEvent.click(screen.getByRole("radio", { name: "Shared with me 1" }));
  type("   ");
  expect(screen.getByRole("link", { name: "設計小組" })).toBeVisible();
  expect(screen.queryByText(/View all boards/)).not.toBeInTheDocument();
  type("  sToRe  ");
  expect(screen.getByRole("status")).toHaveTextContent("2 results");
  expect(screen.queryByText("Recently viewed")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Store.*Design studio/ })).toHaveAttribute("href", "/workspace/studio/project/store");
  expect(screen.getByRole("link", { name: /Store.*設計小組/ })).toHaveAttribute("href", "/workspace/guest/project/sale");
  type("設計");
  expect(screen.getByRole("link", { name: /設計小組.*Shared with me/ })).toHaveAttribute("href", "/workspace/guest");
  type(".*");
  expect(screen.getByRole("status")).toHaveTextContent("0 results");
  expect(screen.getByText(/Try another workspace/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(search).toHaveFocus();
  expect(search).toHaveValue("");
  expect(screen.getByRole("radio", { name: "Shared with me 1" })).toBeChecked();
  expect(screen.getByRole("region", { name: "Recently viewed" })).toBeVisible();
  type("Store");
  fireEvent.keyDown(search, { key: "Escape", isComposing: true });
  expect(search).toHaveValue("Store");
  fireEvent.keyDown(search, { key: "Escape" });
  expect(search).toHaveValue("");
});

test("搜尋只用已驗證的清單，撤權立即失去入口，換帳號時清空搜尋", () => {
  const dashboard = () => <MemoryRouter><Dashboard /></MemoryRouter>;
  const { rerender } = render(dashboard());
  const next = mocks.listen.mock.calls[0][2];
  act(() => next(snapshot(["first", "host"])));
  fireEvent.click(screen.getByRole("radio", { name: "Shared with me 1" }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "host" } });
  expect(screen.getByRole("link", { name: /host workspace/ })).toBeVisible();
  act(() => next(snapshot(["first", "host"], true)));
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  act(() => next(snapshot(["first"])));
  expect(screen.getByRole("searchbox")).toHaveValue("host");
  expect(screen.getByRole("status")).toHaveTextContent("0 results");
  expect(screen.queryByText("host workspace")).not.toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Escape" });
  expect(screen.getByRole("radio", { name: "Shared with me 0" })).toBeChecked();
  expect(mocks.listen).toHaveBeenCalledOnce();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "first" } });
  mocks.user = { uid: "second", displayName: "Second" };
  rerender(dashboard());
  act(() => mocks.listen.mock.calls[1][2](snapshot(["second"])));
  expect(screen.getByRole("searchbox")).toHaveValue("");
  expect(screen.queryByText("first workspace")).not.toBeInTheDocument();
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
