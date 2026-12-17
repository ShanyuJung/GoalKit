import { WorkspaceBanner, Grid, Tile, TileTitle, SectionTitle } from "../../components/layout/CollectionStyles";
import Landscape from "../../components/layout/Landscape";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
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
import NewWorkspace from "./components/NewWorkspace";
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
  height: calc(100vh - 70px);
  padding-left: ${(props) => (props.isShowSidebar ? "260px" : "var(--sidebar-collapsed)")};
  transition: padding 0.3s;
  overflow-y: auto;

  @media (max-width: 808px) {
    padding-left: 0px;
  }
`;

const Loading = styled(ReactLoading)`
  margin: auto;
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
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isShowSidebar, setIsShowSidebar] = useState<boolean>(true);
  const navigate = useNavigate();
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
      console.log(e);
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

  const renderWorkspaceList = () => {
    return (
      <>
        <SectionTitle>My workspace</SectionTitle>
        <Grid>
          {isLoading ? (
            <Loading type="spinningBubbles" color="#313538" />
          ) : (
            <>
              <NewWorkspace onSubmit={newWorkspaceHandler} />
              {workspaces.length > 0 &&
                workspaces.map((workspace) => {
                  return (
                    <Tile
                      key={workspace.id}
                      onClick={() => {
                        navigate(`/workspace/${workspace.id}`);
                      }}
                    >
                      <TileTitle>{workspace.title}</TileTitle>
                    </Tile>
                  );
                })}
            </>
          )}
        </Grid>
        <SectionTitle>Guest workspace</SectionTitle>
        <Grid>
          {isLoading ? (
            <Loading type="spinningBubbles" color="#313538" />
          ) : (
            guestWorkspaces.length === 0 ? (
              <span>No guest workspaces yet.</span>
            ) :
            guestWorkspaces.map((workspace) => {
              return (
                <Tile
                  key={workspace.id}
                  onClick={() => {
                    navigate(`/workspace/${workspace.id}`);
                  }}
                >
                  <TileTitle>{workspace.title}</TileTitle>
                </Tile>
              );
            })
          )}
        </Grid>
      </>
    );
  };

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
          {currentUser && (
            <WorkspaceBanner>{`Welcome back, ${currentUser.displayName}!`}<Landscape /></WorkspaceBanner>
          )}
          {contentType === "workspace" && renderWorkspaceList()}
          {contentType === "profile" && <Profile />}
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
