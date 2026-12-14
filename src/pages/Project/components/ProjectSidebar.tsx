import { useNavigate, useParams } from "react-router";
import GanttIcon from "../../../assets/chart-gantt-svgrepo-com.svg?react";
import PieChartIcon from "../../../assets/pie-chart-svgrepo-com.svg?react";

import { SidebarWrapper, LinkList, LinkWrapper, LinkText, MobileBackDrop, WorkspaceTitleWrapper, WorkspaceTitle, StyledLink, } from "../../../components/layout/sidebar/SidebarStyles";

interface Props {
  isShow: boolean;
  onClose: () => void;
}

const ProjectSidebar: React.FC<Props> = ({ isShow, onClose }) => {
  const { workspaceID, projectID } = useParams();
  const navigate = useNavigate();

  return (
    <>
      <SidebarWrapper isShow={isShow}>
        <WorkspaceTitleWrapper>
          <WorkspaceTitle
            onClick={() => {
              navigate(`/workspace/${workspaceID}`);
            }}
          >
            Back to Workspace
          </WorkspaceTitle>
        </WorkspaceTitleWrapper>
        <LinkList>
          <LinkWrapper>
            <StyledLink
              to={`/workspace/${workspaceID}/project/${projectID}/chart/gantt`}
              relative="path"
            >
              <GanttIcon />
              <LinkText>Gantt Chart</LinkText>
            </StyledLink>
          </LinkWrapper>
          <LinkWrapper>
            <StyledLink
              to={`/workspace/${workspaceID}/project/${projectID}/chart/progress`}
              relative="path"
            >
              <PieChartIcon />
              <LinkText>Progress Chart</LinkText>
            </StyledLink>
          </LinkWrapper>
        </LinkList>
      </SidebarWrapper>
      <MobileBackDrop isShow={isShow} onClick={onClose} />
    </>
  );
};

export default ProjectSidebar;
