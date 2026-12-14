import { Link, useLocation } from "react-router";
import { useAuth } from "../../../contexts/AuthContext";
import styled from "styled-components";
import logo from "../../../assets/logo-svgrepo-com.svg?react";

const Header = styled.header<{ $private: boolean }>`
  position: fixed;
  inset: 0 0 auto;
  z-index: 20;
  height: 70px;
  padding: 0 clamp(16px, 3vw, 48px);
  background: white;
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;

  a {
    display: flex;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    color: var(--ink);
    font-size: 24px;
    letter-spacing: -1px;
    font-weight: 700;
  }

  a:last-child {
    letter-spacing: normal;
    color: var(--accent);
    background: #eeedff;
    border-radius: 12px;
    padding: 10px 16px;
    font-size: 14px;
    &:hover { background: #dfddff; }
  }

  @media (max-width: 808px) {
    padding-left: ${p => p.$private ? "72px" : "16px"};
  }
`;

const Mark = styled(logo)`
  width: 30px;
  height: 30px;
  path { fill: var(--accent); }
`;

export default function Navbar() {
  const { currentUser } = useAuth();
  const { pathname } = useLocation();
  const signup = pathname === "/login";
  return (
    <Header $private={pathname === "/dashboard" || pathname.startsWith("/workspace/")}>
      <Link to="/"><Mark aria-hidden="true" />GoalKit</Link>
      {currentUser ? (
        <Link to="/dashboard" aria-label="Dashboard">
          {currentUser.displayName?.charAt(0) || "Dashboard"}
        </Link>
      ) : (
        <Link to={signup ? "/signup" : "/login"}>{signup ? "Sign up" : "Log in"}</Link>
      )}
    </Header>
  );
}
