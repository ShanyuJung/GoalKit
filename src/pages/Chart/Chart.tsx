import { useEffect, useState } from "react";
import { useLoaderData, useParams } from "react-router";
import { db } from "../../firebase";
import {
  doc,
} from "firebase/firestore";
import { getMemberProfiles } from "../../utils/memberProfiles";
import { observeBoard } from "../Project/projectCards";
import { useAuth } from "../../contexts/AuthContext";
import GanttChart from "./components/GanttChart";
import ChartSidebar from "./components/ChartSidebar";
import ProgressChart from "./components/ProgressChart/ProgressChart";
import { PrivateRoute } from "../../components/route/PrivateRoute";
import SidebarButton from "../../components/layout/sidebar/SidebarButton";
import styled from "styled-components";
import "gantt-task-react/dist/index.css";
import {
  MemberInterface,
  WorkspaceInterface,
  ProjectInterface,
} from "../../types";

const Container = styled.div`
  display: flex;
`;

const ChartArea = styled.div<{ isShowSidebar: boolean }>`
  overflow: auto;
  width: 100%;
  display: flex;
  flex-direction: column;
  padding-left: ${(props) => (props.isShowSidebar ? "260px" : "30px")};
  transition: padding 0.3s;

  @media (max-width: 808px) {
    padding-left: 0px;
  }
`;

const SubNavbar = styled.div<{ isShowSidebar: boolean }>`
  width: ${(props) =>
    props.isShowSidebar ? "calc(100vw - 260px)" : "calc(100% - 30px)"};
  height: 40px;
  padding: 0px 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: fixed;
  background-color: #fff;
  z-index: 9;
  transition: width 0.3s;

  @media (max-width: 808px) {
    width: 100%;
  }
`;

const ProjectTitle = styled.div`
  font-size: 20px;
  font-weight: 600;
  min-width: 360px;
`;

const ErrorText = styled.div`
  margin-top: 40px;
  font-size: 20px;
  font-weight: 600;
  width: 100%;
  text-align: center;
`;

const Chart = () => {
  const [isExist, setIsExist] = useState<boolean | undefined>(undefined);
  const [isPermission, setIsPermission] = useState<boolean>(false);
  const [project, setProject] =
    useState<ProjectInterface | undefined>(undefined);
  const [memberError, setMemberError] = useState(false);
  const [members, setMembers] = useState<MemberInterface[]>([]);
  const [isShowSidebar, setIsShowSidebar] = useState<boolean>(true);
  const { workspaceID, projectID, chartType } = useParams();
  const response = useLoaderData() as WorkspaceInterface | null;
  const { currentUser } = useAuth();
  const userID = currentUser?.uid;
  const canAccess = Boolean(userID && response?.members.includes(userID));

  useEffect(() => {
    setProject(undefined);
    setIsExist(response ? undefined : false);
    setIsPermission(false);
    if (!projectID || !workspaceID || !userID || !canAccess) return;

    let active = true;
    const projectRef = doc(db, "projects", projectID);
    const unsubscribe = observeBoard(projectRef, newProject => {
      if (!active) return;
      setIsExist(Boolean(newProject));
      setIsPermission(Boolean(newProject));
      setProject(newProject);
    }, () => {
      if (!active) return;
      setIsExist(true);
      setIsPermission(false);
      setProject(undefined);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [canAccess, projectID, response, userID, workspaceID]);

  useEffect(() => {
    let active = true;
    setMembers([]);
    setMemberError(false);
    if (!response || !canAccess) return;
    getMemberProfiles(response.members).then(profiles => {
      if (active) setMembers(profiles);
    }).catch(() => { if (active) setMemberError(true); });
    return () => { active = false; };
  }, [response, canAccess, userID]);

  const renderDisplayChart = () => {
    if (!project) return;
    if (chartType === "gantt") {
      return <GanttChart lists={project.lists} />;
    }
    if (chartType === "progress") {
      return (
        <ProgressChart
          lists={project.lists}
          tags={project.tags || []}
          members={members}
        />
      );
    }
  };

  return (
    <PrivateRoute>
      <Container>
        <ChartSidebar
          isShow={isShowSidebar}
          onClose={() => {
            setIsShowSidebar((prevIsShowSidebar) => !prevIsShowSidebar);
          }}
        />
        <SidebarButton
          isShowSidebar={isShowSidebar}
          setIsShowSidebar={setIsShowSidebar}
        />
        <ChartArea isShowSidebar={isShowSidebar}>
          <SubNavbar isShowSidebar={isShowSidebar}>
            <ProjectTitle>
              {canAccess && project?.title}
            </ProjectTitle>
          </SubNavbar>
          {memberError && <ErrorText role="alert">Member names could not be loaded. Please reload to retry.</ErrorText>}
          {canAccess && isExist && isPermission && renderDisplayChart()}
          {isExist === false && <ErrorText>Project is not exist.</ErrorText>}
          {response && (!canAccess || (isExist && !isPermission)) && (
            <ErrorText>
              You do not have permission to enter this workspace.
            </ErrorText>
          )}
        </ChartArea>
      </Container>
    </PrivateRoute>
  );
};

export default Chart;
