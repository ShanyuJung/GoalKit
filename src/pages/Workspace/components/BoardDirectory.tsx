import { Link } from "react-router";
import styled from "styled-components";
import type { WorkspaceInterface } from "../../../types";
import NewProject from "./NewProject";

const Directory = styled.section`
  padding: 0 var(--workspace-gutter) 36px;
  header, h2 { display: flex; align-items: center; gap: 10px; }
  header { flex-wrap: wrap; justify-content: space-between; margin-bottom: 14px; }
  h2 { margin: 0; font-size: 20px; letter-spacing: -.02em; }
  h2 span {
    color: var(--muted);
    background: var(--panel);
    padding: 3px 8px;
    font: 600 var(--text-body) var(--mono);
    border-radius: var(--control-radius);
  }
  p { margin: 24px 0; color: var(--muted); }
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 218px), 1fr));
    gap: 14px;
    padding: 0;
    margin: 0;
    list-style: none;
  }
  li { min-width: 0; }
  a {
    display: flex;
    gap: 14px;
    align-items: center;
    min-height: 92px;
    height: 100%;
    padding: 16px;
    text-decoration: none;
    overflow-wrap: anywhere;
    font-size: var(--text-title);
    font-weight: 600;
    line-height: 1.4;
    color: var(--ink);
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--panel-radius);
    box-shadow: var(--shadow);
    &:hover { border-color: var(--accent); color: var(--accent); }
  }
  @media (max-width: 600px) {
    header { margin-bottom: 10px; }
    ul {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
      border: 1px solid var(--line);
      border-radius: var(--panel-radius);
      background: var(--surface);
      box-shadow: var(--shadow);
    }
    li + li { border-top: 1px solid var(--line); }
    a {
      padding: 12px 14px;
      min-height: 64px;
      border: none;
      border-radius: inherit;
      box-shadow: none;
      background: transparent;
      &:focus-visible { outline-offset: -3px; }
    }
    li:first-child { border-radius: var(--panel-radius) var(--panel-radius) 0 0; }
    li:last-child { border-bottom-left-radius: var(--panel-radius); border-bottom-right-radius: var(--panel-radius); }
  }
  @media (max-height: 450px) {
    header { margin-bottom: 8px; }
    ul { row-gap: 8px; }
    a { min-height: 60px; padding: 10px; }
  }
`;

const Mark = styled.span<{ $tone: string }>`
  flex: none;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  background: ${p => p.$tone};
  color: white;
  border-radius: var(--card-radius);
  font: 700 var(--text-title)/1 system-ui, sans-serif;
  html[data-style="pixel"] & { font-family: var(--mono); }
  html[data-style="soft"] & { border-radius: 50%; }
  @media (max-width: 600px), (max-height: 450px) { width: 38px; height: 38px; }
`;

const tones = ["#246b64", "#5e5499", "#9b4b31", "#345f95", "#8d436b", "#536a32"];
const segmenter = typeof Intl.Segmenter === "function"
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : undefined;

export function boardMark(title: string) {
  const name = title.trim();
  const letters = name.split(/\s+/).slice(0, 2)
    .map(word => segmenter?.segment(word).containing(0)?.segment ?? Array.from(word)[0] ?? "");
  // 只並排拉丁字母或數字，讓全形文字和表情符號在小圓章內保有留白。
  const initials = letters.every(letter => /^[\p{Script=Latin}0-9]\p{M}*$/u.test(letter))
    ? letters.join("") : letters[0];
  // 以名稱決定顏色，清單增減或重新排序時不會跟著換色。
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return { initials: initials.toUpperCase() || "?", tone: tones[hash % tones.length] };
}

interface Props {
  projects: WorkspaceInterface["projects"];
  onCreate?: (title: string) => void;
  busy: boolean;
}

export default function BoardDirectory({ projects, onCreate, busy }: Props) {
  return (
    <Directory aria-labelledby="boards-heading">
      <header>
        <h2 id="boards-heading">Boards <span>{projects.length}</span></h2>
        {onCreate && <NewProject onSubmit={onCreate} busy={busy} />}
      </header>
      {projects.length ? (
        <ul aria-label="Boards">
          {projects.map(project => {
            const { initials, tone } = boardMark(project.title);
            return (
              <li key={project.id}>
                <Link to={`project/${encodeURIComponent(project.id)}`}>
                  <Mark aria-hidden="true" $tone={tone}>{initials}</Mark>
                  <span>{project.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : <p>{onCreate ? "Choose New board to create your first board." : "No boards in this workspace yet."}</p>}
    </Directory>
  );
}
