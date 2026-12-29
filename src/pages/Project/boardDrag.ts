import type { DropResult } from "react-beautiful-dnd";
import type { ListInterface } from "../../types";

type Item = { id: string };
export type CardDrop = {
  sourceId: string;
  targetId: string;
  before?: string;
  after?: string;
};
export type BoardMove = ((lists: ListInterface[]) => ListInterface[] | null) & { cardDrop?: CardDrop };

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

// A transaction can finish before its listener delivers the new order. Replay
// only moves whose original order is still visible, using the incoming card data.
const boardOrder = (lists: ListInterface[]) =>
  JSON.stringify(lists.map(list => [list.id, list.cards.map(card => card.id)]));

export function createDropBuffer() {
  let pending: { before: string; move: BoardMove }[] = [];

  return {
    saved(before: ListInterface[], move: BoardMove, latest: ListInterface[]) {
      const order = boardOrder(before);
      if (order !== boardOrder(latest)) return latest;
      const moved = move(latest);
      if (!moved || boardOrder(moved) === order) return latest;
      pending.push({ before: order, move });
      return moved;
    },
    receive(lists: ListInterface[]) {
      if (!pending.length) return lists;
      const order = boardOrder(lists);
      const index = pending.findIndex(entry => entry.before === order);
      // A different order may be a newer move by another member.
      pending = index < 0 ? [] : pending.slice(index);
      return pending.reduce((current, entry) => entry.move(current) ?? current, lists);
    },
  };
}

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

  const move: BoardMove = latest => {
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
  const others = visibleTarget.cards.filter(card => card.id !== draggableId);
  move.cardDrop = {
    sourceId: source.droppableId, targetId: destination.droppableId,
    before: others[destination.index - 1]?.id, after: others[destination.index]?.id,
  };
  return move;
};
