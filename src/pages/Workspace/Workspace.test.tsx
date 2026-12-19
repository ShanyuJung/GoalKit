import { act, fireEvent, render, screen } from "@testing-library/react";
import { getMemberProfiles } from "../../utils/memberProfiles";
import Workspace from "./Workspace";
import { getDoc } from "firebase/firestore";

const route = vi.hoisted(() => ({
  workspaceID: "first",
  workspace: { id: "first", title: "Workspace first", owner: "owner", members: ["owner", "first"], projects: [] },
}));

vi.mock("react-router", () => ({
  useLoaderData: () => route.workspace,
  useNavigate: () => vi.fn(),
  useParams: () => ({ workspaceID: route.workspaceID }),
}));
vi.mock("../../contexts/AuthContext", () => ({ useAuth: () => ({ currentUser: { uid: "owner" } }) }));
vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({ doc: vi.fn(), getDoc: vi.fn() }));
vi.mock("../../utils/memberProfiles", () => ({ getMemberProfiles: vi.fn() }));
vi.mock("./components/WorkspaceSidebar", () => ({
  default: ({ setContentType }: { setContentType: (content: string) => void }) =>
    <button onClick={() => setContentType("member")}>Members</button>,
}));

test("changing workspace while member names load displays only the new workspace members", async () => {
  let finishFirst: (profiles: Awaited<ReturnType<typeof getMemberProfiles>>) => void = () => undefined;
  vi.mocked(getMemberProfiles)
    .mockReturnValueOnce(new Promise(resolve => { finishFirst = resolve; }))
    .mockResolvedValueOnce([{ uid: "second", displayName: "New member", email: "" }]);
  const { rerender } = render(<Workspace />);
  fireEvent.click(screen.getByRole("button", { name: "Members" }));
  route.workspaceID = "second";
  route.workspace = { ...route.workspace, id: "second", title: "Workspace second", members: ["owner", "second"] };
  rerender(<Workspace />);
  await act(async () => finishFirst([{ uid: "first", displayName: "Old member", email: "" }]));
  expect(screen.getByText("Workspace second")).toBeVisible();
  expect(screen.getByText("New member")).toBeVisible();
  expect(screen.queryByText("Old member")).not.toBeInTheDocument();
});

test("名片載入失敗後可重試，撤權時不保留成員資料或邀請表單", async () => {
  vi.mocked(getMemberProfiles).mockRejectedValueOnce({ code: "unavailable" });
  vi.mocked(getDoc).mockRejectedValueOnce({ code: "permission-denied" });
  render(<Workspace />);
  fireEvent.click(screen.getByRole("button", { name: "Members" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("temporarily unavailable");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(screen.getByText("Loading members…")).toBeVisible();
  expect(await screen.findByText("Workspace access denied")).toBeVisible();
  expect(screen.queryByLabelText("Member ID")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Back to Dashboard" })).toBeVisible();
});
