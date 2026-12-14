import { useMemo, useState } from "react";
import styled from "styled-components";
import produce from "immer";
import { PieChart, Pie, Sector, type PieSectorShapeProps } from "recharts";
import { ListInterface } from "../../../../types";
import { useCurrentTime } from "../../../../utils/useCurrentTime";

const ErrorText = styled.div`
  width: 100%;
  padding: 20px 30px;
  font-size: 16px;
`;

const DUMMY_DATA = [
  { name: "Complete", value: 0, total: 0, fill: "#00C49F" },
  { name: "In Progress", value: 0, total: 0, fill: "#FFBB28" },
  { name: "Over Time", value: 0, total: 0, fill: "#FF8042" },
  { name: "Without Plan", value: 0, total: 0, fill: "#999" },
];

const CHART_SIZE = {
  height: 300,
  innerRadius: 60,
  outerRadius: 100,
};

const renderActiveShape = (props: PieSectorShapeProps) => {
  const RADIAN = Math.PI / 180;
  const {
    cx,
    cy,
    midAngle = 0,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    fill,
    name,
    percent = 0,
    value,
  } = props;
  if (cx < 230) {
    return (
      <g>
        <Sector cx={cx} cy={cy} innerRadius={innerRadius} outerRadius={outerRadius}
          startAngle={startAngle} endAngle={endAngle} fill={fill} />
        <text x={cx} y={cy - 14} textAnchor="middle" fill="var(--ink)" fontSize={14}>{name}</text>
        <text x={cx} y={cy + 6} textAnchor="middle" fill="var(--ink)" fontSize={14}>{value} Card</text>
        <text x={cx} y={cy + 26} textAnchor="middle" fill="var(--muted)" fontSize={13}>
          {(percent * 100).toFixed(2)}%
        </text>
      </g>
    );
  }
  const sin = Math.sin(-RADIAN * midAngle);
  const cos = Math.cos(-RADIAN * midAngle);
  const sx = cx + (outerRadius + 10) * cos;
  const sy = cy + (outerRadius + 10) * sin;
  const mx = cx + (outerRadius + 30) * cos;
  const my = cy + (outerRadius + 30) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 22;
  const ey = my;
  const textAnchor = cos >= 0 ? "start" : "end";

  return (
    <g>
      <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill}>
        {name}
      </text>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 5}
        outerRadius={outerRadius + 8}
        fill={fill}
      />
      <path
        d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`}
        stroke={fill}
        fill="none"
      />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        textAnchor={textAnchor}
        fill="var(--ink)"
      >{`${value} Card`}</text>
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 12}
        y={ey}
        dy={18}
        textAnchor={textAnchor}
        fill="var(--muted)"
      >
        {`(${(percent * 100).toFixed(2)}%)`}
      </text>
    </g>
  );
};

interface Props {
  width?: number;
  lists: ListInterface[];
}

const TaskDistribution: React.FC<Props> = ({ width = 460, lists }) => {
  const now = useCurrentTime();
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const data = useMemo(() =>
    produce(DUMMY_DATA, (draftState) => {
      lists.forEach((list) => {
        list.cards.forEach((card) => {
          if (card.complete) {
            draftState[0].value += 1;
          } else if (
            !card.complete &&
            card.time?.deadline &&
            card.time?.deadline > now
          ) {
            draftState[1].value += 1;
          } else if (
            !card.complete &&
            card.time?.deadline &&
            card.time?.deadline < now
          ) {
            draftState[2].value += 1;
          } else {
            draftState[3].value += 1;
          }
          draftState.forEach((item) => {
            item.total += 1;
          });
        });
      });
    }), [lists, now]);

  if (data[0].total === 0) {
    return (
      <ErrorText>
        There is no task card with planning time, add planning time to generate
        chart.
      </ErrorText>
    );
  }

  return (
    <PieChart width={width} height={CHART_SIZE.height}>
      <Pie
        shape={(sector) => sector.index === activeIndex ? renderActiveShape(sector) : <Sector {...sector} />}
        data={data}
        cx="50%"
        cy="50%"
        innerRadius={CHART_SIZE.innerRadius}
        outerRadius={CHART_SIZE.outerRadius}
        fill="#8884d8"
        dataKey="value"
        onMouseEnter={(_, index) => setActiveIndex(index)}
      />
    </PieChart>
  );
};

export default TaskDistribution;
