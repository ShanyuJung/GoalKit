import { ActionButton } from "../../components/Controls";
import { WorkspaceBanner, Grid, Tile, TileTitle } from "../../components/layout/CollectionStyles";
import Landscape from "../../components/layout/Landscape";
import { useEffect, useState, useRef, FormEvent } from "react";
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
  serverTimestamp,
} from "firebase/firestore";
import Members from "./components/Members";
import { MemberPanel } from "../../components/MemberStyles";
import { useWorkspaceMembers } from "./useWorkspaceMembers";
import { useAuth } from "../../contexts/AuthContext";
import Message from "./components/Message";
import NewProject from "./components/NewProject";
import { PrivateRoute } from "../../components/route/PrivateRoute";
import SidebarButton from "../../components/layout/sidebar/SidebarButton";
import WorkspaceSidebar from "./components/WorkspaceSidebar";
import styled from "styled-components";
import { v4 as uuidv4 } from "uuid";
import { showAlert } from "../../utils/showAlert";
import sendIcon from "../../assets/send-svgrepo-com.svg?react";
import closeIcon from "../../assets/close-svgrepo-com.svg?react";
import { WorkspaceInterface } from "../../types";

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
  > h1 { flex: none; }

  @media (max-width: 808px) {
    padding-left: 0px;
  }
`;

const ErrorText = styled(MemberPanel)`
  width: min(520px, calc(100% - 32px));
  margin: 48px auto;
  p { margin: 12px 0 20px; }
`;

const ChatRoomWrapper = styled.div`
  position: absolute;
  z-index: 20;
  right: 12px;
  bottom: 0;
  width: min(340px, calc(100vw - 24px));
  height: min(480px, calc(100dvh - 80px));
  border-top-left-radius: 10px;
  border-top-right-radius: 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--panel);
  box-shadow: 6px -6px 20px rgba(0, 0, 0, 0.35);
`;

const ChatRoomHeader = styled.div`
  min-height: 48px;
  background: var(--accent);
  font-size: var(--text-title);
  font-weight: 600;
  line-height: 48px;
  padding: 0 48px 0 16px;
  color: var(--on-accent);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

const MessageArea = styled.div`
  overflow-y: auto;
  flex: 1;
  padding: 12px 16px;
  > button { display: block; margin: 0 auto 16px; font-size: var(--text-small); }
`;

const MessageInputForm = styled.form`
  padding: 12px;
  border-top: 1px solid var(--line);
`;

const MessageInputWrapper = styled.div`
  display: flex;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 10px;
  &:focus-within { outline: 2px solid var(--accent); }
`;

const MessageInput = styled.input`
  padding: 0 12px;
  min-width: 0;
  flex: 1;
  font-size: var(--text-body);
  border: none;
  background: transparent;
  &:focus-visible { outline: none; }
`;

const MessageButton = styled.button`
  width: 40px;
  height: 40px;
  border: none;
  background-color: transparent;
  cursor: pointer;
`;

const SendIcon = styled(sendIcon)`
  fill: var(--accent);
  width: 25px;
  height: 25px;
`;

