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
  background-color: aliceblue;
  flex-grow: 1;
  height: calc(100vh - 70px);
  padding-left: ${(props) => (props.isShowSidebar ? "260px" : "30px")};
  transition: padding 0.3s;
  overflow-y: auto;

  @media (max-width: 808px) {
    padding-left: 0px;
  }
`;

const WorkspaceCard = styled.div`
  position: relative;
  z-index: 1;
  width: 215px;
  max-width: 215px;
  height: 100px;
  display: flex;
  align-items: flex-end;
  justify-content: flex-start;
  padding: 10px 15px;
  border-radius: 5px;
  cursor: pointer;
  background-color: #658da6;

  flex-shrink: 0;

  &::before {
    position: absolute;
    content: "";
    width: 60px;
    height: 10px;
    border-radius: 5px;
    background-color: #fafafa;
    top: 20px;
    left: 20px;
    opacity: 0.5;
    transition: width 0.3s;
  }

  &:hover {
    filter: brightness(110%);

    &::before {
      width: 60%;
      opacity: 1;
    }
  }

  @media (max-width: 808px) {
    flex-grow: 1;
  }
`;

const Text = styled.div`
  width: 100%;
  text-align: right;
  color: #fafafa;
  font-weight: 600;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 18px;
`;

const WorkspaceBanner = styled.div`
  width: 96%;
  min-height: 120px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  font-weight: 700;
  color: #1d3240;
  border-bottom: 1px solid #658da6;
  margin: 0px 2%;
  padding: 0px 20px;
  word-wrap: break-word;
  hyphens: auto;

  @media (max-width: 808px) {
    min-height: 80px;
    font-size: 28px;
  }
`;

const WorkspaceSubBanner = styled.div`
  width: 100%;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  font-weight: 600;
  color: #1d3240;

  @media (max-width: 808px) {
    font-size: 24px;
  }
`;

const WorkspaceListWrapper = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  gap: 20px;
  width: 100%;
  max-width: 1020px;
  margin: 0px auto;
  padding: 35px 50px;

  @media (max-width: 1279px) {
    max-width: 785px;
  }

  @media (max-width: 1044px) {
    max-width: 550px;
  }

  @media (max-width: 808px) {
    padding: 0px 50px;
  }

  @media (max-width: 549px) {
    justify-content: center;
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
        <WorkspaceSubBanner>My workspace</WorkspaceSubBanner>
        <WorkspaceListWrapper>
          {isLoading ? (
            <Loading type="spinningBubbles" color="#313538" />
          ) : (
            <>
              <NewWorkspace onSubmit={newWorkspaceHandler} />
              {workspaces.length > 0 &&
                workspaces.map((workspace) => {
                  return (
                    <WorkspaceCard
                      key={workspace.id}
                      onClick={() => {
                        navigate(`/workspace/${workspace.id}`);
                      }}
                    >
                      <Text>{workspace.title}</Text>
                    </WorkspaceCard>
                  );
                })}
            </>
          )}
        </WorkspaceListWrapper>
        <WorkspaceSubBanner>Guest workspace</WorkspaceSubBanner>
        <WorkspaceListWrapper>
          {isLoading ? (
            <Loading type="spinningBubbles" color="#313538" />
          ) : (
            guestWorkspaces.length > 0 &&
            guestWorkspaces.map((workspace) => {
              return (
                <WorkspaceCard
                  key={workspace.id}
                  onClick={() => {
                    navigate(`/workspace/${workspace.id}`);
                  }}
                >
                  <Text>{workspace.title}</Text>
                </WorkspaceCard>
              );
            })
          )}
        </WorkspaceListWrapper>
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
            <WorkspaceBanner>{`Welcome back, ${currentUser.displayName}!`}</WorkspaceBanner>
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
