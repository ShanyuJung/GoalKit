import styled from "styled-components";
import { PieChart, Pie, Tooltip } from "recharts";
import type { ListInterface } from "../../../../types";
import ChartTooltip from "./ChartTooltip";

const Ring = styled.div`
  position: relative;
  width: 204px;
  margin: 12px auto 24px;
  > div:last-child {
    pointer-events: none;
    position: absolute;
    inset: 0;
    display: grid;
    place-content: center;
    text-align: center;
    color: var(--muted);
    font-size: var(--text-small);
  }
  b { font: bold 32px var(--mono); color: var(--ink); }
`;

const Legend = styled.ul`
  padding: 0;
  margin: 0;
  li {
    display: grid;
    grid-template-columns: 10px 1fr auto 4ch;
    gap: 10px;
    align-items: center;
    padding: 12px 0;
    font-size: var(--text-body);
  }
  li + li { border-top: 1px solid var(--line); }
  i { width: 10px; height: 10px; border-radius: var(--control-radius); }
  b, span { font-family: var(--mono); text-align: right; }
  span { color: var(--muted); }
`;

export function taskDistribution(lists: ListInterface[], now: number) {
  const data = {
    complete: { name: "Complete", value: 0, fill: "var(--accent)" },
    upcoming: { name: "Upcoming", value: 0, fill: "var(--apricot)" },
    active: { name: "In progress", value: 0, fill: "light-dark(#3672ad, #8ac9fe)" },
    overdue: { name: "Overdue", value: 0, fill: "var(--error)" },
    unplanned: { name: "Without plan", value: 0, fill: "var(--edge)" },
  };
  for (const { cards } of lists) {
    for (const { complete, time } of cards) {
      if (complete) data.complete.value++;
      else if (time?.deadline === undefined || !Number.isFinite(time.deadline)) data.unplanned.value++;
      else if (time.deadline < now) data.overdue.value++;
      else if (time.start !== undefined && time.start > now) data.upcoming.value++;
      else data.active.value++;
    }
  }
  return data;
}

interface Props {
  data: ReturnType<typeof taskDistribution>;
  total: number;
}

export default function TaskDistribution({ data, total }: Props) {
  if (!total) return <p>Add a card to the board to see task status.</p>;
  const categories = Object.values(data);
  return (
    <>
      <Ring>
        <PieChart width={204} height={204}>
          <Pie data={categories.filter(item => item.value)} dataKey="value" nameKey="name"
            innerRadius={71} outerRadius={99} startAngle={90} endAngle={-270}
            stroke="var(--surface)" strokeWidth={2} isAnimationActive={false} />
          <Tooltip content={ChartTooltip} isAnimationActive={false} position={{ x: 40, y: 71 }}
            wrapperStyle={{ zIndex: 1, width: 124, textAlign: "center" }} />
        </PieChart>
        <div><b>{total}</b>{total === 1 ? "card" : "cards"}</div>
      </Ring>
      <Legend aria-label="Card status">
        {categories.map(item => (
          <li key={item.name}>
            <i style={{ background: item.fill }} />{item.name}
            <b>{item.value}</b>
            <span>{Math.round(item.value / total * 100)}%</span>
          </li>
        ))}
      </Legend>
    </>
  );
}
