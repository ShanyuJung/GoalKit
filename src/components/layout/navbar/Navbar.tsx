import type { Ref } from "react";
import { useMobileNavigation } from "../../../utils/hooks";
import { Link, useLocation } from "react-router";
import { useAuth } from "../../../contexts/AuthContext";
import styled from "styled-components";
import ThemeSelect from "./ThemeSelect";
import StyleSelect from "./StyleSelect";

const Header = styled.header<{ $private: boolean }>`
  position: fixed;
  inset: 0 0 auto;
  z-index: 20;
  height: 70px;
  padding: 0 clamp(16px, 3vw, 48px);
  background: var(--canvas);
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;

  > a {
    display: flex;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    color: var(--ink);
    font-size: 24px;
    letter-spacing: -1px;
    font-weight: 700;
  }

  > a:last-child {
    letter-spacing: normal;
    color: var(--accent);
    background: var(--tint);
    border-radius: var(--control-radius);
    padding: 10px 16px;
    font-size: 14px;
    &:hover { background: var(--line); }
  }

  @media (max-width: 808px) {
    padding-inline: ${p => p.$private ? "56px" : "12px"} 8px;
    gap: 4px;
    > a { min-width: 44px; min-height: 44px; justify-content: center; }
    > a:first-of-type { font-size: 20px; gap: 4px; }
    > a:last-child { padding: 10px; }
    @media (max-width: 420px) {
      > a:last-child { padding-inline: 7px; white-space: nowrap; }
    }
  }
`;

const Mark = styled.svg`
  width: 30px;
  height: 30px;
  path { fill: var(--accent); }
`;

const MobileHeader = styled.div`
  min-width: 0;
  flex: 1;
  &:empty { display: none; }
  &:not(:empty) + a { display: none; }
`;

export default function Navbar({ mobileHeaderRef }: { mobileHeaderRef: Ref<HTMLDivElement> }) {
  const mobile = useMobileNavigation();
  const { currentUser } = useAuth();
  const { pathname } = useLocation();
  const signup = pathname === "/login";
  return (
    <Header $private={pathname === "/dashboard" || pathname.startsWith("/workspace/")}>
      {mobile && <MobileHeader ref={mobileHeaderRef} />}
      <Link to="/" aria-label="GoalKit"><Mark viewBox="0 0 12 12" aria-hidden="true" shapeRendering="crispEdges">
        <path fillRule="evenodd" d="M2 0h6v1H2zM1 1h1v1H1zM0 2h1v8H0zM1 10h1v1H1zM2 11h8v1H2zM10 10h1v1h-1zM11 4h1v6h-1zM3 3h4v1H3zM2 4h1v4H2zM3 8h5v1H3zM8 6h1v2H8zM5 5h2v2H5zM6 4h2v1H6zM7 3h2v1H7zM8 2h2v1H8zM9 1h1V0h2v3h-2V2H9z" />
      </Mark>GoalKit</Link>
      <StyleSelect />
      {!mobile && <ThemeSelect />}
      {currentUser ? (
        <Link to="/dashboard" aria-label="Dashboard">
          {currentUser.displayName?.charAt(0) || "G"}
        </Link>
      ) : (
        <Link to={signup ? "/signup" : "/login"}>{signup ? "Sign up" : "Log in"}</Link>
      )}
    </Header>
  );
}
