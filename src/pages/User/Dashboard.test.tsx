import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Dashboard from "./Dashboard";
import WorkspaceOverview from "./components/WorkspaceOverview";

const mocks = vi.hoisted(() => ({
  user: { uid: "first", displayName: "First" },
  getDocs: vi.fn(),
}));
vi.mock("../../contexts/AuthContext", () => ({ useAuth: () => ({ currentUser: mocks.user }) }));
vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn(),
  query: (_ref: unknown, filter: unknown) => filter,
  where: (field: string, _op: string, value: unknown) => ({ field, value }),
  getDocs: mocks.getDocs,
}));
vi.mock("./components/DashboardSidebar", () => ({ default: () => null }));
vi.mock("./components/Profile", () => ({ default: () => null }));

const workspaceRows = (uid: string, title: string) => ({
  docs: [{ data: () => ({ id: uid, owner: uid, title }) }],
  forEach: (read: (item: { data: () => object }) => void) =>
    read({ data: () => ({ id: uid, owner: uid, title }) }),
});

test("switching accounts abandons the old dashboard request and queries both new workspace lists", async () => {
  let finishFirst: (value: ReturnType<typeof workspaceRows>) => void = () => undefined;
  mocks.getDocs.mockImplementation(({ field, value }) => {
    if (field === "owner" && value === "first") {
      return new Promise(resolve => { finishFirst = resolve; });
    }
    return Promise.resolve(workspaceRows(
      field === "owner" ? "second" : "host",
      field === "owner" ? "Second workspace" : "Guest workspace for second",
    ));
  });
  const screenForDashboard = () => <MemoryRouter><Dashboard /></MemoryRouter>;
  const { rerender } = render(screenForDashboard());
  mocks.user = { uid: "second", displayName: "Second" };
  rerender(screenForDashboard());
  await act(async () => finishFirst(workspaceRows("first", "First workspace")));
  expect(mocks.getDocs).toHaveBeenCalledWith({ field: "owner", value: "second" });
  expect(await screen.findByText("Second workspace")).toBeVisible();
  expect(screen.getByText("Guest workspace for second")).toBeVisible();
  expect(screen.queryByText("First workspace")).not.toBeInTheDocument();
  expect(mocks.getDocs).toHaveBeenCalledWith({ field: "members", value: ["second"] });
});

const room = {
  id: "studio", title: "Design studio", owner: "alex", members: ["alex", "jay"],
  projects: ["Launch", "Portfolio", "Store"].map(title => ({ title, id: title.toLowerCase() })),
};

test("首次建立工作區時直接聚焦名稱，取消後可重新建立", () => {
  const create = vi.fn();
  render(<MemoryRouter><WorkspaceOverview name="Alex" owned={[]} guest={[]} onCreate={create} /></MemoryRouter>);
  const open = () => fireEvent.click(screen.getByRole("button", { name: "Create New Workspace" }));
  open();
  const input = screen.getByLabelText("New workspace");
  expect(input).toHaveFocus();
  fireEvent.keyDown(input, { key: "Escape" });
  expect(input).not.toBeInTheDocument();
  open();
  fireEvent.change(screen.getByLabelText("New workspace"), { target: { value: "  Studio  " } });
  fireEvent.click(screen.getByRole("button", { name: "Add new workspace" }));
  expect(create).toHaveBeenCalledWith("Studio");
});

test("多工作區顯示正確數量，既有工作區在新增入口前，捷徑只列前兩個專案", () => {
  const other = { ...room, id: "web", title: "Website", projects: [] };
  render(<MemoryRouter><WorkspaceOverview name="Alex" owned={[room, other]} guest={[]} onCreate={vi.fn()} /></MemoryRouter>);
  expect(screen.getByText("2 workspaces · 3 projects")).toBeVisible();
  expect(screen.getByText("3 projects · 2 members")).toBeVisible();
  expect(screen.getByRole("link", { name: "Launch" })).toHaveAttribute("href", "/workspace/studio/project/launch");
  expect(screen.getByRole("link", { name: "Portfolio" })).toBeVisible();
  expect(screen.queryByText("Store")).not.toBeInTheDocument();
  expect(screen.getByText("Website").compareDocumentPosition(screen.getByText("Create New Workspace")))
    .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

test("只有受邀工作區時先顯示可開啟的工作區", () => {
  render(<MemoryRouter><WorkspaceOverview name="Jay" owned={[]} guest={[room]} onCreate={vi.fn()} /></MemoryRouter>);
  expect(screen.getByRole("link", { name: room.title })).toHaveAttribute("href", "/workspace/studio");
  expect(screen.getByText(room.title).compareDocumentPosition(screen.getByText("Create New Workspace")))
    .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});
