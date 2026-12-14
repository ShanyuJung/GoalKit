import styled from "styled-components";
import menuIcon from "../../../assets/hamburger-menu-more-2-svgrepo-com.svg?react";
import collapseIcon from "../../../assets/double-arrow-right-svgrepo-com.svg?react";

const MenuIcon = styled(menuIcon)`
  width: 30px;
  height: 30px;
  position: absolute;
  z-index: 40;
  display: none;

  path {
    fill: var(--on-accent);
  }

  @media (max-width: 808px) {
    display: block;
  }
`;

const CollapseIcon = styled(collapseIcon)<{ $isShowSidebar: boolean }>`
  width: 30px;
  height: 30px;
  position: relative;
  z-index: 30;
  transform: ${(props) => (props.$isShowSidebar ? "rotate(180deg)" : "")};

  path {
    fill: var(--accent);
  }
`;

const ShowSidebarButton = styled.button<{ $isShowSidebar: boolean; $compact?: boolean }>`
  position: fixed;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 900;
  bottom: 0px;
  left: ${(props) => (props.$isShowSidebar ? "0px" : "0px")};
  height: ${(props) => (props.$isShowSidebar ? "50px" : "calc(100vh - 70px)")};
  width: ${(props) => (props.$isShowSidebar ? (props.$compact ? "80px" : "260px") : "30px")};
  margin: 0;
  padding: 0;
  border: none;
  background-color: ${(props) =>
    props.$isShowSidebar ? "var(--tint)" : "transparent"};
  cursor: pointer;
  z-index: 40;
  transition: width 0.3s;

  @media (max-width: 808px) {
    top: 15px;
    left: 20px;
    z-index: 30;
    height: 40px;
    width: 40px;
    border-radius: 10px;
    transition: none;

    &::before {
      content: "";
      background-color: var(--accent);
      width: 40px;
      height: 40px;
      position: absolute;
      z-index: 40;
      border: 2px solid var(--accent);
      box-sizing: border-box;
      border-radius: 10px;
    }

    &:hover {
      &::before {
        background-color: var(--accent);
      }
    }
  }
`;

interface Props {
  compact?: boolean;
  isShowSidebar: boolean;
  setIsShowSidebar: (value: boolean | ((prevVar: boolean) => boolean)) => void;
}

const SidebarButton: React.FC<Props> = ({
  compact,
  isShowSidebar,
  setIsShowSidebar,
}) => {
  return (
    <ShowSidebarButton
      $compact={compact}
      aria-label="Toggle sidebar"
      $isShowSidebar={isShowSidebar}
      onClick={() => {
        setIsShowSidebar((prevIsShowSidebar) => !prevIsShowSidebar);
      }}
    >
      <CollapseIcon $isShowSidebar={isShowSidebar} />
      <MenuIcon />
    </ShowSidebarButton>
  );
};

export default SidebarButton;
