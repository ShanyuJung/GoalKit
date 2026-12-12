import type { CardInterface } from "../../types";
import { updateProjectLists } from "./updateProjectLists";
import { validateCardChanges } from "./cardFields";

export type CardEdit = (card: Readonly<CardInterface>) => Partial<Omit<CardInterface, "id">>;

export const updateCard = (projectID: string, cardID: string, edit: CardEdit) => {
  return updateProjectLists(projectID, lists => {
    const listIndex = lists.findIndex(list => list.cards.some(card => card.id === cardID));
    if (listIndex < 0) throw new Error("Card no longer exists.");

    const list = lists[listIndex];
    const cardIndex = list.cards.findIndex(card => card.id === cardID);
    const card = list.cards[cardIndex];
    const patch = edit(card);
    if (Object.keys(patch).length === 0) return lists;
    validateCardChanges(patch);

    const cards = list.cards.slice();
    cards[cardIndex] = { ...card, ...patch };
    const updatedLists = lists.slice();
    updatedLists[listIndex] = { ...list, cards };
    return updatedLists;
  });
};
