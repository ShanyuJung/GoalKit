import { act, render, screen } from "@testing-library/react";
import { observeBoard } from "../Project/projectCards";
import Chart from "./Chart";

const route = vi.hoisted(() => ({
  params: { workspaceID: "workspace", projectID: "first", chartType: "progress" },
  workspace: { members: ["member"] },
  user: { uid: "member" },
}));

vi.mock("react-router", () => ({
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
