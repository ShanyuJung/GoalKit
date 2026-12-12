import { doc, runTransaction } from "firebase/firestore";
import { db } from "../../firebase";
import type { ListInterface, ProjectInterface } from "../../types";

export const updateProjectLists = (
  projectID: string,
  edit: (lists: ListInterface[]) => ListInterface[]
) => {
  const projectRef = doc(db, "projects", projectID);
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(projectRef);
    const project = snapshot.data() as ProjectInterface | undefined;
    if (!project) throw new Error("The project no longer exists.");
    const lists = edit(project.lists);
    if (lists !== project.lists) transaction.update(projectRef, { lists });
  });
};
