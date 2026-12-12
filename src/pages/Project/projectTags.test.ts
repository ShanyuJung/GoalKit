import type { Mock } from "vitest";
import type { ProjectInterface } from "../../types";
import { runTransaction } from "firebase/firestore";
import { applyTagAction, saveProjectTag } from "./projectTags";

vi.mock("../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({ doc: vi.fn(), runTransaction: vi.fn() }));

const project: ProjectInterface = {
  id: "p", title: "Project", workspaceID: "w",
  tags: [
    { id: "red", title: "Red", colorCode: "#ff0000" },
    { id: "blue", title: "Blue", colorCode: "#0000ff" },
  ],
  lists: [{ id: "l", title: "List", cards: [
    { id: "a", title: "Edited by another member", tagsIDs: ["red", "blue"] },
    { id: "b", title: "Another card", tagsIDs: ["blue"] },
  ] }],
};

test("deleting a tag removes its ID and preserves other card content and tags", () => {
  const patch = applyTagAction(project, { type: "delete", tagID: "red" });
  expect(patch).toEqual({
    tags: [project.tags?.[1]],
    lists: [{ ...project.lists[0], cards: [
      { ...project.lists[0].cards[0], tagsIDs: ["blue"] },
      project.lists[0].cards[1],
    ] }],
  });
  expect(project.lists[0].cards[0].tagsIDs).toEqual(["red", "blue"]);
});

test("editing only a tag title preserves a concurrent color change and new tags", () => {
  const latest = { ...project, tags: [
    { id: "red", title: "Red", colorCode: "#550000" },
    ...(project.tags?.slice(1) ?? []),
    { id: "green", title: "Green", colorCode: "#00ff00" },
  ] };
  const patch = applyTagAction(latest, { type: "edit", tagID: "red", changes: { title: "Urgent" } });
  expect(patch.tags).toEqual([{ ...latest.tags[0], title: "Urgent" }, ...latest.tags.slice(1)]);
  expect(patch.lists).toBeUndefined();
});

test("unchecking a tag keeps another member's newly assigned tag", () => {
  const patch = applyTagAction(project, { type: "assign", cardID: "a", tagID: "red", checked: false });
  expect(patch.lists?.[0].cards[0].tagsIDs).toEqual(["blue"]);
});

test("assigning a deleted tag cannot recreate its reference", () => {
  const removed = { ...project, ...applyTagAction(project, { type: "delete", tagID: "red" }) };
  expect(() => applyTagAction(removed, { type: "assign", cardID: "a", tagID: "red", checked: true }))
    .toThrow("The tag no longer exists");
});

test("creating a tag works for old boards without a tags field", () => {
  const tag = { id: "green", title: "Green", colorCode: "#00ff00" };
  expect(applyTagAction({ ...project, tags: undefined }, { type: "create", tag })).toEqual({ tags: [tag] });
});

test("a tag and its card references are committed in the same transaction", async () => {
  const update = vi.fn();
  (runTransaction as Mock).mockImplementation((_db, callback) =>
    callback({ get: async () => ({ data: () => project }), update })
  );
  await saveProjectTag(project.id, { type: "delete", tagID: "red" });
  expect(update).toHaveBeenCalledTimes(1);
  expect(update).toHaveBeenCalledWith(undefined, {
    tags: [project.tags?.[1]],
    lists: [{ ...project.lists[0], cards: [
      { ...project.lists[0].cards[0], tagsIDs: ["blue"] },
      project.lists[0].cards[1],
    ] }],
  });
});
