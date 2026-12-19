import styled from "styled-components";

export const Page = styled.main`
  max-width: 1160px;
  margin: auto;
  padding: clamp(16px, 3.5vw, 48px);
  container-type: inline-size;
  h1, h2, p { margin: 0; }
  h1 { font-size: var(--page-title); letter-spacing: -0.04em; }
  h2 { font-size: 20px; letter-spacing: -0.02em; }
  small, p { color: var(--muted); line-height: 1.5; }
  small { font-size: var(--text-small); }
  p { font-size: var(--text-body); margin-top: 8px; }
  button:disabled { cursor: not-allowed; opacity: 0.6; }
  @media (max-height: 500px) and (orientation: landscape) {
    padding-block: 12px;
    h1 { font-size: 22px; }
  }
`;

export const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  > :first-child { margin-right: auto; }
  @media (max-width: 500px) { h1 { width: 100%; } }
`;

export const Picker = styled.form`
  margin-top: 24px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  padding: clamp(16px, 3cqw, 32px);
  box-shadow: var(--shadow);
  .choices {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
    gap: 12px;
    margin-block: 24px;
    max-height: max(180px, 50dvh);
    padding: 6px;
    margin-inline: -6px;
    overflow: auto;
  }
  label {
    border: 1px solid var(--line);
    border-radius: var(--card-radius);
    background: var(--canvas);
    padding: 14px;
    display: flex;
    align-items: center;
    gap: 12px;
    font-weight: 650;
    cursor: pointer;
    overflow-wrap: anywhere;
    &:hover, &:focus-within { border-color: var(--accent); }
    &:has(:checked) { background: var(--tint); border-color: var(--accent); }
  }
  input { flex: none; }
  small { display: block; font-weight: 400; margin-bottom: 3px; }
  ${Toolbar} span { font-size: var(--text-body); color: var(--muted); }
  @media (max-height: 500px) and (orientation: landscape) {
    margin-top: 10px;
    padding: 12px 16px;
    .choices { margin-block: 6px; }
    label { padding: 8px 10px; }
  }
`;

export const Metrics = styled.div.attrs({ role: "group" })`
  margin: 24px 0 32px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(8px, 2cqw, 18px);
  button {
    --mark: var(--accent);
    &:nth-child(2) { --mark: var(--apricot); }
    &:nth-child(3) { --mark: var(--purple); }
    cursor: pointer;
    color: var(--ink);
    text-align: left;
    display: grid;
    gap: 12px;
    grid-template-columns: 1fr auto;
    align-items: center;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--panel-radius);
    padding: clamp(12px, 2.4cqw, 24px);
    font-size: var(--text-body);
    font-weight: 600;
    box-shadow: var(--shadow);
    &:hover { border-color: var(--mark); }
    &[aria-pressed="true"] {
      background: color-mix(in srgb, var(--mark) 10%, var(--surface));
      border-color: var(--mark);
      outline: 1px solid var(--mark);
    }
    &:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
  }
  svg { color: var(--mark); grid-area: 1 / 2; }
  strong { grid-column: 1 / -1; font: 700 clamp(22px, 4cqw, 36px) var(--mono); }
  @media (max-height: 500px) and (orientation: landscape) {
    margin: 12px 0 16px;
    button { padding: 10px 14px; gap: 6px; }
  }
  @media (max-width: 610px), (min-width: 809px) and (max-width: 910px) {
    button { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; font-size: 13px; padding: 10px 7px; }
    span { flex: 1; overflow-wrap: anywhere; }
    strong { overflow-wrap: anywhere; max-width: 100%; }
  }
`;

export const TaskList = styled.ul`
  background: var(--surface);
  border-radius: var(--panel-radius);
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  list-style: none;
  margin: 16px 0;
  padding: 0;
  li + li { border-top: 1px solid var(--line); }
  li:first-child a { border-radius: var(--panel-radius) var(--panel-radius) 0 0; }
  li:last-child a { border-bottom-left-radius: var(--panel-radius); border-bottom-right-radius: var(--panel-radius); }
  a {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 8px 14px;
    align-items: center;
    padding: 16px clamp(12px, 2cqw, 24px);
    text-decoration: none;
    color: var(--ink);
    overflow-wrap: anywhere;
    &:hover, &:focus-visible { background: var(--panel); }
  }
  strong { font-size: var(--text-title); font-weight: 650; }
  small, time { display: block; margin-top: 4px; }
  time { font-weight: 400; color: var(--muted); }
  .status { color: var(--accent); font-size: var(--text-small); text-align: right; font-weight: 650; }
  .status[data-late="true"] { color: var(--error); }
  .mark { width: 20px; height: 20px; border: 2px solid var(--edge); border-radius: 50%; }
  html[data-style="pixel"] & .mark { border-radius: 1px; }
  [data-complete="true"] {
    strong { color: var(--muted); text-decoration: line-through; }
    .mark { background: var(--accent); color: var(--on-accent); border-color: var(--accent); }
  }
  @media (max-width: 575px), (min-width: 809px) and (max-width: 875px) {
    a { grid-template-columns: auto minmax(0, 1fr); align-items: start; gap: 6px 10px; }
    .status { grid-column: 2; text-align: left; }
  }
`;

export const Message = styled.div`
  margin: 18px 0;
  padding: 20px;
  border-radius: var(--card-radius);
  background: var(--panel);
  overflow-wrap: anywhere;
  strong { color: var(--error); }
  button { margin-top: 12px; }
`;
