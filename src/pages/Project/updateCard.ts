import { doc, runTransaction } from "firebase/firestore";
import { db } from "../../firebase";
import { CardInterface, ProjectInterface } from "../../types";

export type CardEdit = (card: Readonly<CardInterface>) => Partial<Omit<CardInterface, "id">>;

export const updateCard = (projectID: string, cardID: string, edit: CardEdit) => {
  const projectRef = doc(db, "projects", projectID);
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(projectRef);
    const project = snapshot.data() as ProjectInterface | undefined;
    const listIndex = project?.lists.findIndex(list => list.cards.some(card => card.id === cardID)) ?? -1;
    if (!project || listIndex < 0) throw new Error("Card no longer exists.");

    const list = project.lists[listIndex];
    const cardIndex = list.cards.findIndex(card => card.id === cardID);
    const card = list.cards[cardIndex];
    const patch = edit(card);
    if (Object.keys(patch).length === 0) return;

    const cards = list.cards.slice();
    cards[cardIndex] = { ...card, ...patch };
    const lists = project.lists.slice();
    lists[listIndex] = { ...list, cards };
    transaction.update(projectRef, { lists });
  });
};
