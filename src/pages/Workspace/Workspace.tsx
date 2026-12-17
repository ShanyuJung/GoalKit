import { ActionButton, PrimaryButton, TextField } from "../../components/Controls";
import { WorkspaceBanner, Grid, Tile, TileTitle } from "../../components/layout/CollectionStyles";
import Landscape from "../../components/layout/Landscape";
import { useEffect, useMemo, useState, useRef, FormEvent } from "react";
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
  arrayRemove,
} from "firebase/firestore";
import { getMemberProfile, getMemberProfiles } from "../../utils/memberProfiles";
import { useAuth } from "../../contexts/AuthContext";
import Message from "./components/Message";
import NewProject from "./components/NewProject";
import { PrivateRoute } from "../../components/route/PrivateRoute";
import SidebarButton from "../../components/layout/sidebar/SidebarButton";
import WorkspaceSidebar from "./components/WorkspaceSidebar";
import styled from "styled-components";
import produce from "immer";
import { v4 as uuidv4 } from "uuid";
import { showAlert } from "../../utils/showAlert";
import sendIcon from "../../assets/send-svgrepo-com.svg?react";
import closeIcon from "../../assets/close-svgrepo-com.svg?react";
import deleteIcon from "../../assets/remove-user-svgrepo-com.svg?react";
import { MemberInterface, WorkspaceInterface } from "../../types";

const Wrapper = styled.div`
  display: flex;
  min-width: 0;
`;

const ProjectsWrapper = styled.div<{ isShowSidebar: boolean }>`
  min-width: 0;
  height: calc(100vh - 70px);
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  padding-left: ${(props) => (props.isShowSidebar ? "260px" : "var(--sidebar-collapsed)")};
  transition: padding 0.3s;
  overflow: auto;

  @media (max-width: 808px) {
    padding-left: 0px;
  }
`;

const ErrorText = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  font-size: 24px;
  padding-top: 20px;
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

const MemberContainer = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  padding: 0 clamp(20px, 4vw, 60px) 32px;
  width: min(100%, 960px);
`;

const MemberForm = styled.form`
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  @media (max-width: 600px) { flex-direction: column; }
`;

const MemberInput = styled(TextField)`
  flex: 1;
  min-height: 40px;
`;

const MemberWrapper = styled.div`
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) 76px 20px;
  gap: 12px;
  padding: 16px 0;
  border-bottom: 1px solid var(--line);
  @media (max-width: 960px) {
    grid-template-columns: minmax(0, 1fr) auto 20px;
    gap: 8px;
  }
`;

const MemberName = styled.div`
  font-size: 15px;
  line-height: 22px;
  font-weight: 600;
  overflow-wrap: anywhere;
`;

const MemberID = styled.div`
  font: var(--text-small)/1.5 var(--mono);
  color: var(--muted);
  overflow-wrap: anywhere;
  @media (max-width: 960px) { grid-area: 2 / 1 / 3 / -1; }
`;

const MemberType = styled.div`
  font-size: var(--text-small);
  font-weight: 600;
  color: var(--accent);
  background: var(--tint);
  border-radius: 8px;
  text-align: center;
  padding: 4px 8px;
`;

const DeleteIcon = styled(deleteIcon)`
  width: 16px;
  height: 16px;
  cursor: pointer;

  ellipse {
    fill: var(--muted);
  }

  path {
    fill: var(--muted);
  }

  &:hover {
    ellipse {
      fill: var(--ink);
    }
    path {
      fill: var(--ink);
    }
  }
`;

const PlaceholderBlock = styled.div`
  width: 16px;
  height: 16px;
