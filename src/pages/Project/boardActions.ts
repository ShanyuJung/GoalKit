import type { CardInterface, ListInterface } from "../../types";
import { validateCardChanges } from "./cardFields";

export type BoardAction =
  | { type: "addCard"; listID: string; card: CardInterface }
  | { type: "addList"; list: ListInterface }
  | { type: "deleteCard"; cardID: string }
  | { type: "deleteList"; listID: string; cardIDs: string[] }
  | { type: "moveAll"; fromID: string; toID: string };

const requireList = (lists: ListInterface[], id: string) => {
  const list = lists.find(item => item.id === id);
  if (!list) throw new Error("The list no longer exists.");
  return list;
};

export const applyBoardAction = (lists: ListInterface[], action: BoardAction): ListInterface[] => {
  switch (action.type) {
    case "addList":
      return [...lists, action.list];
    case "addCard": {
      const list = requireList(lists, action.listID);
      validateCardChanges({ title: action.card.title });
      return lists.map(item => item === list ? { ...item, cards: [...item.cards, action.card] } : item);
    }
    case "deleteCard": {
      const list = lists.find(item => item.cards.some(card => card.id === action.cardID));
      if (!list) return lists;
      return lists.map(item => item === list
        ? { ...item, cards: item.cards.filter(card => card.id !== action.cardID) }
        : item);
    }
    case "deleteList": {
      const list = lists.find(item => item.id === action.listID);
      if (!list) return lists;
      const confirmedCards = new Set(action.cardIDs);
      if (list.cards.length !== confirmedCards.size || list.cards.some(card => !confirmedCards.has(card.id))) {
        throw new Error("The list's cards changed. Review the list before deleting it.");
      }
      return lists.filter(item => item !== list);
    }
    case "moveAll": {
      if (action.fromID === action.toID) return lists;
      const from = requireList(lists, action.fromID);
      const to = requireList(lists, action.toID);
      if (from.cards.length === 0) return lists;
      return lists.map(list => {
        if (list === from) return { ...list, cards: [] };
        if (list === to) return { ...list, cards: [...list.cards, ...from.cards] };
        return list;
      });
    }
  }
};
