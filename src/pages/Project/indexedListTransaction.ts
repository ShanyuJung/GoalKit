import { auth, firebaseConfig, isBrowserEmulator } from "../../firebaseAuth";
import type { BoardAction } from "./boardActions";

type ListAction = Extract<BoardAction, { type: "moveAll" | "deleteList" }>;
type Value = { stringValue?: string; integerValue?: string; arrayValue?: { values?: Value[] } };
type Document = { name: string; fields: Record<string, Value> };
type ReadResult = { found?: Document; missing?: string; document?: Document };

const strings = (field: Value) => {
  if (!field?.arrayValue) throw new Error("Reload the board to check its storage format.");
  return (field.arrayValue.values ?? []).map(value => {
    if (!value.stringValue) throw new Error("The board index is invalid.");
    return value.stringValue;
  });
};
const array = (items: string[]) => ({ arrayValue: { values: items.map(stringValue => ({ stringValue })) } });
const patch = (name: string, fields: Record<string, Value>) => ({
  update: { name, fields }, updateMask: { fieldPaths: Object.keys(fields) }, currentDocument: { exists: true },
});

// The Web SDK can only get individual documents in a transaction. Keep the query
// and writes in one Firestore REST transaction, using the signed-in user's ID token.
export async function updateIndexedList(projectID: string, action: ListAction, userID: string) {
  const user = auth.currentUser;
  if (!user || user.uid !== userID) throw { code: "unauthenticated" };
  if (!/^[\w-]+$/.test(projectID)) throw new Error("Invalid board ID.");
  const host = isBrowserEmulator ? "http://127.0.0.1:8088" : "https://firestore.googleapis.com";
  const root = `projects/${firebaseConfig.projectId}/databases/(default)/documents`;
  const path = `projects/${projectID}`;
  const board = `${root}/${path}`;
  const token = await user.getIdToken();
  const request = async <T>(method: string, body: object): Promise<T> => {
    if (auth.currentUser !== user) throw { code: "unauthenticated" };
    const response = await fetch(`${host}/v1/${root}${method}`, {
      method: "POST", redirect: "error",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    const result = await response.json();
    if (!response.ok) {
      const code = result.error?.status?.toLowerCase().replaceAll("_", "-");
      throw Object.assign(new Error("Could not update this list. Please retry."), { code });
    }
    return result;
  };

  for (let attempt = 0; attempt < 4; attempt++) {
    const { transaction } = await request<{ transaction: string }>(":beginTransaction", { options: { readWrite: {} } });
    if (!transaction) throw new Error("Could not start a board transaction.");
    let committed = false;
    try {
      const [record] = await request<ReadResult[]>(":batchGet", {
        transaction, documents: [board], mask: { fieldPaths: ["cardIds", "boardLists"] },
      });
      if (!record?.found) throw new Error("The board no longer exists.");
      const ids = strings(record.found.fields.cardIds);
      const lists = strings(record.found.fields.boardLists);
      const source = action.type === "moveAll" ? action.fromID : action.listID;
      const inSource = (item: string) => item.startsWith(source + ":");
      if (!lists.some(inSource)) throw new Error("The list no longer exists.");
      if (action.type === "moveAll") {
        if (source === action.toID) return;
        if (!lists.some(item => item.startsWith(action.toID + ":"))) {
          throw new Error("The destination list no longer exists.");
        }
      }
      const results = await request<ReadResult[]>(`/${path}:runQuery`, {
        transaction,
        structuredQuery: {
          from: [{ collectionId: "cards" }],
          select: { fields: [{ fieldPath: "position" }] },
          where: { fieldFilter: {
            field: { fieldPath: "listId" }, op: "EQUAL", value: { stringValue: source },
          } },
          limit: 401,
        },
      });
      const positions = new Map<string, number>();
      for (const { document } of results) {
        if (!document) continue;
        const id = document.name.split("/").at(-1)!;
        const position = Number(document.fields.position?.integerValue);
        if (!Number.isInteger(position) || position < 0 || position > 399 || !ids.includes(id)) {
          throw new Error("The list contains invalid cards. Check the board before retrying.");
        }
        positions.set(id, position);
      }
      const remaining = ids.filter(id => !positions.has(id));
      // Equal positions retain the order of cardIds, independent of query order.
      const cards = ids.filter(id => positions.has(id)).sort((a, b) => positions.get(a)! - positions.get(b)!);
      const writes = [];
      if (action.type === "moveAll") {
        if (!cards.length) return;
        writes.push(patch(board, { cardIds: array([...remaining, ...cards]) }));
        for (const id of cards) {
          writes.push(patch(`${board}/cards/${id}`, {
            listId: { stringValue: action.toID }, position: { integerValue: "399" },
          }));
        }
      } else {
        const confirmed = new Set(action.cardIDs);
        if (confirmed.size !== cards.length || cards.some(id => !confirmed.has(id))) {
          throw new Error("The list's cards changed. Review the list before deleting it.");
        }
        writes.push(patch(board, {
          boardLists: array(lists.filter(item => !inSource(item))), cardIds: array(remaining),
        }));
        if (cards.length) {
          const threads = await request<ReadResult[]>(":batchGet", {
            transaction, documents: cards.map(id => `${board}/threads/${id}`), mask: { fieldPaths: ["changed"] },
          });
          for (const { found } of threads) if (found) writes.push({ delete: found.name });
          for (const id of cards) writes.push({ delete: `${board}/cards/${id}` });
        }
      }
      await request(":commit", { transaction, writes });
      committed = true;
      return;
    } catch (error) {
      if (attempt === 3 || !(error instanceof Error) || !("code" in error) || error.code !== "aborted") throw error;
    } finally {
      if (!committed) await request(":rollback", { transaction }).catch(() => undefined);
    }
    await new Promise(resolve => setTimeout(resolve, 100 * 2 ** attempt + Math.random() * 100));
  }
}
