import { doc, runTransaction, serverTimestamp, type Timestamp } from "firebase/firestore";
import { v4 as uuid } from "uuid";
import { db } from "../../firebase";
import type { ProjectInterface } from "../../types";

export const maxComments = 50;
export const maxCommentLength = 1000;

interface Entry {
  author: string;
  text: string;
  time: Timestamp;
}
export interface Thread { items: Record<string, Entry> }
export type CardComment = Entry & { id: string };

export function sortedComments(thread: Thread): CardComment[] {
  return Object.entries(thread.items).map(([id, item]) => ({ ...item, id }))
    .sort((a, b) => b.time.seconds - a.time.seconds || b.time.nanoseconds - a.time.nanoseconds ||
      a.id.localeCompare(b.id));
}

export class CommentError extends Error {}

type Action = { type: "post"; text: string } | { type: "delete"; id: string };

export async function changeComment(projectID: string, cardID: string, uid: string, action: Action) {
  const board = doc(db, "projects", projectID);
  const ref = doc(board, "threads", cardID);
  const changed = action.type === "post" ? uuid() : action.id;

  await runTransaction(db, async tx => {
    const project = (await tx.get(board)).data() as ProjectInterface | undefined;
    if (!project) throw new CommentError("Board no longer exists.");
    // Resolve legacy coordinates on every retry so a concurrent move follows the card.
    const listIndex = project.lists.findIndex(list => list.cards.some(card => card.id === cardID));
    const cardIndex = project.lists[listIndex]?.cards.findIndex(card => card.id === cardID) ?? -1;
    if (project.cardIds ? !project.cardIds.includes(cardID) : cardIndex < 0) {
      throw new CommentError("Card no longer exists.");
    }

    const thread = (await tx.get(ref)).data() as Thread | undefined;
    const items = { ...thread?.items };
    if (action.type === "post") {
      const text = action.text.trim();
      if (!text || text.length > maxCommentLength) throw new CommentError("Enter 1–1000 characters.");
      if (Object.keys(items).length >= maxComments) throw new CommentError("This card has reached 50 comments.");
      tx.set(ref, { listIndex, cardIndex, changed, items: {
        ...items, [changed]: { author: uid, text, time: serverTimestamp() },
      } });
    } else {
      if (!Object.hasOwn(items, changed)) return;
      if (items[changed].author !== uid) throw new CommentError("You can only delete your own comments.");
      delete items[changed];
      if (Object.keys(items).length) tx.set(ref, { listIndex, cardIndex, changed, items });
      else tx.delete(ref);
    }
  });
}
