import WorkspaceOverview from "./components/WorkspaceOverview";
import MyTasks from "./components/MyTasks";
import { useEffect, useState } from "react";
import { firestoreErrorMessage } from "../../utils/firestoreErrorMessage";
import { db } from "../../firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  or,
  setDoc,
  doc,
} from "firebase/firestore";
import { useAuth } from "../../contexts/AuthContext";
import DashboardSidebar from "./components/DashboardSidebar";
import { PrivateRoute } from "../../components/route/PrivateRoute";
import Profile from "./components/Profile";
import SidebarButton from "../../components/layout/sidebar/SidebarButton";
import styled from "styled-components";
import { showAlert } from "../../utils/showAlert";
import ReactLoading from "react-loading";
import { MemberInterface, WorkspaceInterface } from "../../types";
import { clearVisits, recentLinks, type RecentLink } from "../../utils/recentVisits";

const Wrapper = styled.div`
  display: flex;
`;

const WorkspaceWrapper = styled.div<{ isShowSidebar: boolean }>`
  min-width: 0;
  flex-grow: 1;
  height: calc(100dvh - 70px);
  padding-left: ${(props) => (props.isShowSidebar ? "260px" : "var(--sidebar-collapsed)")};
  @media (min-width: 809px) and (prefers-reduced-motion: no-preference) { transition: padding 0.3s; }
  overflow-y: auto;

  @media (max-width: 808px) {
    padding-left: 0px;
  }
`;

const Loading = styled(ReactLoading)`
  margin: 60px auto;
`;

const Notice = styled.div`
  padding: 32px;
  text-align: center;
  button { padding: 10px 18px; border-radius: var(--control-radius); border: 1px solid var(--line);
    color: var(--on-accent); background: var(--accent); cursor: pointer; }
`;

const DashboardContent = ({ currentUser }: { currentUser: MemberInterface }) => {
  const [workspaces, setWorkspaces] = useState<WorkspaceInterface[]>();
  const [recent, setRecent] = useState<RecentLink[]>([]);
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [contentType, setContentType] = useState<string>("workspace");
  const [creating, setCreating] = useState(false);
  const [isShowSidebar, setIsShowSidebar] = useState<boolean>(true);
  const userID = currentUser.uid;

  const clearRecent = () => {
    if (clearVisits(userID)) setRecent([]);
    else showAlert("Could not clear recently viewed", "Check your browser storage settings and try again.", "warning");
  };

  const newWorkspaceHandler = async (newWorkspaceTitle: string) => {
    if (creating) return;
    try {
      setCreating(true);
      const setRef = doc(collection(db, "workspaces"));
      const newWorkspace = {
        id: setRef.id,
        title: newWorkspaceTitle,
        projects: [],
        owner: userID,
        members: [userID],
      };
      await setDoc(setRef, newWorkspace);
      const roomRef = doc(db, "chatRooms", setRef.id);
      await setDoc(roomRef, { message: "create room succeed." });
    } catch (e) {
      showAlert("Could not finish creating the workspace", firestoreErrorMessage(e), "warning");
    }
    setCreating(false);
  };

  useEffect(() => {
    let active = true;
    const accessible = query(collection(db, "workspaces"), or(
      where("owner", "==", userID), where("members", "array-contains", userID)
    ));
    const stop = onSnapshot(accessible, { includeMetadataChanges: true }, snapshot => {
      if (!active) return;
      // Cached membership may predate a removal. Wait for the server before rendering links.
      if (snapshot.metadata.fromCache) {
        setWorkspaces(undefined);
        return;
      }
      const rooms = snapshot.docs.map(item => ({
        ...item.data(), id: item.id,
      } as WorkspaceInterface));
      setWorkspaces(rooms);
      setRecent(recentLinks(userID, rooms));
    }, cause => {
      if (!active) return;
      setWorkspaces(undefined);
      setError(firestoreErrorMessage(cause, "Could not load workspaces."));
    });
    return () => { active = false; stop(); };
  }, [userID, attempt]);

  return (
    <Wrapper>
        <DashboardSidebar
          isShow={isShowSidebar}
          contentType={contentType}
          setContentType={setContentType}
          onClose={() => {
            setIsShowSidebar((prevIsShowSidebar) => !prevIsShowSidebar);
          }}
        />
        <SidebarButton
          isShowSidebar={isShowSidebar}
          setIsShowSidebar={setIsShowSidebar}
        />
        <WorkspaceWrapper isShowSidebar={isShowSidebar}>
          {contentType === "profile" ? (
            <Profile />
          ) : error ? (
            <Notice>
              <p role="alert">{error}</p>
              <button onClick={() => { setError(undefined); setAttempt(n => n + 1); }}>Retry</button>
            </Notice>
          ) : contentType === "tasks" ? (
            <MyTasks rooms={workspaces} uid={userID} />
          ) : creating ? (
            <Loading type="spinningBubbles" color="var(--accent)" />
          ) : (
            <WorkspaceOverview name={currentUser.displayName}
              pending={!workspaces && <Notice role="status">Waiting for a connection to verify workspace access…</Notice>}
              owned={workspaces?.filter(room => room.owner === userID) ?? []}
              guest={workspaces?.filter(room => room.owner !== userID) ?? []} onCreate={newWorkspaceHandler}
              recent={recent} onClearRecent={clearRecent} />
          )}
        </WorkspaceWrapper>
    </Wrapper>
  );
};

const Dashboard = () => {
  const { currentUser } = useAuth();
  return <PrivateRoute>
    <>{currentUser && <DashboardContent key={currentUser.uid} currentUser={currentUser} />}</>
  </PrivateRoute>;
};

export default Dashboard;
