import { useMemo } from "react";
import styled from "styled-components";
import type { ListInterface } from "../../../../types";
import { useCurrentTime } from "../../../../utils/useCurrentTime";

const Timeline = styled.div`
  display: grid;
  gap: 10px;
  color: var(--muted);
  font-size: var(--text-small);
  overflow-wrap: anywhere;
  strong { font-size: 22px; color: var(--ink); letter-spacing: -0.03em; }
  time { font-variant-numeric: tabular-nums; }
  progress {
    width: 100%;
    height: 8px;
    appearance: none;
    border: none;
    border-radius: var(--control-radius);
    overflow: hidden;
    background: var(--panel);
  }
  progress::-webkit-progress-bar { background: var(--panel); }
  progress::-webkit-progress-value { background: var(--apricot); }
  progress::-moz-progress-bar { background: var(--apricot); }
`;

function schedule(lists: ListInterface[]) {
  let first = Infinity;
  let last = -Infinity;
  for (const { cards } of lists) {
    for (const { time } of cards) {
      const { start, deadline } = time ?? {};
      if (typeof start !== "number" || typeof deadline !== "number" ||
          !Number.isFinite(new Date(start).getTime()) || !Number.isFinite(new Date(deadline).getTime()) ||
          start >= deadline) continue;
      first = Math.min(first, start);
      last = Math.max(last, deadline);
    }
  }
  return first < last ? { first, last } : null;
}

const date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default function DurationChart({ lists }: { lists: ListInterface[] }) {
  const now = useCurrentTime();
  const range = useMemo(() => schedule(lists), [lists]);
  if (!range) return (
    <Timeline>
      <strong>No schedule</strong>
      Open a card and choose Set date to add a start and deadline.
    </Timeline>
  );

  const { first, last } = range;
  const days = Math.ceil((first - now) / 86_400_000);
  const elapsed = Math.max(0, Math.min(100, Math.floor((now - first) / (last - first) * 100)));
  const label = now < first ? `Starts in ${days} ${days === 1 ? "day" : "days"}`
    : now >= last ? "Schedule ended" : `${elapsed}% elapsed`;

  return (
    <Timeline>
      <strong>{label}</strong>
      <progress aria-label="Schedule elapsed" value={elapsed} max={100} />
      <div>
        <time dateTime={new Date(first).toISOString()}>{date.format(first)}</time>
        {" – "}
        <time dateTime={new Date(last).toISOString()}>{date.format(last)}</time> UTC
      </div>
    </Timeline>
  );
}
