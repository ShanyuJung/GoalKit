import { CardFieldError, validateCardChanges } from "./cardFields";

test.each([
  [{ title: "  " }],
  [{ title: "a".repeat(51) }],
  [{ description: "a".repeat(501) }],
  [{ time: { start: 100, deadline: 100 } }],
  [{ time: { start: NaN, deadline: 200 } }],
  [{ complete: "false" }],
  [{ priority: "urgent" }],
  [{ priority: 3 }],
  [{ priority: null }],
  [{ owner: ["valid", 42] }],
  [{ tagsIDs: [""] }],
  [{ todo: [{ id: "todo", title: "Read", isDone: "yes" }] }],
  [{ id: "another-card" }],
])("rejects invalid card changes (%j)", patch => {
  expect(() => validateCardChanges(patch)).toThrow(CardFieldError);
});

test.each(["none", "low", "medium", "high"])("接受卡片優先級 %s", priority => {
  expect(() => validateCardChanges({ priority })).not.toThrow();
});

test("accepts title and description boundaries, valid dates and optional empty lists", () => {
  expect(() => validateCardChanges({
    title: "標".repeat(50),
    description: "a".repeat(500),
    time: { start: 1, deadline: 2 },
    complete: false,
    owner: [],
    tagsIDs: [],
    todo: [{ id: "todo", title: "Read", isDone: false }],
  })).not.toThrow();
  expect(() => validateCardChanges({ description: "", todo: [] })).not.toThrow();
});
