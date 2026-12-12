import type { DropResult } from "react-beautiful-dnd";
import type { ListInterface } from "../../types";

type Item = { id: string };
type BoardMove = (lists: ListInterface[]) => ListInterface[] | null;

const positionBetween = (visible: Item[], id: string, index: number) => {
  const otherItems = visible.filter(item => item.id !== id);
  const before = otherItems[index - 1]?.id;
  const after = otherItems[index]?.id;

  return (latest: Item[]) => {
    const next = latest.findIndex(item => item.id === after);
    if (next >= 0) return next;
    const previous = latest.findIndex(item => item.id === before);
    if (previous >= 0) return previous + 1;
    return Math.min(index, latest.length);
  };
};

export const prepareBoardDrag = (visible: ListInterface[], result: DropResult): BoardMove | null => {
  const { source, destination, draggableId, type } = result;
  if (!destination || (source.droppableId === destination.droppableId && source.index === destination.index)) {
    return null;
  }

  if (type === "BOARD") {
    const position = positionBetween(visible, draggableId, destination.index);
    return latest => {
      const moved = latest.find(list => list.id === draggableId);
      if (!moved) return null;
      const reordered = latest.filter(list => list.id !== draggableId);
      reordered.splice(position(reordered), 0, moved);
      return reordered;
    };
  }

  if (type !== "LIST") return null;
  const visibleTarget = visible.find(list => list.id === destination.droppableId);
  if (!visibleTarget) return null;
  const position = positionBetween(visibleTarget.cards, draggableId, destination.index);

  return latest => {
    const sourceList = latest.find(list => list.id === source.droppableId);
    const targetList = latest.find(list => list.id === destination.droppableId);
    const moved = sourceList?.cards.find(card => card.id === draggableId);
    if (!sourceList || !targetList || !moved) return null;

    const targetCards = targetList.cards.filter(card => card.id !== draggableId);
    targetCards.splice(position(targetCards), 0, moved);
    return latest.map(list => {
      if (list.id === targetList.id) return { ...list, cards: targetCards };
      if (list.id === sourceList.id) return { ...list, cards: list.cards.filter(card => card.id !== draggableId) };
      return list;
    });
  };
};
