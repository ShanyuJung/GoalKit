import { doc, getDoc } from "firebase/firestore";
import type { LoaderFunctionArgs } from "react-router";
import { db } from "../../firebase";
import type { WorkspaceInterface } from "../../types";
import { authReady } from "../../utils/authReady";
import { firestoreErrorMessage } from "../../utils/firestoreErrorMessage";
import { showAlert } from "../../utils/showAlert";

export const checkPermissionHandler = async ({ params }: LoaderFunctionArgs) => {
  if (!params.workspaceID || !params.projectID) return null;
  try {
    await authReady();
    const workspace = await getDoc(doc(db, "workspaces", params.workspaceID));
    if (!workspace.exists()) {
      showAlert("Workspace not found", "Check the workspace link and try again.", "warning");
      return null;
    }
    const response = workspace.data() as WorkspaceInterface;
    if (!response.projects.some(project => project.id === params.projectID)) {
      showAlert("Board not found", "Check the board link or open the workspace to find another board.", "warning");
      return null;
    }
    return response;
  } catch (error) {
    showAlert("Could not open the board", firestoreErrorMessage(error), "warning");
    return null;
  }
};
