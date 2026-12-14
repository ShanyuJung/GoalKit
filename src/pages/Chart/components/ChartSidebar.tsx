import { useParams } from "react-router";
import ProjectLogo from "../../../assets/board-svgrepo-com.svg?react";
import GanttLogo from "../../../assets/chart-gantt-svgrepo-com.svg?react";
import PieChartLogo from "../../../assets/pie-chart-svgrepo-com.svg?react";

import { SidebarWrapper, LinkList, LinkWrapper, LinkText, MobileBackDrop, StyledLink, } from "../../../components/layout/sidebar/SidebarStyles";

interface Props {
  isShow: boolean;
  onClose: () => void;
}

const ChartSidebar: React.FC<Props> = ({ isShow, onClose }) => {
  const { workspaceID, projectID, chartType } = useParams();

  return (
    <>
      <SidebarWrapper isShow={isShow}>
        <LinkList>
          <LinkWrapper>
            <StyledLink
              to={`/workspace/${workspaceID}/project/${projectID}/`}
              relative="path"
            >
              <ProjectLogo />
              <LinkText>Back to Board</LinkText>
            </StyledLink>
          </LinkWrapper>
          <LinkWrapper $selected={chartType === "gantt"}>
            <StyledLink
              to={`/workspace/${workspaceID}/project/${projectID}/chart/gantt`}
              relative="path"
            >
              <GanttLogo />
              <LinkText>Gantt Chart</LinkText>
            </StyledLink>
          </LinkWrapper>
          <LinkWrapper $selected={chartType === "progress"}>
            <StyledLink
              to={`/workspace/${workspaceID}/project/${projectID}/chart/progress`}
              relative="path"
            >
              <PieChartLogo />
              <LinkText>Progress Chart</LinkText>
            </StyledLink>
          </LinkWrapper>
        </LinkList>
      </SidebarWrapper>
      <MobileBackDrop isShow={isShow} onClick={onClose} />
    </>
  );
};

export default ChartSidebar;
