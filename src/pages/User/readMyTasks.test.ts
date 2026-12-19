import { getDocFromServer, getDocsFromServer, where } from "firebase/firestore";
import { readMyTasks } from "./readMyTasks";

vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  getDocFromServer: vi.fn(),
  getDocsFromServer: vi.fn(),
  where: vi.fn(),
  doc: vi.fn(),
  collection: vi.fn(),
  query: vi.fn(),
}));

const board = { id: "board", workspaceID: "room", workspace: "Studio", title: "Website", path: "/board" };
const mine = { id: "mine", title: "Landing", owner: ["alex"] };
const another = { id: "other", title: "Other", owner: ["lee"] };
function project(data: object) {
  vi.mocked(getDocFromServer).mockResolvedValueOnce({ data: () => ({ workspaceID: "room", ...data }) } as Awaited<ReturnType<typeof getDocFromServer>>);
}

beforeEach(() => { vi.clearAllMocks(); });

test("舊版直接從清單取出本人任務，不發出卡片查詢", async () => {
  project({ lists: [{ cards: [mine, another] }] });
  expect(await readMyTasks(board, "alex")).toMatchObject([{ id: "mine" }]);
  expect(getDocsFromServer).not.toHaveBeenCalled();
});

test("升級版只查本人指派且保留看板索引中的卡片", async () => {
  project({ cardIds: ["mine", "other"], lists: [] });
  vi.mocked(getDocsFromServer).mockResolvedValueOnce({
    docs: [mine, { ...mine, id: "removed" }].map(item => ({ id: item.id, data: () => item })),
  } as Awaited<ReturnType<typeof getDocsFromServer>>);
  expect(await readMyTasks(board, "alex")).toMatchObject([{ id: "mine" }]);
  expect(where).toHaveBeenCalledWith("owner", "array-contains", "alex");
  expect(getDocsFromServer).toHaveBeenCalledOnce();
});

test("升級版空看板不查卡片，工作區不符時拒絕顯示", async () => {
  project({ cardIds: [] });
  expect(await readMyTasks(board, "alex")).toEqual([]);
  project({ workspaceID: "different", lists: [{ cards: [mine] }] });
  await expect(readMyTasks(board, "alex")).rejects.toThrow("unavailable");
  expect(getDocsFromServer).not.toHaveBeenCalled();
});
