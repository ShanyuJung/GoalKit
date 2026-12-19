import { Link } from "react-router";
import styled from "styled-components";
import { CardIcon } from "../../../components/CardIcon";
import type { RecentLink } from "../../../utils/recentVisits";

const Section = styled.section`
  h2 { justify-content: space-between; }
  button {
    padding: 8px;
    margin: -8px -8px -8px 0;
    font: 600 var(--text-small) system-ui, sans-serif;
    color: var(--muted);
    border: none;
    background: transparent;
    cursor: pointer;
    border-radius: var(--control-radius);
    &:hover { background: var(--panel); color: var(--ink); }
  }
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 226px), 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li { min-width: 0; }
  a {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 3px 12px;
    padding: 12px 16px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    text-decoration: none;
    border-radius: var(--card-radius);
    box-shadow: var(--shadow);
    &:hover, &:focus-visible { border-color: var(--accent); }
  }
  svg, i { grid-row: 1 / 3; color: var(--accent); }
  svg { padding: 9px; width: 36px; height: 36px; background: var(--tint); border-radius: var(--control-radius); }
  i { grid-column: 3; font-style: normal; }
  small, strong { grid-column: 2; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  small { font-size: var(--text-small); color: var(--muted); }
  strong { font-size: var(--text-title); font-weight: 650; }
  @media (orientation: landscape) and (min-width: 680px) and (max-width: 808px) {
    ul { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    a { padding: 10px; column-gap: 8px; }
    svg { width: 30px; height: 30px; padding: 6px; }
    strong { font-size: var(--text-body); }
  }
`;

export default function RecentVisits({ links, onClear }: { links: RecentLink[]; onClear: () => void }) {
  return (
    <Section aria-label="Recently viewed">
      <h2>Recently viewed
        <button type="button" aria-label="Clear recently viewed" onClick={onClear}>Clear</button>
      </h2>
      <ul>
        {links.map(link => (
          <li key={link.path}>
            <Link to={link.path} title={`${link.context} · ${link.title}`}>
              <CardIcon name="todo" />
              <small>{link.context}</small>
              <strong>{link.title}</strong>
              <i aria-hidden="true">→</i>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
