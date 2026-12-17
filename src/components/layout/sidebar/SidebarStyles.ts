import styled from "styled-components";
import { Link } from "react-router";

interface SidebarState {
  isShow: boolean;
}

export const SidebarWrapper = styled.nav<SidebarState>`
  position: fixed;
  top: 70px;
  bottom: ${p => p.isShow ? "50px" : "0"};
  z-index: 15;
  background: var(--surface);
  width: ${p => p.isShow ? "260px" : "30px"};
  box-shadow: inset -1px 0 var(--line);
  overflow: auto;
  transition: width 0.3s;

  > * { display: ${p => p.isShow ? "flex" : "none"}; }
  @media (max-width: 808px) {
    bottom: 0;
    width: ${p => p.isShow ? "0" : "260px"};
    > * { display: ${p => p.isShow ? "none" : "flex"}; }
  }
`;

export const MobileBackDrop = styled.div<SidebarState>`
  display: none;
  @media (max-width: 808px) {
    display: ${p => p.isShow ? "none" : "block"};
    position: fixed;
    inset: 70px 0 0;
    z-index: 14;
    background: #19213966;
  }
`;

export const WorkspaceTitleWrapper = styled.div`
  border-bottom: 1px solid var(--line);
  padding: 12px;
`;

export const WorkspaceTitle = styled.button`
  border: 0;
  background: var(--surface);
  padding: 12px;
  font-size: 15px;
  font-weight: 600;
  color: var(--accent);
  cursor: pointer;
  &::before { content: "←"; margin-right: 12px; }
  &:hover { text-decoration: underline; }
`;

export const LinkList = styled.div`
  flex-direction: column;
  gap: 4px;
  padding: 16px 12px;
`;

export const LinkWrapper = styled.div<{ $selected?: boolean }>`
  display: flex;
  align-items: center;
  min-height: 48px;
  width: 100%;
  padding: 0 16px;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  color: ${p => p.$selected ? "var(--accent)" : "var(--muted)"};
  background: ${p => p.$selected ? "var(--tint)" : "var(--surface)"};
  &:hover { background: var(--panel); color: var(--accent); }
  svg { width: 20px; height: 20px; margin-right: 12px; }
  svg :is(path, rect, circle) { fill: currentColor; }
`;

export const StyledLink = styled(Link)`
  text-decoration: none;
  color: inherit;
  display: flex;
  align-items: center;
  min-height: 48px;
  width: 100%;
`;

export const LinkText = styled.span`
  font-size: 15px;
  font-weight: 600;
`;
