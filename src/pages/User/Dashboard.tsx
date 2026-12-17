import { WorkspaceBanner } from "../../components/layout/CollectionStyles";
import Landscape from "../../components/layout/Landscape";
import WorkspaceOverview from "./components/WorkspaceOverview";
import { useEffect, useState } from "react";
import { firestoreErrorMessage } from "../../utils/firestoreErrorMessage";
import { db } from "../../firebase";
import {
  collection,
  query,
  where,
  getDocs,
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

async function readWorkspaces(userID: string, owned: boolean) {
  const workspaceRef = collection(db, "workspaces");
  const filter = owned ? where("owner", "==", userID) : where("members", "array-contains-any", [userID]);
  const snapshot = await getDocs(query(workspaceRef, filter));
  const workspaces = snapshot.docs.map(item => item.data() as WorkspaceInterface);
  return owned ? workspaces : workspaces.filter(workspace => workspace.owner !== userID);
}

const DashboardContent = ({ currentUser }: { currentUser: MemberInterface }) => {
  const [workspaces, setWorkspaces] = useState<WorkspaceInterface[]>([]);
  const [guestWorkspaces, setGuestWorkspaces] = useState<WorkspaceInterface[]>(
    []
  );
  const [contentType, setContentType] = useState<string>("workspace");
  const [isLoading, setIsLoading] = useState(true);
  const [isShowSidebar, setIsShowSidebar] = useState<boolean>(true);
  const userID = currentUser.uid;

  const newWorkspaceHandler = async (newWorkspaceTitle: string) => {
    if (isLoading) return;
    try {
      setIsLoading(true);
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
      setWorkspaces(await readWorkspaces(userID, true));
    } catch (e) {
      showAlert("Could not finish creating the workspace", firestoreErrorMessage(e), "warning");
    }
    setIsLoading(false);
  };

  useEffect(() => {
    let active = true;
    const getDataHandler = async () => {
      setIsLoading(true);
      try {
        const owned = await readWorkspaces(userID, true);
        if (!active) return;
        setWorkspaces(owned);
        const guest = await readWorkspaces(userID, false);
        if (active) setGuestWorkspaces(guest);
      } catch (error) {
        if (active) showAlert("Could not load workspaces", firestoreErrorMessage(error), "warning");
      } finally {
        if (active) setIsLoading(false);
      }
    };

    getDataHandler();
    return () => { active = false; };
  }, [userID]);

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
            <>
              <WorkspaceBanner>{`Welcome back, ${currentUser.displayName}!`}<Landscape /></WorkspaceBanner>
              <Profile />
            </>
          ) : isLoading ? (
            <Loading type="spinningBubbles" color="var(--accent)" />
          ) : (
            <WorkspaceOverview name={currentUser.displayName} owned={workspaces}
              guest={guestWorkspaces} onCreate={newWorkspaceHandler} />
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
