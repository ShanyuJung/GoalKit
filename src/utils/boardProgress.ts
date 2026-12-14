import type { ListInterface } from "../types";

export function boardProgress(lists: ListInterface[]) {
  let total = 0;
  let value = 0;
  for (const { cards } of lists) {
    total += cards.length;
    for (const card of cards) {
      if (card.complete) value++;
    }
  }
  return { name: "Complete", value, total, percent: total ? Math.round(value / total * 100) : 0 };
}
