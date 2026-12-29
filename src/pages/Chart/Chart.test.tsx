import { act, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { observeBoard } from "../Project/projectCards";
import Chart from "./Chart";

const route = vi.hoisted(() => ({
  params: { workspaceID: "workspace", projectID: "first", chartType: "progress" },
  workspace: { members: ["member"] },
  user: { uid: "member" },
  header: null as HTMLDivElement | null,
}));

vi.mock("react-router", async importOriginal => ({
  ...await importOriginal<typeof import("react-router")>(),
  useOutletContext: () => route.header,
  useLoaderData: () => route.workspace,
  useParams: () => route.params,
}));
vi.mock("../../contexts/AuthContext", () => ({ useAuth: () => ({ currentUser: route.user }) }));
vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({ doc: (_db: unknown, _collection: string, id: string) => id }));
vi.mock("../Project/projectCards", () => ({ observeBoard: vi.fn() }));
vi.mock("../../utils/memberProfiles", () => ({ getMemberProfiles: vi.fn().mockResolvedValue([]) }));
vi.mock("./components/ChartSidebar", () => ({ default: () => null }));
vi.mock("./components/ProgressChart/ProgressChart", () => ({ default: () => <div>Progress chart</div> }));

const board = (id: string) => ({ id, title: `Board ${id}`, lists: [], workspaceID: "workspace" });

test("switching charts within a workspace unsubscribes from the old board", async () => {
  const unsubscribe = vi.fn();
  const observe = vi.mocked(observeBoard);
  observe.mockReturnValue(unsubscribe);
  const { rerender } = render(<Chart />);
  const [, firstBoard] = observe.mock.calls[0];
  await act(async () => firstBoard(board("first")));
  expect(screen.getByText("Board first")).toBeVisible();

  route.params = { ...route.params, projectID: "second" };
  rerender(<Chart />);
  expect(observe).toHaveBeenCalledTimes(2);
  expect(unsubscribe).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Board first")).not.toBeInTheDocument();
  const [, secondBoard] = observe.mock.calls[1];
  act(() => secondBoard(board("second")));
  act(() => firstBoard(board("first")));
  expect(screen.getByText("Board second")).toBeVisible();
});

test("手機圖表頂列在撤權後移除看板名稱，離開頁面後清空", async () => {
  const header = document.createElement("div");
  route.header = header;
  const observe = vi.mocked(observeBoard);
  observe.mockReturnValue(() => {});
  try {
    const { unmount } = render(<MemoryRouter><Chart /></MemoryRouter>);
    const [, loaded, denied] = observe.mock.calls.at(-1)!;
    await act(async () => loaded(board("current")));
    expect(within(header).getByRole("heading").textContent).toBe("Progress Chart");
    expect(header.textContent).toContain("Board current");
    act(() => denied({ name: "FirebaseError", code: "permission-denied", message: "Access revoked" }));
    expect(header.textContent).not.toContain("Board current");
    expect(header.querySelector("[title='Board current']")).toBeNull();
    unmount();
    expect(header.childElementCount).toBe(0);
  } finally {
    route.header = null;
  }
});
