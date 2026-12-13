import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Dashboard from "./Dashboard";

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
