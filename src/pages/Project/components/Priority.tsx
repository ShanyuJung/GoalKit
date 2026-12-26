import styled from "styled-components";
import { cardPriorities, type CardPriority } from "../../../types";
import { isCardPriority } from "../cardFields";

const labels = { none: "No priority", low: "Low", medium: "Medium", high: "High" };
const colors = { none: "var(--muted)", low: "var(--accent)", medium: "var(--apricot)", high: "var(--error)" };

function Signal({ level }: { level: CardPriority }) {
  const strength = cardPriorities.indexOf(level);
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill={colors[level]}>
      {[1, 2, 3].map(bar => (
        <rect key={bar} x={bar * 5 - 4} y={14 - bar * 4} width="3" height={bar * 4}
          opacity={bar <= strength ? 1 : 0.24} />
      ))}
    </svg>
  );
}

const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: var(--control-radius);
  background: color-mix(in srgb, var(--priority-color) 12%, var(--surface));
  color: var(--ink);
  font-size: 12px;
  font-weight: 650;
`;

export function PriorityLabel({ level }: { level: CardPriority }) {
  return <><Signal level={level} />{labels[level]}{level !== "none" && " priority"}</>;
}

export function PriorityBadge({ level }: { level?: CardPriority }) {
  if (!isCardPriority(level) || level === "none") return null;
  return (
    <Badge style={{ "--priority-color": colors[level] } as React.CSSProperties}>
      <PriorityLabel level={level} />
    </Badge>
  );
}

const Field = styled.label`
  display: grid;
  align-items: center;
  gap: 6px;
  color: var(--muted);
  font-size: var(--text-small);
  font-weight: 600;
  svg, select { grid-area: 2 / 1; }
  svg { z-index: 1; margin-left: 12px; pointer-events: none; }
  select {
    width: 100%;
    min-width: 0;
    padding: 8px 8px 8px 36px;
    border-radius: var(--control-radius);
    border: 1px solid var(--edge);
    background: var(--surface);
    color: var(--ink);
    font-size: var(--text-body);
    cursor: pointer;
  }
  select:hover { border-color: var(--accent); }
`;

type Props =
  | { filter: true; value: CardPriority | "all"; onChange: (value: CardPriority | "all") => void }
  | { filter?: false; value?: CardPriority; onChange: (value: CardPriority) => void };

export function PrioritySelect(props: Props) {
  const level = isCardPriority(props.value) ? props.value : "none";
  return (
    <Field>
      Priority
      <Signal level={level} />
      <select value={props.filter ? props.value : level} onChange={event => {
        const value = event.currentTarget.value;
        if (isCardPriority(value)) props.onChange(value);
        else if (props.filter && value === "all") props.onChange(value);
      }}>
        {props.filter && <option value="all">All priorities</option>}
        {cardPriorities.map(id => <option key={id} value={id}>{labels[id]}</option>)}
      </select>
    </Field>
  );
}
