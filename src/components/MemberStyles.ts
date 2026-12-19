import styled from "styled-components";

export const MemberPanel = styled.section`
  min-width: 0;
  padding: clamp(16px, 3vw, 30px);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  box-shadow: var(--shadow);
  overflow-wrap: anywhere;
  h2 { font-size: 20px; margin: 0; letter-spacing: -0.025em; }
  p { margin: 0; line-height: 1.55; color: var(--muted); font-size: var(--text-body); }
`;

export const Avatar = styled.span.attrs({ "aria-hidden": true })`
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 50%;
  background: var(--tint);
  color: var(--accent);
  font-size: 16px;
  font-weight: 700;
  html[data-style="pixel"] & { border-radius: var(--control-radius); font-family: var(--mono); }
`;

export const Feedback = styled.div`
  font-size: var(--text-body);
  line-height: 1.5;
  color: var(--accent);
  overflow-wrap: anywhere;
  &[role="alert"] { color: var(--error); }
`;
