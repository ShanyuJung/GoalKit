import type { CardPriority, ListInterface } from "../../types";
import { isCardPriority } from "./cardFields";

export function filterCards(lists: ListInterface[], keyword: string, priority: CardPriority | "all") {
  const query = keyword.trim();
  const active = !!query || priority !== "all";
  let pattern: RegExp | undefined;
  try {
    if (query) pattern = new RegExp(query, "i");
  } catch {
    // Keep an unfinished expression separate from a valid search with no matches.
  }
  const invalid = !!query && !pattern;
  let total = 0;
  let matched = 0;
  const byList = lists.map(({ cards }) => {
    total += cards.length;
    const visible = !active ? cards : invalid ? [] : cards.filter(card => {
      const level = isCardPriority(card.priority) ? card.priority : "none";
      return (priority === "all" || level === priority) && (!pattern || pattern.test(card.title));
    });
    matched += visible.length;
    return visible;
  });
  return { active, invalid, total, matched, byList };
}
