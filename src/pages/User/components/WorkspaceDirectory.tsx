import { type ReactNode, useRef } from "react";
import { Link } from "react-router";
import styled from "styled-components";
import { CardIcon, IconButton } from "../../../components/CardIcon";
import { TextField } from "../../../components/Controls";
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

const Search = styled.div`
  position: relative;
  width: 320px;
  max-width: 100%;
  margin-bottom: 8px;
  > svg { position: absolute; left: 13px; top: 13px; color: var(--muted); pointer-events: none; }
  input {
    width: 100%;
    height: 44px;
    padding-inline: 40px 44px;
    &::placeholder { color: var(--muted); opacity: 1; }
    &::-webkit-search-cancel-button { appearance: none; }
  }
  button { position: absolute; top: 0; right: 0; height: 44px; width: 44px; }
  @media (max-width: 960px) {
    width: 100%;
    margin: 0;
    input { font-size: 16px; }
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
  const inputRef = useRef<HTMLInputElement>(null);
  const query = value.trim().toLowerCase();
  const results = query ? [
    ...matches(owned, "My workspaces", query),
    ...matches(guest, "Shared with me", query),
  ] : null;
  const clear = () => {
    onChange("");
    inputRef.current?.focus();
  };
  return <>
    <Toolbar>
      {results ? (
        <p role="status">
          <strong>{results.length} {results.length === 1 ? "result" : "results"}</strong> across all workspaces
        </p>
      ) : groups}
      {(owned.length + guest.length > 0 || value) && (
        <Search>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="8" cy="8" r="6" /><path d="m12.5 12.5 5.5 5.5" />
          </svg>
          <TextField type="search" ref={inputRef} value={value} autoComplete="off"
            aria-label="Search workspaces and boards" placeholder="Find a workspace or board"
            onChange={event => onChange(event.target.value)}
            onKeyDown={event => {
              if (event.key === "Escape" && !event.nativeEvent.isComposing) clear();
            }} />
          {value && <IconButton type="button" aria-label="Clear search" onClick={clear}><CardIcon name="close" /></IconButton>}
        </Search>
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