`;

interface Response {
  id: string;
  title: string;
  projects: { id: string; title: string }[];
  owner: string;
  members: string[];
}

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
    showAlert("Error", "Workspace is not exist!", "warning");
    return null;
  } catch (error) {
    showAlert("Could not load the workspace", firestoreErrorMessage(error), "warning");
    return null;
  }
};

const Workspace = () => {
  const [contentType, setContentType] = useState<string>("project");
  const [isShowSidebar, setIsShowSidebar] = useState<boolean>(true);
  const memberRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLInputElement>(null);
  const chatRoomRef = useRef<null | HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const navigate = useNavigate();
  const { workspaceID } = useParams();
  const { currentUser } = useAuth();
  const response = useLoaderData() as Response | null;
  const userID = currentUser?.uid;
  const isExist = Boolean(response);
  const isPermission = Boolean(userID && response?.members.includes(userID));
  const memberScope = useMemo(() => ({ response, userID, workspaceID }), [response, userID, workspaceID]);
  const memberScopeRef = useRef<typeof memberScope>();
  const [memberState, setMemberState] = useState<{ scope: typeof memberScope; profiles: MemberInterface[] }>();
  const { projects = [], title = "", owner: ownerID } = response ?? {};
  const membersInfo = isPermission && memberState?.scope === memberScope ? memberState.profiles : [];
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

  const updateMemberHandler = async (userID: string) => {
    if (!workspaceID) return;
    const workspaceRef = doc(db, "workspaces", workspaceID);
    await updateDoc(workspaceRef, { members: arrayUnion(userID) });
  };

  const getMemberInfo = async (members: string[]) => {
    if (memberScopeRef.current !== memberScope) return;
    const profiles = await getMemberProfiles(members);
    if (memberScopeRef.current === memberScope) setMemberState({ scope: memberScope, profiles });
  };

  const addMemberHandler = async (event: FormEvent) => {
    event.preventDefault();
    if (!workspaceID || !memberRef.current?.value.trim() || isLoading) return;
    if (currentUser?.uid !== ownerID) return;

    try {
      setIsLoading(true);
      const memberID = memberRef.current.value.trim();
      const searchedUser = await getMemberProfile(memberID);
      if (!searchedUser) {
        showAlert("Member not found", "Ask this member to sign in once and share their Member ID from Profile.", "warning");
        setIsLoading(false);
        return;
      }
      await updateMemberHandler(searchedUser.uid);
      const workspaceRef = doc(db, "workspaces", workspaceID);
      const docSnap = await getDoc(workspaceRef);
      if (docSnap.exists()) {
        const response = docSnap.data() as WorkspaceInterface;
        await getMemberInfo(response.members);
      }
      memberRef.current.value = "";
      showAlert("Succeed!", "Add User to workspace.", "success");
    } catch {
      showAlert(
        "Failed to add member",
        "Please check your internet connection and try again later",
        "warning"
      );
    }

    setIsLoading(false);
  };

  const removeMemberHandler = async (userID: string) => {
    if (!workspaceID || isLoading || !userID) return;

    try {
      setIsLoading(true);
      const workspaceRef = doc(db, "workspaces", workspaceID);
      await updateDoc(workspaceRef, { members: arrayRemove(userID) });
      const docSnap = await getDoc(workspaceRef);
      if (docSnap.exists()) {
        const response = docSnap.data() as WorkspaceInterface;
        await getMemberInfo(response.members);
      }
      showAlert("Succeed!", "Remove User to workspace.", "success");
    } catch {
      showAlert(
        "Failed to remove member",
        "Please check your internet connection and try again later",
        "warning"
      );
    }
    setIsLoading(false);
  };

  const checkRemoveMemberHandler = (
    userDisplayName: string,
    userID: string
  ) => {
    showAlert({
      titleText: `Confirm to remove ${userDisplayName} from workspace`,
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#658da6b4",
      confirmButtonText: "Yes, delete it!",
      confirmButtonColor: "#e74d3ce3",
    }).then((result) => {
      if (result.isConfirmed) {
        removeMemberHandler(userID);
      }
    });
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
    if (!memberScope.response || !isPermission) return;
    let active = true;
    memberScopeRef.current = memberScope;
    getMemberProfiles(memberScope.response.members).then(profiles => {
      if (active) {
        setMemberState(current => current?.scope === memberScope ? current : { scope: memberScope, profiles });
      }
    }).catch(error => {
      if (active) {
        showAlert("Could not load workspace members", firestoreErrorMessage(error), "warning");
      }
    });
    return () => {
      active = false;
      memberScopeRef.current = undefined;
    };
  }, [memberScope, isPermission]);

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
        {isExist && isPermission && (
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
        {isExist === false && <ErrorText>workspace is not exist.</ErrorText>}
        {isExist && !isPermission && (
          <ErrorText>
            You do not have permission to enter this workspace.
          </ErrorText>
        )}
      </>
    );
  };

  const renderMemberList = () => {
    const displayMember = produce(membersInfo, (draftState) => {
      const index = draftState.findIndex((member) => member.uid === ownerID);
      if (index < 0) return;
      const [owner] = draftState.splice(index, 1);
      draftState.splice(0, 0, owner);
    });

    return (
      <>
        {isExist && isPermission && (
          <>
            <MemberContainer>
              {currentUser?.uid === ownerID && <MemberForm onSubmit={addMemberHandler}>
                <MemberInput
                  placeholder="Enter Member ID to add member"
                  type="text"
                  required
                  ref={memberRef}
                />
                <PrimaryButton>Add member</PrimaryButton>
              </MemberForm>}
              {displayMember.map((member, index) => {
                return (
                  <MemberWrapper key={`member-${index + 1}`}>
                    <MemberName>{member?.displayName}</MemberName>
                    <MemberID>{member?.uid}</MemberID>
                    <MemberType>
                      {member?.uid === ownerID ? "Owner" : "Member"}
                    </MemberType>
                    {currentUser?.uid === ownerID && member?.uid !== ownerID ? (
                      <DeleteIcon
                        onClick={() => {
                          checkRemoveMemberHandler(
                            member?.displayName,
                            member?.uid
                          );
                        }}
                      />
                    ) : (
                      <PlaceholderBlock />
                    )}
                  </MemberWrapper>
                );
              })}
            </MemberContainer>
          </>
        )}
        {isExist === false && <ErrorText>workspace is not exist.</ErrorText>}
        {isExist && !isPermission && (
          <ErrorText>
            You do not have permission to enter this workspace.
          </ErrorText>
        )}
      </>
    );
  };

  const renderChatRoom = () => {
    if (!isExist || membersInfo.length === 0 || !isPermission) return null;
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
          {contentType === "project" && renderProjectList()}
          {contentType === "member" && renderMemberList()}
        </ProjectsWrapper>
        {isShowChatRoom && renderChatRoom()}
      </Wrapper>
    </PrivateRoute>
  );
};

export default Workspace;
