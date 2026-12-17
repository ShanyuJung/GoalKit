import styled from "styled-components";

export const Panel = styled.nav<{ $expanded: boolean; $compact: boolean }>`
  position: fixed;
  inset: 70px auto ${p => p.$expanded ? "50px" : "0"} 0;
  z-index: 15;
  width: ${p => !p.$expanded ? "var(--sidebar-collapsed)" : p.$compact ? "80px" : "260px"};
  background: var(--panel);
  box-shadow: inset -1px 0 var(--line);
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 12px;
  > * { flex-shrink: 0; }

  @media (min-width: 809px) {
    ${p => !p.$expanded && "&& > * { display: none; }"}
    ${p => p.$compact && `
      h2 { display: none; }
      a, button { justify-content: center; padding: 0; }
      span {
        display: none;
        position: fixed;
        left: 88px;
        padding: 7px 10px;
        border-radius: 6px;
        font-size: 13px;
        white-space: nowrap;
        color: var(--surface);
        background: var(--ink);
        pointer-events: none;
      }
      a:is(:hover, :focus-visible) span { display: block; }
    `}
  }
  @media (max-width: 808px) {
    bottom: 0;
    width: min(280px, calc(100vw - 40px));
    display: ${p => p.$expanded ? "none" : "flex"};
    box-shadow: 8px 0 24px #101a2426;
  }
`;

export const Shade = styled.div`
  display: none;
  @media (max-width: 808px) {
    display: block;
    position: fixed;
    inset: 70px 0 0;
    z-index: 14;
    background: #101a2466;
  }
`;

export const Group = styled.h2`
  margin: 10px 14px 8px;
  font: 600 12px/18px var(--mono);
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: var(--muted);
  display: flex;
  align-items: center;
  gap: 10px;
  &::after {
    content: "";
    flex: 1;
    height: 2px;
    background: repeating-linear-gradient(to right, var(--line) 0 2px, transparent 2px 6px);
  }
`;

export const Item = styled.button`
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 46px;
  padding: 0 16px;
  border: 0;
  border-radius: var(--control-radius);
  text-decoration: none;
  color: var(--ink);
  background: transparent;
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  svg { color: var(--muted); }
  &:hover { background: var(--surface); }
  &:hover svg { color: var(--accent); }
  &[data-icon="back"] {
    color: var(--muted);
    font-size: 14px;
    background: var(--surface);
    box-shadow: inset 0 0 0 1px var(--line);
    margin-bottom: 8px;
    &:hover { color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
  }
  &[data-icon="logout"] {
    margin-top: auto;
    color: var(--muted);
    &:hover, &:hover svg { color: var(--error); }
  }
  &[aria-current], &[aria-pressed="true"] {
    color: var(--on-accent);
    background: var(--accent);
    box-shadow: var(--shadow);
    svg { color: inherit; }
    &:hover { background: var(--accent-hover); }
  }
`;
