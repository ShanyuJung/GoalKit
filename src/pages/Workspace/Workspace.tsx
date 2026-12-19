import { ActionButton } from "../../components/Controls";
import { Grid, Tile, TileTitle } from "../../components/layout/CollectionStyles";
import WorkspaceHeader from "./components/WorkspaceHeader";
import { useEffect, useRef, useState } from "react";
import {
  useLoaderData,
  useNavigate,
  useParams,
  LoaderFunctionArgs,
} from "react-router";
import { firestoreErrorMessage } from "../../utils/firestoreErrorMessage";
import { authReady } from "../../utils/authReady";
import { useWorkspaceChat } from "./useChatMessages";
import { db } from "../../firebase";
import {
  getDoc,
  collection,
  setDoc,
  doc,
  updateDoc,
  arrayUnion,
} from "firebase/firestore";
import Members from "./components/Members";
import { MemberPanel } from "../../components/MemberStyles";
import { useWorkspaceMembers } from "./useWorkspaceMembers";
import { useAuth } from "../../contexts/AuthContext";
import ChatRoom from "./components/ChatRoom";
import NewProject from "./components/NewProject";
import { PrivateRoute } from "../../components/route/PrivateRoute";
import SidebarButton from "../../components/layout/sidebar/SidebarButton";
import WorkspaceSidebar from "./components/WorkspaceSidebar";
import styled from "styled-components";
import { showAlert } from "../../utils/showAlert";
import { WorkspaceInterface } from "../../types";
import { rememberVisit } from "../../utils/recentVisits";

const Wrapper = styled.div`
  display: flex;
  min-width: 0;
`;

const ProjectsWrapper = styled.div<{ isShowSidebar: boolean }>`
  min-width: 0;
  height: calc(100dvh - 70px);
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  padding-left: ${(props) => (props.isShowSidebar ? "260px" : "var(--sidebar-collapsed)")};
  overflow: auto;

  @media (max-width: 808px) {
    padding-left: 0px;
  }
`;

const ErrorText = styled(MemberPanel)`
  width: min(520px, calc(100% - 32px));
  margin: 48px auto;
  p { margin: 12px 0 20px; }
`;

export const getProjectsHandler = async ({ params }: LoaderFunctionArgs) => {
  if (!params.workspaceID) return null;
  try {
    await authReady();
    const workspaceRef = doc(db, "workspaces", params.workspaceID);
    const docSnap = await getDoc(workspaceRef);
    if (docSnap.exists()) {
      const response = docSnap.data();
      return response;
    }
    return null;
  } catch (error) {
    return { loadError: firestoreErrorMessage(error, "Could not load this workspace. Check your connection.") };
  }
};

const Workspace = () => {
  const [contentType, setContentType] = useState<string>("project");
  const [isShowSidebar, setIsShowSidebar] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const navigate = useNavigate();
  const { workspaceID } = useParams();
  const { currentUser } = useAuth();
  const result = useLoaderData() as WorkspaceInterface | { loadError: string } | null;
  const response = result && "members" in result ? result : null;
  const loadError = result && "loadError" in result ? result.loadError : undefined;
  const userID = currentUser?.uid;
  const { projects = [], title = "", owner: ownerID } = response ?? {};
  const { members, error: memberError, canAccess: isPermission, retry } =
    useWorkspaceMembers(response, userID, workspaceID);
  const chat = useWorkspaceChat(workspaceID, isPermission, userID);
  const allowed = isPermission && !chat.accessLost;
  useEffect(() => {
    if (allowed && userID && workspaceID && response?.id === workspaceID) rememberVisit(userID, workspaceID);
  }, [allowed, userID, workspaceID, response?.id]);
  const warningRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!allowed) warningRef.current?.focus();
  }, [allowed]);

  const newProjectHandler = async (projectTitle: string) => {
    if (!workspaceID || isLoading) return;
    if (currentUser?.uid !== ownerID) {
      showAlert(
        "Permission Error!",
        "Only workspace owner can create new project.",
        "warning"
      );

      return;
    }

    try {
      setIsLoading(true);
      const setRef = doc(collection(db, "projects"));
      const newProject = {
        id: setRef.id,
        lists: [],
        cardIds: [],
        boardLists: [],
        title: projectTitle,
        workspaceID: workspaceID,
      };
      await setDoc(setRef, newProject);
      const docRef = doc(db, "workspaces", workspaceID);
      const newObj = {
        id: setRef.id,
        title: projectTitle,
      };
      await updateDoc(docRef, { projects: arrayUnion(newObj) });
      showAlert("Succeed!", "Build new project succeed!", "success");
      navigate(`/workspace/${workspaceID}`);
    } catch {
      showAlert(
        "Failed to create project!",
        "Please check your internet connection and try again later",
        "warning"
      );
    }
    setIsLoading(false);
  };

  const renderProjectList = () => {
    return (
      <>
        {isPermission && (
          <Grid>
            <NewProject onSubmit={newProjectHandler} />
            {projects.length > 0 &&
              projects.map((project) => {
                return (
                  <Tile
                    key={project.id}
                    onClick={() => {
                      navigate(
                        `/workspace/${workspaceID}/project/${project.id}`
                      );
                    }}
                  >
                    <TileTitle>{project.title}</TileTitle>
                  </Tile>
                );
              })}
          </Grid>
        )}
      </>
    );
  };

  return (
    <PrivateRoute>
      <Wrapper>
        <WorkspaceSidebar
          isShow={isShowSidebar}
          contentType={contentType}
          setContentType={setContentType}
          chatOpen={allowed && chat.isOpen}
          onToggleChat={chat.toggleChat}
          canAccess={allowed}
          onClose={() => {
            setIsShowSidebar((prevIsShowSidebar) => !prevIsShowSidebar);
          }}
        />
        <SidebarButton
          isShowSidebar={isShowSidebar}
          setIsShowSidebar={setIsShowSidebar}
        />
        <ProjectsWrapper isShowSidebar={isShowSidebar}>
          {allowed && userID && workspaceID && (
            <WorkspaceHeader key={JSON.stringify(["cover", workspaceID, userID])}
              uid={userID} workspaceID={workspaceID} title={title} />
          )}
          {!response || !workspaceID || !userID || !allowed ? (
            <ErrorText role="alert">
              <h2 ref={warningRef} tabIndex={-1}>{response ? "Workspace access denied" : "Workspace unavailable"}</h2>
              <p>{response ? "You do not have permission to enter this workspace." : loadError || "Ask the owner to verify the workspace link."}</p>
              {loadError && <ActionButton onClick={() => navigate(0)}>Retry</ActionButton>}{" "}
              <ActionButton onClick={() => navigate("/dashboard")}>Back to Dashboard</ActionButton>
            </ErrorText>
          ) : contentType === "project" ? renderProjectList() : (
            <Members key={JSON.stringify([workspaceID, userID])} workspaceID={workspaceID} ownerID={response.owner}
              userID={userID} members={members} error={memberError} retry={retry} />
          )}
        </ProjectsWrapper>
        {allowed && chat.isOpen && workspaceID && userID && (
          <ChatRoom key={JSON.stringify([workspaceID, userID])} workspaceID={workspaceID}
            title={title} userID={userID} members={members ?? []} chat={chat} />
        )}
      </Wrapper>
    </PrivateRoute>
  );
};

export default Workspace;
