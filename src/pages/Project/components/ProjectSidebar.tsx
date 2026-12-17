import { useParams } from "react-router";
import { Sidebar, type SidebarProps } from "../../../components/layout/sidebar/Sidebar";

export default function ProjectSidebar(props: SidebarProps) {
  const { workspaceID, projectID } = useParams();
  const board = `/workspace/${workspaceID}/project/${projectID}`;

  return (
    <Sidebar {...props} compact heading="Project"
      back={{ label: "Back to Workspace", to: `/workspace/${workspaceID}` }}
      items={[
        { icon: "board", label: "Board", to: board, current: true },
        { icon: "gantt", label: "Gantt Chart", shortLabel: "Gantt", to: `${board}/chart/gantt` },
        { icon: "progress", label: "Progress Chart", shortLabel: "Progress", to: `${board}/chart/progress` },
      ]}
    />
  );
}
