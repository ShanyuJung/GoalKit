import { useAuth } from "../../../contexts/AuthContext";
import { showAlert } from "../../../utils/showAlert";
import { Sidebar, type SidebarProps } from "../../../components/layout/sidebar/Sidebar";

interface Props extends SidebarProps {
  contentType: string;
  setContentType: (value: string) => void;
}

const DashboardSidebar: React.FC<Props> = ({
  isShow,
  contentType,
  setContentType,
  onClose,
}) => {
  const { logout } = useAuth();

  const logoutHandler = () => {
    showAlert({
      titleText: "Confirm to logout",
      icon: "warning",
      showCancelButton: true,
      cancelButtonColor: "#658da6b4",
      confirmButtonText: "Logout",
      confirmButtonColor: "#e74d3ce3",
    }).then((result) => {
      if (result.isConfirmed) {
        logout();
      }
    });
  };

  return (
    <Sidebar isShow={isShow} onClose={onClose} heading="Dashboard" items={[
      { icon: "workspace", label: "Workspace", current: contentType === "workspace", action: () => setContentType("workspace") },
      { icon: "tasks", label: "My tasks", current: contentType === "tasks", action: () => setContentType("tasks") },
      { icon: "profile", label: "Profile", current: contentType === "profile", action: () => setContentType("profile") },
      { icon: "logout", label: "Logout", action: logoutHandler },
    ]} />
  );
};

export default DashboardSidebar;
