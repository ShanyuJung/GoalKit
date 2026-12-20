import { cardPriorities, type CardPriority } from "../../types";

export const isCardPriority = (value: unknown): value is CardPriority =>
  cardPriorities.some(level => level === value);

export class CardFieldError extends Error {}

const nonEmptyText = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const validDate = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && Math.abs(value) <= 8.64e15;

const validTime = (value: unknown) => {
  if (!value || typeof value !== "object" || !("start" in value) || !("deadline" in value)) return false;
  return validDate(value.start) && validDate(value.deadline) && value.start < value.deadline;
};

const validTodo = (value: unknown) => {
  if (!value || typeof value !== "object" || !("id" in value) || !("title" in value) || !("isDone" in value)) return false;
  return nonEmptyText(value.id) && nonEmptyText(value.title) && typeof value.isDone === "boolean";
};

const fields = new Map<string, [(value: unknown) => boolean, string]>([
  ["title", [value => nonEmptyText(value) && value.length <= 50, "Enter a card title of 1–50 characters."]],
  ["description", [value => typeof value === "string" && value.length <= 500, "Use at most 500 characters for the description."]],
  ["time", [validTime, "Enter a valid start time and a later deadline."]],
  ["complete", [value => typeof value === "boolean", "The completion status is invalid."]],
  ["priority", [isCardPriority, "Choose a valid priority."]],
  ["owner", [value => Array.isArray(value) && value.every(nonEmptyText), "The card has an invalid assignee."]],
  ["tagsIDs", [value => Array.isArray(value) && value.every(nonEmptyText), "The card has an invalid tag."]],
  ["todo", [value => Array.isArray(value) && value.every(validTodo), "Check the card's checklist items and try again."]],
]);

export const validateCardChanges = (changes: Record<string, unknown>) => {
  for (const [name, value] of Object.entries(changes)) {
    const field = fields.get(name);
    if (!field) throw new CardFieldError("This card field cannot be edited.");
    const [valid, message] = field;
    if (!valid(value)) throw new CardFieldError(message);
  }
};
