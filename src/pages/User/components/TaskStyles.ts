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

export const Picker = styled.section`
  margin-top: 20px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  padding: clamp(14px, 2.5cqw, 28px);
  box-shadow: var(--shadow);
  .tools {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px;
    margin: 18px 0 12px;
    > :first-child { width: 100%; margin: 0; }
  }
  [role="radiogroup"] {
    display: flex;
    gap: 4px;
    padding: 3px;
    border-radius: var(--control-radius);
    background: var(--panel);
    label {
      position: relative;
      flex: auto;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 38px;
      gap: 6px;
      padding-inline: 12px;
      font-weight: 600;
      font-size: var(--text-body);
      color: var(--muted);
      border-radius: var(--control-radius);
      &:has(:checked) { color: var(--on-accent); background: var(--accent); }
      &:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
    }
    span { font: 600 var(--text-small) var(--mono); }
    input { position: absolute; inset: 0; height: 100%; width: 100%; margin: 0; opacity: 0; cursor: pointer; }
  }
  .choices {
    max-height: clamp(150px, 100dvh - 426px, 560px);
    overflow: auto;
    padding-inline: 4px 8px;
    margin-inline: -4px -8px;
    padding-bottom: 4px;
    > p { padding-block: 20px; text-align: center; }
  }
  [role="group"] + [role="group"] { margin-top: 12px; }
  h3 {
    margin: 0;
    padding: 10px 0;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: var(--text-title);
    overflow-wrap: anywhere;
    svg { flex: none; color: var(--accent); }
    small { font: 600 var(--text-small) var(--mono); }
  }
  @media (min-height: 600px) {
    .choices { scroll-padding-top: 64px; }
    h3 { position: sticky; top: 0; z-index: 1; background: var(--surface); }
  }
  .boards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
    gap: 6px 10px;
    label {
      border: 1px solid var(--line);
      border-radius: var(--control-radius);
      display: flex;
      align-items: center;
      min-height: 44px;
      padding: 6px 10px;
      gap: 8px;
      cursor: pointer;
      font-size: var(--text-body);
      font-weight: 550;
      overflow-wrap: anywhere;
      &:hover, &:focus-within { border-color: var(--accent); }
      &:has(:checked) { background: var(--tint); border-color: var(--accent); }
    }
  }
  ${Toolbar} {
    border-top: 1px solid var(--line);
    padding-top: 14px;
    margin-top: 12px;
    span { font-size: var(--text-body); font-weight: 600; }
  }
  @media (max-width: 620px), (min-width: 809px) and (max-width: 930px) {
    .tools { grid-template-columns: 1fr; gap: 8px; margin: 12px 0 6px; }
    [role="radiogroup"] label { padding-inline: 4px; }
    .choices { max-height: clamp(134px, 100dvh - 455px, 560px); }
    ${Toolbar} { gap: 6px; button { padding-inline: 9px; } }
  }
  @media (max-width: 360px) {
    .tools input[type="search"]:last-child { padding-right: 10px; }
    .tools input[type="search"]::placeholder { font-size: 14px; }
    ${Toolbar} span { width: 100%; }
    ${Toolbar} button { flex: 1; }
  }
  @media (max-height: 500px) and (orientation: landscape) {
    margin-top: 6px;
    padding: 8px 12px;
    > h2, > p { display: none; }
    .tools { margin: 0; }
    .choices { max-height: max(80px, 100dvh - 260px); }
    h3 { padding: 5px 0; }
    ${Toolbar} { margin-top: 6px; padding-top: 6px; }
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
