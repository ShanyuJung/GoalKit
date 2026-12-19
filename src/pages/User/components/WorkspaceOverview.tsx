import { Link } from "react-router";
import styled from "styled-components";
import assistant from "../../../assets/assistant.svg";
import { CardIcon } from "../../../components/CardIcon";
import Landscape from "../../../components/layout/Landscape";
import CoverArt from "../../../components/layout/CoverArt";
import { useAuth } from "../../../contexts/AuthContext";
import { useWorkspaceCover } from "../../../utils/workspaceCover";
import type { WorkspaceInterface } from "../../../types";
import NewWorkspace from "./NewWorkspace";
import { useRef } from "react";
import RecentVisits from "./RecentVisits";
import type { RecentLink } from "../../../utils/recentVisits";

const Overview = styled.main`
  max-width: 1376px;
  margin: auto;
  padding: clamp(16px, 3.5vw, 48px);
  h2 {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 32px 0 16px;
    font-size: 20px;
    letter-spacing: -0.02em;
  }
  h2 span {
    padding: 3px 8px;
    font: 600 14px var(--mono);
    border-radius: var(--control-radius);
    color: var(--muted);
    background: var(--panel);
  }
  p { margin: 0; line-height: 1.6; color: var(--muted); }
`;

const Welcome = styled.section`
  position: relative;
  overflow: hidden;
  padding: clamp(22px, 3vw, 42px) 43% clamp(22px, 3vw, 42px) clamp(20px, 3vw, 40px);
  border-radius: var(--panel-radius);
  background: var(--tint);
  h1 { margin: 0 0 10px; font-size: var(--page-title); letter-spacing: -0.04em; overflow-wrap: anywhere; }
  p { color: var(--ink); }
  svg { display: block; width: min(44%, 560px); top: auto; bottom: 0; }
  html:not([data-style="pixel"]) & .steps { display: none; }
  img { width: clamp(52px, 5vw, 78px); position: absolute; bottom: 14%; right: 9%; }
  @media (max-width: 620px) {
    padding: 20px 18px min(27vw, 112px);
    svg { width: min(100%, 400px); }
    img { width: 44px; bottom: 10px; }
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 276px), 1fr));
  gap: 18px;
`;

const Room = styled.article`
  position: relative;
  --mark: var(--accent);
  &:nth-child(3n+2) { --mark: var(--apricot); }
  &:nth-child(3n) { --mark: var(--purple); }
  min-width: 0;
  padding: 18px;
  border-radius: var(--panel-radius);
  background: var(--surface);
  box-shadow: var(--shadow);
  border: 1px solid var(--line);
  &:hover, &:focus-within { border-color: var(--accent); }
  [data-cover] {
    grid-column: 1 / -1;
    margin: -18px -18px 6px;
    border-radius: var(--panel-radius) var(--panel-radius) 0 0;
  }
  a { display: flex; align-items: center; gap: 10px; color: inherit; text-decoration: none; }
  a:hover { color: var(--accent); }
  a:first-child {
    display: grid;
    grid-template-columns: 1fr auto;
    font-weight: 650;
    font-size: 18px;
    &::before { content: ""; position: absolute; inset: 0; }
    > * { position: relative; }
  }
  b {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: var(--card-radius);
    font: 700 18px var(--mono);
    color: var(--mark);
    background: color-mix(in srgb, var(--mark) 15%, var(--surface));
  }
  strong { grid-column: span 2; overflow-wrap: anywhere; }
  p { font-size: var(--text-body); margin: 4px 0 12px; }
  p ~ a {
    position: relative;
    border-top: 1px solid var(--line);
    padding: 10px 0;
    font-size: var(--text-body);
    font-weight: 550;
  }
  p ~ a:last-child { padding-bottom: 0; }
  svg { color: var(--mark); flex: none; }
  a span { white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
`;

function count(n: number, label: string) {
  return `${n} ${label}${n === 1 ? "" : "s"}`;
}

function WorkspaceCard({ room }: { room: WorkspaceInterface }) {
  const { title, id, members = [], projects = [] } = room;
  const { currentUser } = useAuth();
  const { cover } = useWorkspaceCover(currentUser?.uid, id);
  const initials = title.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join("");
  const path = `/workspace/${id}`;
  return (
    <Room>
      <Link to={path}>
        {cover !== "default" && <span data-cover={cover} aria-hidden="true"><CoverArt cover={cover} /></span>}
        <b aria-hidden="true">{initials.toUpperCase()}</b>
        <span aria-hidden="true">→</span>
        <strong>{title}</strong>
      </Link>
      <p>{count(projects.length, "project")} · {count(members.length, "member")}</p>
      {projects.slice(0, 2).map(project => (
        <Link key={project.id} to={`${path}/project/${project.id}`}>
          <CardIcon name="todo" />
          <span title={project.title}>{project.title}</span>
        </Link>
      ))}
    </Room>
  );
}

interface Props {
  name: string;
  owned: WorkspaceInterface[];
  guest: WorkspaceInterface[];
  onCreate: (title: string) => void;
  recent?: RecentLink[];
  onClearRecent?: () => void;
}

export default function WorkspaceOverview({ name, owned, guest, onCreate, recent, onClearRecent }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rooms = [...owned, ...guest];
  const total = rooms.reduce((sum, room) => sum + (room.projects?.length ?? 0), 0);
  const personal = <>
    <h2>My workspaces {owned.length > 0 && <span>{owned.length}</span>}</h2>
    <Grid>
      {owned.map(room => <WorkspaceCard key={room.id} room={room} />)}
      <NewWorkspace onSubmit={onCreate} />
    </Grid>
  </>;
  return (
    <Overview>
      <Welcome>
        <h1 ref={headingRef} tabIndex={-1}>{rooms.length ? `Welcome back, ${name}!` : `Welcome, ${name}!`}</h1>
        <p>{rooms.length ? `${count(rooms.length, "workspace")} · ${count(total, "project")}`
          : "Create your first workspace to start a project with your team."}</p>
        <Landscape />
        <img src={assistant} alt="" />
      </Welcome>
      {recent && recent.length > 0 && onClearRecent && (
        <RecentVisits links={recent} onClear={() => {
          headingRef.current?.focus();
          onClearRecent();
        }} />
      )}
      {owned.length > 0 && personal}
      {guest.length > 0 && <>
        <h2>Shared with me <span>{guest.length}</span></h2>
        <Grid>{guest.map(room => <WorkspaceCard key={room.id} room={room} />)}</Grid>
      </>}
      {!owned.length && personal}
      {!guest.length && <>
        <h2>Shared with me</h2>
        <p>To join a workspace, share your Member ID from Profile with its owner.</p>
      </>}
    </Overview>
  );
}
