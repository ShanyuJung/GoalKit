import { type ReactNode, useRef, useState } from "react";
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
import RecentVisits from "./RecentVisits";
import WorkspaceDirectory from "./WorkspaceDirectory";
import type { RecentLink } from "../../../utils/recentVisits";

const Overview = styled.main`
  container-type: inline-size;
  max-width: 1376px;
  margin: auto;
  padding: clamp(16px, 3.5vw, 48px);
  h2 {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0 0 14px;
    font-size: 18px;
    letter-spacing: -0.02em;
  }
  section + section { margin-top: 26px; }
  p { margin: 0; line-height: 1.6; color: var(--muted); }
`;

const Welcome = styled.section`
  position: relative;
  display: flex;
  align-items: center;
  gap: 28px;
  padding: clamp(24px, 4cqw, 40px) 34% clamp(24px, 4cqw, 40px) clamp(18px, 4cqw, 40px);
  border-radius: var(--panel-radius);
  background: var(--tint);
  h1 {
    margin: 0 0 6px;
    font-size: var(--page-title);
    letter-spacing: -0.04em;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  p { color: var(--ink); }
  > svg { display: block; width: 34%; top: auto; bottom: 0; border-bottom-right-radius: inherit; }
  html:not([data-style="pixel"]) & .steps { display: none; }
  img { width: clamp(44px, 6cqw, 76px); position: absolute; bottom: 8%; right: 4%; }
  @media (max-width: 1240px) {
    flex-direction: column;
    align-items: start;
    gap: 16px;
    padding-right: 22%;
    > svg { width: 45%; }
  }
  @media (max-width: 540px) {
    padding: 18px;
    h1 { font-size: 22px; }
    p { font-size: var(--text-body); }
    > svg { width: 38%; }
    img { width: 36px; right: 16%; }
  }
  @media (max-width: 360px) {
    > svg { visibility: hidden; }
    img { width: 32px; right: 12px; bottom: 24px; }
  }
  @media (min-width: 540px) and (max-height: 450px) {
    flex-direction: row;
    align-items: center;
    padding: 14px 18px;
    > svg, img { visibility: hidden; }
  }
`;

const Groups = styled.div`
  display: flex;
  gap: 24px;
  align-self: stretch;
  label {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    padding: 8px 4px;
    color: var(--muted);
    font-weight: 600;
    cursor: pointer;
  }
  input { position: absolute; opacity: 0; inset: 0; width: 100%; height: 100%; margin: 0; cursor: pointer; }
  span {
    background: var(--panel);
    padding: 3px 7px;
    font: 600 var(--text-small) var(--mono);
    border-radius: var(--control-radius);
  }
  label:hover, label:has(:checked) { color: var(--accent); }
  label:has(:checked) {
    &::after { content: ""; position: absolute; inset: auto 0 -1px; border-bottom: 3px solid; }
    span { background: var(--tint); }
  }
  label:has(:focus-visible) { outline: 3px solid var(--accent); outline-offset: 2px; }
  @media (max-width: 540px) {
    gap: 6px;
    label { flex: 1; font-size: var(--text-body); padding-inline: 0; gap: 5px; }
    span { padding-inline: 5px; }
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
  a[data-more] { color: var(--accent); font-weight: 650; justify-content: space-between; }
  a[data-more]:hover { text-decoration: underline; }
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
  const shortcuts = projects.slice(0, 2);
  const remaining = projects.length - shortcuts.length;
  return (
    <Room>
      <Link to={path}>
        {cover !== "default" && <span data-cover={cover} aria-hidden="true"><CoverArt cover={cover} /></span>}
        <b aria-hidden="true">{initials.toUpperCase()}</b>
        <span aria-hidden="true">→</span>
        <strong>{title}</strong>
      </Link>
      <p>{count(projects.length, "project")} · {count(members.length, "member")}</p>
      {shortcuts.map(project => (
        <Link key={project.id} to={`${path}/project/${project.id}`}>
          <CardIcon name="todo" />
          <span title={project.title}>{project.title}</span>
        </Link>
      ))}
      {remaining > 0 && (
        <Link data-more to={path} aria-label={`+${remaining} more in ${title} · View all boards`}>
          +{remaining} more <span aria-hidden="true">View all boards →</span>
        </Link>
      )}
    </Room>
  );
}

interface Props {
  name: string;
  pending?: ReactNode;
  owned: WorkspaceInterface[];
  guest: WorkspaceInterface[];
  onCreate: (title: string) => void;
  recent?: RecentLink[];
  onClearRecent?: () => void;
}

export default function WorkspaceOverview({ name, pending, owned, guest, onCreate, recent, onClearRecent }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [group, setGroup] = useState<"mine" | "shared">();
  const [search, setSearch] = useState("");
  // 重新驗證成員資格時只保留使用者的操作狀態，不顯示先前的名稱或捷徑。
  if (pending) return <>{pending}</>;
  const mine = group ? group === "mine" : owned.length > 0 || guest.length === 0;
  const visible = mine ? owned : guest;
  const groupTitle = mine ? "My workspaces" : "Shared with me";
  const rooms = [...owned, ...guest];
  const total = rooms.reduce((sum, room) => sum + (room.projects?.length ?? 0), 0);
  const hasRecent = recent && recent.length > 0 && !!onClearRecent;
  return (
    <Overview>
      <Welcome>
        <div>
          <h1 ref={headingRef} tabIndex={-1}>{rooms.length ? `Welcome back, ${name}!` : `Welcome, ${name}!`}</h1>
          <p>{rooms.length ? `${count(rooms.length, "workspace")} · ${count(total, "project")}`
            : "Create your first workspace to start a project with your team."}</p>
        </div>
        <Landscape />
        <img src={assistant} alt="" />
        <NewWorkspace onSubmit={onCreate} />
      </Welcome>
      <WorkspaceDirectory owned={owned} guest={guest} value={search} onChange={setSearch} groups={
        <Groups role="radiogroup" aria-label="Workspace groups">
          <label>
            <input type="radio" name="workspace-group" checked={mine} onChange={() => setGroup("mine")} />
            My workspaces <span>{owned.length}</span>
          </label>
          <label>
            <input type="radio" name="workspace-group" checked={!mine} onChange={() => setGroup("shared")} />
            Shared with me <span>{guest.length}</span>
          </label>
        </Groups>
      }>
        {hasRecent && (
          <RecentVisits links={recent} onClear={() => {
            headingRef.current?.focus();
            onClearRecent();
          }} />
        )}
        <section aria-label={groupTitle}>
          {hasRecent && <h2>{groupTitle}</h2>}
          {visible.length ? (
            <Grid>{visible.map(room => <WorkspaceCard key={room.id} room={room} />)}</Grid>
          ) : mine ? (
            guest.length > 0 && <p>You don’t own any workspaces yet.</p>
          ) : (
            <p>To join a workspace, share your Member ID from Profile with its owner.</p>
          )}
        </section>
      </WorkspaceDirectory>
    </Overview>
  );
}
