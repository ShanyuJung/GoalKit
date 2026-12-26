import type { ReactNode } from "react";
import { Link } from "react-router";
import styled from "styled-components";
import WorkspaceSearch from "./WorkspaceSearch";
import { SidebarIcon } from "../../../components/layout/sidebar/SidebarIcon";
import type { WorkspaceInterface } from "../../../types";

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 16px 0 22px;
  border-bottom: 1px solid var(--line);
  [role="status"] { display: flex; align-items: center; min-height: 48px; gap: 8px; }
  [role="status"] strong { color: var(--ink); }
  @media (max-width: 960px) {
    flex-direction: column;
    align-items: stretch;
    margin: 10px 0 16px;
    border: none;
    > :first-child { border-bottom: 1px solid var(--line); }
  }
`;

const Results = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  a {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    padding: 16px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--card-radius);
    color: var(--ink);
    text-decoration: none;
    overflow-wrap: anywhere;
    &:hover, &:focus-visible { border-color: var(--accent); }
  }
  svg { width: 36px; height: 36px; padding: 8px; background: var(--tint); color: var(--accent); border-radius: var(--control-radius); }
  small { display: block; margin-top: 4px; color: var(--muted); font-size: var(--text-body); }
`;

function matches(rooms: WorkspaceInterface[], group: string, query: string) {
  const results = [];
  for (const room of rooms) {
    const path = `/workspace/${room.id}`;
    if (room.title.toLowerCase().includes(query)) {
      results.push({ path, title: room.title, context: `Workspace · ${group}`, icon: "workspace" as const });
    }
    for (const project of room.projects ?? []) {
      if (project.title.toLowerCase().includes(query)) {
        results.push({
          path: `${path}/project/${project.id}`, title: project.title,
          context: `${room.title} · ${group}`, icon: "board" as const,
        });
      }
    }
  }
  return results;
}

interface Props {
  owned: WorkspaceInterface[];
  guest: WorkspaceInterface[];
  value: string;
  onChange: (value: string) => void;
  groups: ReactNode;
  children: ReactNode;
}

export default function WorkspaceDirectory({ owned, guest, value, onChange, groups, children }: Props) {
  const query = value.trim().toLowerCase();
  const results = query ? [
    ...matches(owned, "My workspaces", query),
    ...matches(guest, "Shared with me", query),
  ] : null;
  return <>
    <Toolbar>
      {results ? (
        <p role="status">
          <strong>{results.length} {results.length === 1 ? "result" : "results"}</strong> across all workspaces
        </p>
      ) : groups}
      {(owned.length + guest.length > 0 || value) && (
        <WorkspaceSearch value={value} onChange={onChange} />
      )}
    </Toolbar>
    {!results ? children : results.length ? (
      <Results aria-label="Search results">
        {results.map(result => (
          <li key={result.path}>
            <Link to={result.path} aria-label={result.icon === "board" ? `${result.title} · Board · ${result.context}` : undefined}>
              <SidebarIcon name={result.icon} />
              <span><strong>{result.title}</strong><small>{result.context}</small></span>
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </Results>
    ) : <p>Try another workspace or board name, or clear your search.</p>}
  </>;
}
