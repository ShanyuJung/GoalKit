import type { CardInterface } from "../../types";
import { doc, runTransaction } from "firebase/firestore";
import { db } from "../../firebase";
import { editBoardCard } from "./projectCards";
import { validateCardChanges } from "./cardFields";

export type CardEdit = (card: Readonly<CardInterface>) => Partial<Omit<CardInterface, "id">>;

export const updateCard = (projectID: string, cardID: string, edit: CardEdit) =>
  runTransaction(db, transaction => {
    return editBoardCard(transaction, doc(db, "projects", projectID), cardID, card => {
      const patch = edit(card);
      if (Object.keys(patch).length === 0) return card;
      validateCardChanges(patch);
      return { ...card, ...patch };
    });
  });
