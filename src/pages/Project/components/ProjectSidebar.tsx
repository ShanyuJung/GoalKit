import styled from "styled-components";
import { useNavigate, useParams } from "react-router";
import GanttIcon from "../../../assets/chart-gantt-svgrepo-com.svg?react";
import PieChartIcon from "../../../assets/pie-chart-svgrepo-com.svg?react";

import { SidebarWrapper, LinkList, LinkWrapper, LinkText, MobileBackDrop, WorkspaceTitleWrapper, WorkspaceTitle, StyledLink, } from "../../../components/layout/sidebar/SidebarStyles";

const Rail = styled(SidebarWrapper)`
  @media (min-width: 809px) {
    width: ${p => p.isShow ? "80px" : "30px"};
    background: var(--panel);
    ${WorkspaceTitle}, ${LinkWrapper} {
      background: transparent;
      padding: 0;
      justify-content: center;
      width: 100%;
      &:hover { background: var(--tint); }
    }
    ${WorkspaceTitle} { font-size: 0; height: 44px; }
    ${WorkspaceTitle}::before { font-size: 24px; margin: 0; }
    ${StyledLink} { justify-content: center; }
    ${LinkText} { position: absolute; clip-path: inset(50%); }
    svg { margin: 0; }
  }
`;

interface Props {
  isShow: boolean;
  onClose: () => void;
}

const ProjectSidebar: React.FC<Props> = ({ isShow, onClose }) => {
  const { workspaceID, projectID } = useParams();
  const navigate = useNavigate();

  return (
    <>
      <Rail isShow={isShow}>
        <WorkspaceTitleWrapper>
          <WorkspaceTitle title="Back to Workspace"
            onClick={() => {
              navigate(`/workspace/${workspaceID}`);
            }}
          >
            Back to Workspace
          </WorkspaceTitle>
        </WorkspaceTitleWrapper>
        <LinkList>
          <LinkWrapper>
            <StyledLink title="Gantt Chart"
              to={`/workspace/${workspaceID}/project/${projectID}/chart/gantt`}
              relative="path"
            >
              <GanttIcon />
              <LinkText>Gantt Chart</LinkText>
            </StyledLink>
          </LinkWrapper>
          <LinkWrapper>
            <StyledLink title="Progress Chart"
              to={`/workspace/${workspaceID}/project/${projectID}/chart/progress`}
              relative="path"
            >
              <PieChartIcon />
              <LinkText>Progress Chart</LinkText>
            </StyledLink>
          </LinkWrapper>
        </LinkList>
      </Rail>
      <MobileBackDrop isShow={isShow} onClick={onClose} />
    </>
  );
};

export default ProjectSidebar;
