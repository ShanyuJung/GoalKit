import { doc, runTransaction } from "firebase/firestore";
import { db } from "../../firebase";
import type { ListInterface } from "../../types";
import { readBoard, writeBoard } from "./projectCards";

export const updateProjectLists = (
  projectID: string,
  edit: (lists: ListInterface[]) => ListInterface[]
) => {
  const projectRef = doc(db, "projects", projectID);
  return runTransaction(db, async transaction => {
    const current = await readBoard(transaction, projectRef);
    writeBoard(transaction, projectRef, current, edit(current.project.lists));
  });
};
