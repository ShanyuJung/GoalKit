import { Sidebar, type SidebarProps } from "../../../components/layout/sidebar/Sidebar";

interface Props extends SidebarProps {
  contentType: string;
  setContentType: (value: string) => void;
  canAccess: boolean;
  chatOpen: boolean;
  onToggleChat: () => void;
}

const WorkspaceSidebar: React.FC<Props> = ({
  isShow,
  contentType,
  setContentType,
  canAccess,
  chatOpen,
  onToggleChat,
  onClose,
}) => {
  return (
    <Sidebar isShow={isShow} onClose={onClose} heading="Workspace"
      back={{ label: "Back to Dashboard", to: "/dashboard" }}
      items={canAccess ? [
        { icon: "board", label: "Project Boards", current: contentType === "project", action: () => setContentType("project") },
        { icon: "members", label: "Members", current: contentType === "member", action: () => setContentType("member") },
        { icon: "chat", label: "Chat Room", pressed: chatOpen, action: onToggleChat },
      ] : []}
    />
  );
};

export default WorkspaceSidebar;