const CloseButton = styled(closeIcon)`
  width: 26px;
  height: 26px;
  position: absolute;
  top: 11px;
  right: 12px;
  cursor: pointer;

  path {
    fill: var(--on-accent);
  }

  &:hover {
    filter: brightness(120%);
  }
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
  const messageRef = useRef<HTMLInputElement>(null);
  const chatRoomRef = useRef<null | HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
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
  const membersInfo = members ?? [];
  const { messages, hasOlder, loadingOlder, loadOlder, chatError, isOpen: isShowChatRoom, toggleChat, closeChat } =
    useWorkspaceChat(workspaceID, isPermission);
  const newestMessageID = messages.at(-1)?.id;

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

  const sendMessageHandler = async (event: FormEvent) => {
    event.preventDefault();
    if (
      !currentUser ||
      !messageRef.current?.value.trim() ||
      !workspaceID ||
      isSending
    ) {
      return;
    }
    try {
      setIsSending(true);
      const newMessage = messageRef.current?.value.trim();
      const newId = uuidv4();
      const newMessageRef = doc(
        db,
        "chatRooms",
        workspaceID,
        "messages",
        newId
      );
      await setDoc(newMessageRef, {
        message: newMessage,
        userID: currentUser.uid,
        time: serverTimestamp(),
        id: newId,
      });
      if (messageRef.current?.value.trim() === newMessage) messageRef.current.value = "";
    } catch (error) {
      showAlert("Failed to send message", firestoreErrorMessage(error), "warning");
    }
    setIsSending(false);
  };

  useEffect(() => {
    const scrollToBottomHandler = () => {
      if (!chatRoomRef.current) return;
      chatRoomRef.current?.scrollIntoView();
    };

    scrollToBottomHandler();
  }, [isShowChatRoom]);

  useEffect(() => {
    const scrollToBottomHandler = () => {
      if (!chatRoomRef.current) return;
      chatRoomRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    scrollToBottomHandler();
  }, [newestMessageID]);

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

  const renderChatRoom = () => {
    if (membersInfo.length === 0 || !isPermission) return null;
    return (
      <ChatRoomWrapper>
        <ChatRoomHeader>{`Chatroom of ${title}`}</ChatRoomHeader>
        <CloseButton
          onClick={closeChat}
        />
        <MessageArea>
          {chatError && <p role="alert">Chat could not be loaded. Check your access or connection and reload.</p>}
          {hasOlder && <ActionButton disabled={loadingOlder} onClick={loadOlder}>
            {loadingOlder ? "Loading..." : "Load older messages"}
          </ActionButton>}
          {messages.length > 0 &&
            messages.map(({ userID, id, message, time }) => {
              const index = membersInfo.findIndex(
                (member) => member.uid === userID
              );
              return (
                <Message
                  key={id}
                  messageUserID={userID}
                  userFirstChar={
                    membersInfo[index]?.displayName.charAt(0) || ""
                  }
                  messageText={message}
                  messageTime={time}
                  messagePhoto={membersInfo[index]?.photoURL || ""}
                />
              );
            })}
          <div ref={chatRoomRef} />
        </MessageArea>
        <MessageInputForm onSubmit={sendMessageHandler}>
          <MessageInputWrapper>
            <MessageInput
              type="text"
              ref={messageRef}
              placeholder="Type a message..."
              maxLength={5000}
            />
            <MessageButton aria-label="Send message">
              <SendIcon />
            </MessageButton>
          </MessageInputWrapper>
        </MessageInputForm>
      </ChatRoomWrapper>
    );
  };

  return (
    <PrivateRoute>
      <Wrapper>
        <WorkspaceSidebar
          isShow={isShowSidebar}
          contentType={contentType}
          setContentType={setContentType}
          chatOpen={isShowChatRoom}
          onToggleChat={toggleChat}
          onClose={() => {
            setIsShowSidebar((prevIsShowSidebar) => !prevIsShowSidebar);
          }}
        />
        <SidebarButton
          isShowSidebar={isShowSidebar}
          setIsShowSidebar={setIsShowSidebar}
        />
        <ProjectsWrapper isShowSidebar={isShowSidebar}>
          {isPermission && <WorkspaceBanner>{title}<Landscape /></WorkspaceBanner>}
          {!response || !workspaceID || !userID || !isPermission ? (
            <ErrorText role="alert">
              <h2>{response ? "Workspace access denied" : "Workspace unavailable"}</h2>
              <p>{response ? "You do not have permission to enter this workspace." : loadError || "Ask the owner to verify the workspace link."}</p>
              {loadError && <ActionButton onClick={() => navigate(0)}>Retry</ActionButton>}{" "}
              <ActionButton onClick={() => navigate("/dashboard")}>Back to Dashboard</ActionButton>
            </ErrorText>
          ) : contentType === "project" ? renderProjectList() : (
            <Members key={JSON.stringify([workspaceID, userID])} workspaceID={workspaceID} ownerID={response.owner}
              userID={userID} members={members} error={memberError} retry={retry} />
          )}
        </ProjectsWrapper>
        {isShowChatRoom && renderChatRoom()}
      </Wrapper>
    </PrivateRoute>
  );
};

export default Workspace;
