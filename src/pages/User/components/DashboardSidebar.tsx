import { useAuth } from "../../../contexts/AuthContext";
import { showAlert } from "../../../utils/showAlert";
import ProjectIcon from "../../../assets/board-svgrepo-com.svg?react";
import UserIcon from "../../../assets/user-svgrepo-com.svg?react";
import LogoutIcon from "../../../assets/logout-svgrepo-com.svg?react";

import { SidebarWrapper, LinkList, LinkWrapper, LinkText, MobileBackDrop, } from "../../../components/layout/sidebar/SidebarStyles";

interface Props {
  isShow: boolean;
  contentType: string;
  setContentType: (value: string) => void;
  onClose: () => void;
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
    <>
      <SidebarWrapper isShow={isShow}>
        <LinkList>
          <LinkWrapper as="button"
            $selected={contentType === "workspace"}
            onClick={() => {
              setContentType("workspace");
            }}
          >
            <ProjectIcon />
            <LinkText>Workspace</LinkText>
          </LinkWrapper>
          <LinkWrapper as="button"
            $selected={contentType === "profile"}
            onClick={() => {
              setContentType("profile");
            }}
          >
            <UserIcon />
            <LinkText>Profile</LinkText>
          </LinkWrapper>
          <LinkWrapper as="button" onClick={logoutHandler}>
            <LogoutIcon />
            <LinkText>Logout</LinkText>
          </LinkWrapper>
        </LinkList>
      </SidebarWrapper>
      <MobileBackDrop isShow={isShow} onClick={onClose} />
    </>
  );
};

export default DashboardSidebar;
