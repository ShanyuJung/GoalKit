import { arrayRemove, arrayUnion, doc, runTransaction, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import type { ListInterface, ProjectInterface } from "../../types";

type Move = (lists: ListInterface[]) => ListInterface[] | null;
export type FinishDrag = (move?: Move) => Promise<void>;

export const startBoardDrag = (
  projectID: string, draggableID: string, type: string, displayName: string
): FinishDrag | undefined => {
  const ref = doc(db, "projects", projectID);
  const marker = type === "BOARD"
    ? { field: "draggingLists", value: { listID: draggableID, displayName } }
    : type === "LIST"
      ? { field: "draggingCards", value: { cardID: draggableID, displayName } }
      : undefined;
  if (!marker) return;

  const marked = updateDoc(ref, { [marker.field]: arrayUnion(marker.value) }).then(
    () => true, () => false
  );
  const removeMarker = { [marker.field]: arrayRemove(marker.value) };

  return async move => {
    const shouldClear = await marked;
    if (!move) {
      if (shouldClear) await updateDoc(ref, removeMarker);
      return;
    }

    try {
      await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(ref);
        const project = snapshot.data() as ProjectInterface | undefined;
        const lists = project && move(project.lists);
        if (!lists) throw new Error("The card or list changed while dragging.");
        transaction.update(ref, { lists, ...(shouldClear ? removeMarker : {}) });
      });
    } catch (error) {
      if (shouldClear) void updateDoc(ref, removeMarker).catch(() => undefined);
      throw error;
    }
  };
};
