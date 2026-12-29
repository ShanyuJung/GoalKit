import { arrayRemove, arrayUnion, doc, runTransaction, updateDoc } from "firebase/firestore";
import { db } from "../../firebase";
import type { BoardMove } from "./boardDrag";
import { moveIndexedCard, readBoard, readProject, updateBoardLayout, writeBoard } from "./projectCards";

export type FinishDrag = (move?: BoardMove) => Promise<void>;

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
        if (type === "BOARD") {
          return updateBoardLayout(transaction, ref, move, shouldClear ? removeMarker : {});
        }
        const stored = await readProject(transaction, ref);
        if (stored.cardIds && move.cardDrop) {
          return moveIndexedCard(transaction, ref, stored, draggableID, move.cardDrop, shouldClear ? removeMarker : {});
        }
        const current = await readBoard(transaction, ref, stored);
        const lists = move(current.project.lists);
        if (!lists) throw new Error("The card or list changed while dragging.");
        writeBoard(transaction, ref, current, lists, shouldClear ? removeMarker : {});
      });
    } catch (error) {
      if (shouldClear) void updateDoc(ref, removeMarker).catch(() => undefined);
      throw error;
    }
  };
};
