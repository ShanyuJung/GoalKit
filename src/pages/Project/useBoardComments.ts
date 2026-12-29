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
    let threadsByCard: Map<string, CardComment[]> | undefined;
    // Upgraded boards hold at most 400 cards. Detect overflow instead of displaying partial counts.
    const threads = query(collection(db, "projects", projectID, "threads"), limit(401));
    const stop = onSnapshot(threads, { includeMetadataChanges: true }, result => {
      if (!active) return;
      if (result.metadata.fromCache) {
        threadsByCard = undefined;
        setSnapshot(undefined);
        return;
      }
      if (result.metadata.hasPendingWrites) {
        threadsByCard = undefined;
        return;
      }
      if (result.size > 400) {
        threadsByCard = undefined;
        setSnapshot({ projectID, error: "This board has more than 400 comment threads." });
        return;
      }
      // Changes are relative to the immediately preceding snapshot, including skipped ones.
      if (!threadsByCard) {
        threadsByCard = new Map(result.docs.map(item =>
          [item.id, sortedComments(item.data() as Thread)]));
      } else {
        const changes = result.docChanges();
        if (!changes.length) return;
        threadsByCard = new Map(threadsByCard);
        for (const { type, doc } of changes) {
          if (type === "removed") threadsByCard.delete(doc.id);
          else threadsByCard.set(doc.id, sortedComments(doc.data() as Thread));
        }
      }
      setSnapshot({ projectID, threads: threadsByCard });
    }, error => {
      if (active) setSnapshot({ projectID, error: firestoreErrorMessage(error, "Could not load comments.") });
    });
    return () => { active = false; stop(); };
  }, [projectID, attempt]);

  const current = projectID && snapshot?.projectID === projectID ? snapshot : undefined;
  return { threads: current?.threads, error: current?.error, retry };
}

export type BoardComments = ReturnType<typeof useBoardComments>;
