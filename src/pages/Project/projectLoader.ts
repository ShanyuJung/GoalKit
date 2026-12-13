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
      showAlert("Error", "Workspace is not exist!", "warning");
      return null;
    }
    const response = workspace.data() as WorkspaceInterface;
    if (!response.projects.some(project => project.id === params.projectID)) {
      showAlert("Error", "Project is not exist!", "warning");
      return null;
    }
    return response;
  } catch (error) {
    showAlert("Could not open the project", firestoreErrorMessage(error), "warning");
    return null;
  }
};
