import { useLayoutEffect, useRef, useState } from "react";
import { BarChart, Bar, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import styled from "styled-components";
import ChartTooltip from "./ChartTooltip";

const Scroll = styled.div`
  overflow-x: auto;
  overscroll-behavior-x: contain;
  padding-bottom: 6px;
  .recharts-wrapper:focus-visible { outline-offset: -3px; }
`;

const Plot = styled.div`
  position: relative;
  > .recharts-tooltip-wrapper {
    position: absolute;
    pointer-events: none;
    top: 8px;
    left: 50%;
    transform: translateX(-50%);
    width: max-content;
  }
`;

const Labels = styled.ul`
  margin: 0;
  padding: 0;
  display: flex;
  list-style: none;
  font-size: var(--text-small);
  line-height: 1.4;
  li {
    flex: 1 1 0;
    min-width: 0;
    text-align: center;
    overflow-wrap: anywhere;
    padding: 10px 6px 0;
    border-top: 1px solid var(--line);
  }
  b { font: bold 14px var(--mono); display: block; margin-bottom: 4px; }
`;

interface Props {
  label: string;
  data: { id: string; name: string; total: number }[];
  color: string;
}

export default function DistributionBars({ label, data, color }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(460);
  const [plot, setPlot] = useState<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setAvailable(Math.floor(entry.contentRect.width));
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  // Keep the HTML labels aligned with equal-width chart columns, even after resizing.
  const width = Math.max(available, Math.ceil(data.length * Math.max(88, available / 5)));
  return (
    <Plot ref={setPlot}>
      <Scroll ref={viewportRef} role="region" aria-label={label} tabIndex={width > available ? 0 : undefined}>
        <BarChart width={width} height={132} data={data} margin={{ left: 0, top: 8, right: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 4" />
          <XAxis dataKey="name" hide />
          <YAxis hide allowDecimals={false} />
          <Tooltip content={ChartTooltip} cursor={{ fill: "var(--panel)" }} isAnimationActive={false}
            portal={width > available ? plot : undefined} />
          <Bar dataKey="total" fill={color} maxBarSize={42} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
        <Labels style={{ width }}>
          {data.map(item => (
            <li key={item.id}><b>{item.total}</b>{item.name}</li>
          ))}
        </Labels>
      </Scroll>
    </Plot>
  );
}
