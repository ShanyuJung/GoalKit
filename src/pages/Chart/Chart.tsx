import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLoaderData, useOutletContext, useParams } from "react-router";
import { SidebarIcon } from "../../components/layout/sidebar/SidebarIcon";
import { db } from "../../firebase";
import {
  doc,
} from "firebase/firestore";
import { getMemberProfiles } from "../../utils/memberProfiles";
import { observeBoard } from "../Project/projectCards";
import { useAuth } from "../../contexts/AuthContext";
import ChartSidebar from "./components/ChartSidebar";
import { PrivateRoute } from "../../components/route/PrivateRoute";
import SidebarButton from "../../components/layout/sidebar/SidebarButton";
import styled from "styled-components";
import {
  MemberInterface,
  WorkspaceInterface,
  ProjectInterface,
} from "../../types";

const ProgressChart = lazy(() => import("./components/ProgressChart/ProgressChart"));
const GanttChart = lazy(() => import("./components/GanttChart"));

const Container = styled.div`
  display: flex;
`;

const ChartArea = styled.div<{ isShowSidebar: boolean }>`
  overflow: auto;
  width: 100%;
  display: flex;
  flex-direction: column;
  padding-left: ${(props) => (props.isShowSidebar ? "260px" : "var(--sidebar-collapsed)")};

  @media (max-width: 808px) {
    padding-left: 0px;
  }
`;

const SubNavbar = styled.div<{ isShowSidebar: boolean }>`
  width: ${(props) =>
    props.isShowSidebar ? "calc(100vw - 260px)" : "calc(100% - var(--sidebar-collapsed))"};
  height: 40px;
  padding: 0 20px;
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: fixed;
  background-color: var(--surface);
  z-index: 9;

`;

const Location = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  a {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: var(--control-radius);
    color: var(--accent);
    background: var(--tint);
    &:hover { background: var(--line); }
  }
  > div { min-width: 0; }
  h1 { margin: 0; font-size: clamp(14px, 4vw, 18px); line-height: 1.35; letter-spacing: -.02em; }
  span {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--muted);
    font-size: var(--text-small);
    margin-top: 2px;
  }
`;

const ProjectTitle = styled.div`
  font-size: 18px;
  font-weight: 600;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const ErrorText = styled.div`
  margin-top: 40px;
  font-size: 20px;
  font-weight: 600;
  width: 100%;
  text-align: center;
`;

const Chart = () => {
  const [isShowSidebar, setIsShowSidebar] = useState<boolean>(true);
  const { workspaceID, projectID, chartType } = useParams();
  const mobileHeader = useOutletContext<HTMLDivElement | null>();
  const response = useLoaderData() as WorkspaceInterface | null;
  const { currentUser } = useAuth();
  const userID = currentUser?.uid;
  const canAccess = Boolean(userID && response?.members.includes(userID));
  const boardScope = useMemo(() => ({ projectID, workspaceID, userID, response }), [projectID, workspaceID, userID, response]);
  const memberScope = useMemo(() => ({ response, userID }), [response, userID]);
  const [board, setBoard] = useState<{ scope: typeof boardScope; project?: ProjectInterface; denied?: boolean }>();
  const [roster, setRoster] = useState<{ scope: typeof memberScope; profiles: MemberInterface[]; error?: boolean }>();
  const currentBoard = canAccess && board?.scope === boardScope ? board : undefined;
  const currentRoster = canAccess && roster?.scope === memberScope ? roster : undefined;
  const project = currentBoard?.project;

  useEffect(() => {
    if (!boardScope.projectID || !boardScope.workspaceID || !canAccess) return;

    let active = true;
    const projectRef = doc(db, "projects", boardScope.projectID);
    const unsubscribe = observeBoard(projectRef, newProject => {
      if (active) setBoard({ scope: boardScope, project: newProject });
    }, () => {
      if (!active) return;
      active = false;
      setBoard({ scope: boardScope, denied: true });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [boardScope, canAccess]);

  useEffect(() => {
    if (!memberScope.response || !canAccess) return;
    let active = true;
    getMemberProfiles(memberScope.response.members).then(profiles => {
      if (active) setRoster({ scope: memberScope, profiles });
    }).catch(() => { if (active) setRoster({ scope: memberScope, profiles: [], error: true }); });
    return () => { active = false; };
  }, [memberScope, canAccess]);

  const renderDisplayChart = () => {
    if (!project) return;
    if (chartType === "gantt") {
      return (
        <Suspense fallback={<ErrorText role="status">Loading Gantt chart…</ErrorText>}>
          <GanttChart lists={project.lists} />
        </Suspense>
      );
    }
    if (chartType === "progress") {
      return (
        <Suspense fallback={<ErrorText role="status">Loading progress chart…</ErrorText>}>
          <ProgressChart
            lists={project.lists}
            tags={project.tags || []}
            members={currentRoster?.profiles}
            memberError={currentRoster?.error}
          />
        </Suspense>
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
          {mobileHeader ? createPortal(
            <Location>
              <Link to="../.." relative="path" aria-label="Back to Board" title="Back to Board">
                <SidebarIcon name="back" />
              </Link>
              <div>
                <h1>{chartType === "progress" ? "Progress Chart" : chartType === "gantt" ? "Gantt Chart" : "Charts"}</h1>
                {project && <span title={project.title}>{project.title}</span>}
              </div>
            </Location>, mobileHeader
          ) : (
            <SubNavbar isShowSidebar={isShowSidebar}>
              <ProjectTitle>{project?.title}</ProjectTitle>
            </SubNavbar>
          )}
          {currentRoster?.error && <ErrorText role="alert">Member names could not be loaded. Please reload to retry.</ErrorText>}
          {renderDisplayChart()}
          {(!response || (currentBoard && !project && !currentBoard.denied)) && <ErrorText>Board not found.</ErrorText>}
          {response && (!canAccess || currentBoard?.denied) && (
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
