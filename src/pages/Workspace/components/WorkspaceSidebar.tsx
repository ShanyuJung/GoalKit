import { useNavigate } from "react-router";
import ProjectIcon from "../../../assets/board-svgrepo-com.svg?react";
import MemberIcon from "../../../assets/user-svgrepo-com.svg?react";
import ChatIcon from "../../../assets/chat-svgrepo-com.svg?react";

import { SidebarWrapper, LinkList, LinkWrapper, LinkText, MobileBackDrop, WorkspaceTitleWrapper, WorkspaceTitle, } from "../../../components/layout/sidebar/SidebarStyles";

interface Props {
  isShow: boolean;
  contentType: string;
  setContentType: (value: string) => void;
  onToggleChat: () => void;
  onClose: () => void;
}

const WorkspaceSidebar: React.FC<Props> = ({
  isShow,
  contentType,
  setContentType,
  onToggleChat,
  onClose,
}) => {
  const navigate = useNavigate();

  return (
    <>
      <SidebarWrapper isShow={isShow}>
        <WorkspaceTitleWrapper>
          <WorkspaceTitle
            onClick={() => {
              navigate("/dashboard");
            }}
          >
            Back to Dashboard
          </WorkspaceTitle>
        </WorkspaceTitleWrapper>
        <LinkList>
          <LinkWrapper as="button"
            $selected={contentType === "project"}
            onClick={() => {
              setContentType("project");
            }}
          >
            <ProjectIcon />
            <LinkText>Project Boards</LinkText>
          </LinkWrapper>
          <LinkWrapper as="button"
            $selected={contentType === "member"}
            onClick={() => {
              setContentType("member");
            }}
          >
            <MemberIcon />
            <LinkText>Members</LinkText>
          </LinkWrapper>
          <LinkWrapper as="button" onClick={onToggleChat}>
            <ChatIcon />
            <LinkText>Chat Room</LinkText>
          </LinkWrapper>
        </LinkList>
      </SidebarWrapper>
      <MobileBackDrop isShow={isShow} onClick={onClose} />
    </>
  );
};

export default WorkspaceSidebar;
