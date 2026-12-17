import styled from "styled-components";
import { SidebarIcon } from "./SidebarIcon";

const Toggle = styled.button<{ $expanded: boolean; $compact?: boolean }>`
  position: fixed;
  z-index: 16;
  left: 0;
  bottom: 0;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 12px;
  padding: 0 0 0 14px;
  height: 50px;
  width: ${p => !p.$expanded ? "var(--sidebar-collapsed)" : p.$compact ? "80px" : "260px"};
  border: 0;
  background: var(--panel);
  box-shadow: inset -1px 0 var(--line), inset 0 1px var(--line);
  color: var(--accent);
  svg { flex: none; }
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  &:hover { color: var(--accent); background: var(--tint); }
  &:focus-visible { outline-offset: -4px; }
  @media (max-width: 808px) { display: none; }
`;

const DrawerToggle = styled.button`
  display: none;
  @media (max-width: 808px) {
    position: fixed;
    top: 15px;
    left: 20px;
    z-index: 30;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: none;
    border-radius: 9px;
    background: var(--accent);
    color: var(--on-accent);
    cursor: pointer;
  }
`;

interface Props {
  compact?: boolean;
  isShowSidebar: boolean;
  setIsShowSidebar: (value: boolean | ((prevVar: boolean) => boolean)) => void;
}

export default function SidebarButton({ compact, isShowSidebar, setIsShowSidebar }: Props) {
  const props = {
    "aria-controls": "sidebar",
    onClick: () => setIsShowSidebar(prev => !prev),
  };
  const label = isShowSidebar ? "Collapse sidebar" : "Expand sidebar";
  return (
    <>
      <Toggle {...props} $expanded={isShowSidebar} $compact={compact} aria-expanded={isShowSidebar}
        title={label} aria-label={label}>
        <SidebarIcon name={isShowSidebar ? "collapse" : "expand"} />
        {!compact && isShowSidebar && "Collapse sidebar"}
      </Toggle>
      <DrawerToggle {...props} id="drawer-toggle" aria-label="Toggle sidebar" aria-expanded={!isShowSidebar}>
        <SidebarIcon name={isShowSidebar ? "menu" : "close"} />
      </DrawerToggle>
    </>
  );
}
