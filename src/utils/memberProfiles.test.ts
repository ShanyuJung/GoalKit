import type { Mock } from "vitest";
import { User } from "firebase/auth";
import { getDoc, writeBatch } from "firebase/firestore";
import { getMemberProfiles, syncMemberProfile } from "./memberProfiles";

vi.mock("../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, collection: string, uid: string) => `${collection}/${uid}`,
  getDoc: vi.fn(), writeBatch: vi.fn(),
}));
const read = getDoc as Mock;
const batchSet = vi.fn();
const commit = vi.fn().mockResolvedValue(undefined);
beforeEach(() => {
  vi.clearAllMocks();
  (writeBatch as Mock).mockReturnValue({ set: batchSet, commit });
});
const user = { uid: "member", email: "private@example.test", displayName: "Member Name" } as User;
test("sync writes only name and UID to shared profile and merges private fields", async () => {
  read.mockResolvedValue({ data: () => undefined });
  await syncMemberProfile(user);
  expect(batchSet).toHaveBeenCalledWith("memberProfiles/member", { uid: "member", displayName: "Member Name" });
  expect(batchSet).toHaveBeenCalledWith("users/member", { uid: "member", displayName: "Member Name", email: "private@example.test" }, { merge: true });
  expect(commit).toHaveBeenCalledTimes(1);
});
test("unchanged profiles do not consume more writes", async () => {
  read.mockResolvedValue({ data: () => ({ uid: user.uid, email: user.email, displayName: user.displayName }) });
  await syncMemberProfile(user);
  expect(commit).not.toHaveBeenCalled();
});
test("missing legacy profiles keep assignment UIDs without exposing private fields", async () => {
  read.mockImplementation(async (path: string) => path.endsWith("old") ?
    { exists: () => false } :
    { exists: () => true, data: () => ({ displayName: "Name", email: "secret", photoURL: "private-url" }) });
  expect(await getMemberProfiles(["old", "new", "old"])).toEqual([
    { uid: "old", displayName: "Member old", email: "" },
    { uid: "new", displayName: "Name", email: "" },
  ]);
  expect(read).toHaveBeenCalledTimes(2);
});
test("permission failures propagate instead of being treated as missing members", async () => {
  read.mockRejectedValue(new Error("permission-denied"));
  await expect(getMemberProfiles(["member"])).rejects.toThrow("permission-denied");
});
