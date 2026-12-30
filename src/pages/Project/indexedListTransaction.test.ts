import { updateIndexedList } from "./indexedListTransaction";
import { auth } from "../../firebaseAuth";

vi.mock("../../firebaseAuth", () => ({
  auth: { currentUser: { uid: "owner", getIdToken: async () => "local-token" } },
  isBrowserEmulator: true,
  firebaseConfig: { projectId: "demo-goalkit-browser" },
}));

const values = (...entries: string[]) => ({ arrayValue: { values: entries.map(stringValue => ({ stringValue })) } });
const board = [{ found: { fields: { cardIds: values("b", "a", "c"), boardLists: values("x:X", "y:Y") } } }];
const cards = ["a", "b"].map(id => ({ document: { name: "cards/" + id, fields: { position: { integerValue: "399" } } } }));
const move = { type: "moveAll", fromID: "x", toID: "y" } as const;

function setup(...results: unknown[]) {
  const send = vi.fn(async (url: string, options: RequestInit) => {
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:8088\//);
    expect(options.headers).toMatchObject({ Authorization: "Bearer local-token" });
    const result = results.shift();
    if (result instanceof Error) throw result;
    return result instanceof Response ? result : Response.json(result);
  });
  vi.stubGlobal("fetch", send);
  return send;
}

afterEach(() => vi.unstubAllGlobals());

test("交易衝突會重新查詢，保留同位置順序且只更新欄位和位置", async () => {
  const send = setup(
    { transaction: "old" }, board, cards, Response.json({ error: { status: "ABORTED" } }, { status: 409 }), {},
    { transaction: "new" }, board, cards, {},
  );
  await updateIndexedList("board", move, "owner");
  expect(send.mock.calls[4][0]).toMatch(/:rollback$/);
  const { transaction, writes } = JSON.parse(String(send.mock.calls[8][1].body));
  expect(transaction).toBe("new");
  expect(writes[0].update.fields.cardIds).toEqual(values("c", "b", "a"));
  expect(writes[1].update.name).toMatch(/cards\/b$/);
  expect(writes[1].updateMask.fieldPaths).toEqual(["listId", "position"]);
});

test("拒絕存取時不重送寫入，也不降級成全板交易", async () => {
  const send = setup({ transaction: "first" }, Response.json({ error: { status: "PERMISSION_DENIED" } }, { status: 403 }), {});
  await expect(updateIndexedList("board", move, "owner")).rejects.toMatchObject({ code: "permission-denied" });
  expect(send.mock.calls.map(([url]) => url.split(":").at(-1))).toEqual(["beginTransaction", "batchGet", "rollback"]);
});

test("切換帳號後不能用另一位成員的身分執行先前的操作", async () => {
  const send = setup();
  await expect(updateIndexedList("board", move, "other")).rejects.toMatchObject({ code: "unauthenticated" });
  expect(auth.currentUser?.uid).toBe("owner");
  expect(send).not.toHaveBeenCalled();
});

test("無法確認提交結果時不自動重送操作", async () => {
  const send = setup({ transaction: "first" }, board, cards, new TypeError("offline"), {});
  await expect(updateIndexedList("board", move, "owner")).rejects.toThrow("offline");
  expect(send.mock.calls.filter(([url]) => url.endsWith(":commit"))).toHaveLength(1);
});
