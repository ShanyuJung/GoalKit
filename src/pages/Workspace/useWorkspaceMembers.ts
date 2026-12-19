import { useEffect, useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebase";
import type { MemberInterface, WorkspaceInterface } from "../../types";
import { getMemberProfiles } from "../../utils/memberProfiles";
import { firestoreErrorMessage } from "../../utils/firestoreErrorMessage";

export function useWorkspaceMembers(workspace: WorkspaceInterface | null, userID?: string, workspaceID?: string) {
  const scope = useMemo(() => ({ workspace, userID, workspaceID }), [workspace, userID, workspaceID]);
  const [refresh, setRefresh] = useState<{ scope: typeof scope }>();
  const [data, setData] = useState<{
    scope: typeof scope;
    members?: MemberInterface[];
    error?: string;
    denied?: boolean;
  }>();
  const current = data?.scope === scope ? data : undefined;
  const allowed = Boolean(userID && workspace?.members.includes(userID));
  const retry = () => {
    setData(undefined);
    setRefresh({ scope });
  };

  useEffect(() => {
    if (!scope.workspace || !scope.workspaceID || !allowed) return;
    let active = true;
    const load = async (members: string[], id: string) => {
      try {
        if (refresh?.scope === scope) {
          const snapshot = await getDoc(doc(db, "workspaces", id));
          if (!active) return;
          const latest = snapshot.data() as WorkspaceInterface | undefined;
          if (!scope.userID || !latest?.members.includes(scope.userID)) {
            setData({ scope, denied: true });
            return;
          }
          members = latest.members;
        }
        const profiles = await getMemberProfiles(members);
        if (active) setData({ scope, members: profiles });
      } catch (error) {
        if (!active) return;
        const denied = typeof error === "object" && error !== null && "code" in error && error.code === "permission-denied";
        setData({ scope, denied, error: firestoreErrorMessage(error, "Could not load members. Check your connection.") });
      }
    };
    void load(scope.workspace.members, scope.workspaceID);
    return () => { active = false; };
  }, [scope, allowed, refresh]);

  return { members: current?.members, error: current?.error, canAccess: allowed && !current?.denied, retry };
}
