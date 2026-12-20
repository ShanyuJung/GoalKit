import styled from "styled-components";
import type { TooltipContentProps } from "recharts";

const Hint = styled.div`
  border: 1px solid var(--edge);
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow);
  padding: 8px 12px;
  border-radius: var(--control-radius);
  font-size: var(--text-small);
  max-width: 176px;
  min-height: 62px;
  display: grid;
  align-content: center;
  overflow-wrap: anywhere;
  strong { display: block; color: var(--accent); font-family: var(--mono); margin-top: 2px; }
`;

export default function ChartTooltip({ active, payload }: Pick<TooltipContentProps<number, string>, "active" | "payload">) {
  const item = payload[0];
  if (!active || !item) return null;
  return (
    <Hint role="tooltip">
      {item.payload.name}
      <strong>{item.value} {item.value === 1 ? "card" : "cards"}</strong>
    </Hint>
  );
}
