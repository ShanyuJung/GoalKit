import { useParams } from "react-router";
import { Sidebar, type SidebarProps } from "../../../components/layout/sidebar/Sidebar";

export default function ChartSidebar(props: SidebarProps) {
  const { workspaceID, projectID, chartType } = useParams();
  const board = `/workspace/${workspaceID}/project/${projectID}`;

  return (
    <Sidebar {...props} heading="Charts"
      back={{ label: "Back to Board", to: board }}
      items={[
        { icon: "gantt", label: "Gantt Chart", to: `${board}/chart/gantt`, current: chartType === "gantt" },
        { icon: "progress", label: "Progress Chart", to: `${board}/chart/progress`, current: chartType === "progress" },
      ]}
    />
  );
}
