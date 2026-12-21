import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, query } from "firebase/firestore";
import { db } from "../../firebase";
import { firestoreErrorMessage } from "../../utils/firestoreErrorMessage";
import { sortedComments, type CardComment, type Thread } from "./cardComments";

type Snapshot = {
  projectID: string;
  threads?: Map<string, CardComment[]>;
  error?: string;
};

export function useBoardComments(projectID?: string) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [attempt, setAttempt] = useState(0);
  const retry = () => {
    setSnapshot(undefined);
    setAttempt(n => n + 1);
  };

  useEffect(() => {
    if (!projectID) return;
    let active = true;
    // Upgraded boards hold at most 400 cards. Detect overflow instead of displaying partial counts.
    const threads = query(collection(db, "projects", projectID, "threads"), limit(401));
    const stop = onSnapshot(threads, { includeMetadataChanges: true }, result => {
      if (!active) return;
      if (result.metadata.fromCache) {
        setSnapshot(undefined);
        return;
      }
      if (result.metadata.hasPendingWrites) return;
      if (result.size > 400) {
        setSnapshot({ projectID, error: "This board has more than 400 comment threads." });
        return;
      }
      setSnapshot({ projectID, threads: new Map(result.docs.map(item =>
        [item.id, sortedComments(item.data() as Thread)])) });
    }, error => {
      if (active) setSnapshot({ projectID, error: firestoreErrorMessage(error, "Could not load comments.") });
    });
    return () => { active = false; stop(); };
  }, [projectID, attempt]);

  const current = projectID && snapshot?.projectID === projectID ? snapshot : undefined;
  return { threads: current?.threads, error: current?.error, retry };
}

export type BoardComments = ReturnType<typeof useBoardComments>;
