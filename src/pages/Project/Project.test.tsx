import { act, render, screen } from "@testing-library/react";
import { observeBoard } from "./projectCards";
import Project from "./Project";

const route = vi.hoisted(() => ({
  user: { uid: "member" },
  workspace: { members: ["member"] },
}));
vi.mock("react-router", () => ({
  useLoaderData: () => route.workspace,
  useParams: () => ({ workspaceID: "workspace", projectID: "project" }),
  useNavigate: () => vi.fn(),
}));
vi.mock("../../contexts/AuthContext", () => ({ useAuth: () => ({ currentUser: route.user }) }));
vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({ doc: vi.fn() }));
vi.mock("../../utils/memberProfiles", () => ({ getMemberProfiles: vi.fn().mockResolvedValue([]) }));
vi.mock("./projectCards", () => ({ observeBoard: vi.fn(), upgradeBoardCards: vi.fn() }));
vi.mock("./useBoardComments", () => ({ useBoardComments: () => ({}) }));
vi.mock("./components/ProjectSidebar", () => ({ default: () => null }));
vi.mock("react-beautiful-dnd", () => ({ DragDropContext: () => null, Droppable: () => null }));

test("switching to an account outside the workspace clears the board and stops listening", async () => {
  const unsubscribe = vi.fn();
  const observe = vi.mocked(observeBoard).mockReturnValue(unsubscribe);
  const { rerender } = render(<Project />);
  const [, updateBoard] = observe.mock.calls[0];
  await act(async () => updateBoard({ id: "project", workspaceID: "workspace", title: "Member board", lists: [] }));
  expect(screen.getByText("Member board")).toBeVisible();
  route.user = { uid: "outsider" };
  rerender(<Project />);
  expect(screen.queryByText("Member board")).not.toBeInTheDocument();
  expect(unsubscribe).toHaveBeenCalledTimes(1);
});
