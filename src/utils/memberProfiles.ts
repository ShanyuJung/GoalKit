import { User } from "firebase/auth";
import { doc, getDoc, writeBatch } from "firebase/firestore";
import { db } from "../firebase";
import { MemberInterface } from "../types";

export const memberName = (uid: string, name?: string | null) =>
  name?.trim().slice(0, 80) || `Member ${uid.slice(0, 6)}`;

export const toMember = (uid: string, name?: string | null): MemberInterface => ({
  uid, displayName: memberName(uid, name), email: "",
});

// Share only a basic name card, never email, presence or a storage download URL.
export const syncMemberProfile = async (user: User) => {
  if (!user.email) throw new Error("This account has no email address.");
  const displayName = memberName(user.uid, user.displayName);
  const privateRef = doc(db, "users", user.uid);
  const publicRef = doc(db, "memberProfiles", user.uid);
  const [privateSnapshot, publicSnapshot] = await Promise.all([
    getDoc(privateRef), getDoc(publicRef),
  ]);
  const privateData = privateSnapshot.data();
  const publicData = publicSnapshot.data();
  const batch = writeBatch(db);
  let changed = false;
  if (privateData?.uid !== user.uid || privateData?.email !== user.email ||
      privateData?.displayName !== displayName) {
    batch.set(privateRef, { uid: user.uid, email: user.email, displayName }, { merge: true });
    changed = true;
  }
  if (publicData?.uid !== user.uid || publicData?.displayName !== displayName) {
    batch.set(publicRef, { uid: user.uid, displayName });
    changed = true;
  }
  if (changed) await batch.commit();
};

export const getMemberProfile = async (uid: string) => {
  if (!uid || uid.includes("/")) throw new Error("Invalid member ID.");
  const snapshot = await getDoc(doc(db, "memberProfiles", uid));
  if (!snapshot.exists()) return null;
  const name = snapshot.data().displayName;
  return toMember(uid, typeof name === "string" ? name : null);
};

export const getMemberProfiles = async (uids: string[]) => {
  const ids = Array.from(new Set(uids));
  const members: MemberInterface[] = [];
  for (let offset = 0; offset < ids.length; offset += 10) {
    members.push(...await Promise.all(ids.slice(offset, offset + 10).map(async uid =>
      await getMemberProfile(uid) || toMember(uid)
    )));
  }
  return members;
};
