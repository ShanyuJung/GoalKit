import { doc, runTransaction } from "firebase/firestore";
import { db } from "../../firebase";
import type { ProjectInterface } from "../../types";

export type ProjectTag = NonNullable<ProjectInterface["tags"]>[number];
export type TagAction =
  | { type: "create"; tag: ProjectTag }
  | { type: "edit"; tagID: string; changes: Partial<Pick<ProjectTag, "title" | "colorCode">> }
  | { type: "delete"; tagID: string }
  | { type: "assign"; tagID: string; cardID: string; checked: boolean };

type TagPatch = Partial<Pick<ProjectInterface, "lists" | "tags">>;

export const applyTagAction = (project: ProjectInterface, action: TagAction): TagPatch => {
  const tags = project.tags ?? [];
  if (action.type === "create") {
    return tags.some(tag => tag.id === action.tag.id) ? {} : { tags: [...tags, action.tag] };
  }

  const { tagID } = action;
  const tagExists = tags.some(tag => tag.id === tagID);
  if (action.type === "edit") {
    if (!tagExists) throw new Error("The tag no longer exists.");
    return { tags: tags.map(tag => tag.id === tagID ? { ...tag, ...action.changes } : tag) };
  }

  if (action.type === "delete") {
    const patch: TagPatch = {};
    if (tagExists) patch.tags = tags.filter(tag => tag.id !== tagID);
    if (project.lists.some(list => list.cards.some(card => card.tagsIDs?.includes(tagID)))) {
      patch.lists = project.lists.map(list => ({
        ...list,
        cards: list.cards.map(card => card.tagsIDs?.includes(tagID)
          ? { ...card, tagsIDs: card.tagsIDs.filter(id => id !== tagID) }
          : card),
      }));
    }
    return patch;
  }

  if (action.checked && !tagExists) throw new Error("The tag no longer exists.");
  const list = project.lists.find(item => item.cards.some(card => card.id === action.cardID));
  const card = list?.cards.find(item => item.id === action.cardID);
  if (!card || !list) throw new Error("The card no longer exists.");

  const assigned = card.tagsIDs ?? [];
  if (assigned.includes(tagID) === action.checked) return {};
  const tagsIDs = action.checked ? [...assigned, tagID] : assigned.filter(id => id !== tagID);
  return { lists: project.lists.map(item => item === list
    ? { ...item, cards: item.cards.map(entry => entry === card ? { ...card, tagsIDs } : entry) }
    : item) };
};

export const saveProjectTag = (projectID: string, action: TagAction) => {
  const ref = doc(db, "projects", projectID);
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    const project = snapshot.data() as ProjectInterface | undefined;
    if (!project) throw new Error("The project no longer exists.");
    const patch = applyTagAction(project, action);
    if (Object.keys(patch).length) transaction.update(ref, patch);
  });
};
