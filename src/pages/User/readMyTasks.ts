import { collection, doc, getDocFromServer, getDocsFromServer, query, where } from "firebase/firestore";
import { db } from "../../firebase";
import type { CardInterface, ProjectInterface } from "../../types";
import { assignedTasks, type TaskBoard } from "./myTasks";

export async function readMyTasks(board: TaskBoard, uid: string) {
  const ref = doc(db, "projects", board.id);
  const snapshot = await getDocFromServer(ref);
  const project = snapshot.data() as ProjectInterface | undefined;
  if (!project || project.workspaceID !== board.workspaceID) {
    throw new Error("This board is unavailable.");
  }

  if (!project.cardIds) {
    const cards = (project.lists ?? []).flatMap(list => list.cards ?? []);
    return assignedTasks(cards, uid);
  }
  if (project.cardIds.length === 0) return [];

  // Upgraded boards hold one document per card. Only request this member's assignments.
  const mine = query(collection(ref, "cards"), where("owner", "array-contains", uid));
  const result = await getDocsFromServer(mine);
  const indexed = new Set(project.cardIds);
  const cards = result.docs.filter(item => indexed.has(item.id))
    .map(item => ({ ...item.data(), id: item.id } as CardInterface));
  return assignedTasks(cards, uid);
}
