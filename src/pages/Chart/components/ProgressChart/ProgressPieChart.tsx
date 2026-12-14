import { useMemo } from "react";
import styled from "styled-components";
import { RadialBarChart, PolarAngleAxis, RadialBar } from "recharts";
import { ListInterface } from "../../../../types";

const ErrorText = styled.div`
  width: 460px;
  padding: 20px 30px;
  font-size: 16px;
`;

const CHART_SIZE = {
  width: 460,
  height: 300,
  innerRadius: 110,
  outerRadius: 130,
  startAngle: 90,
  endAngle: -270,
  cornerRadius: 15,
  percentageFontSize: 50,
  percentageMarkX: 275,
  percentageMarkY: 155,
  percentageMarkFontSize: 20,
  detailFontSize: 14,
  detailY: 185,
};

interface Props {
  lists: ListInterface[];
}

const ProgressPieChart: React.FC<Props> = ({ lists }) => {
  const data = useMemo(() => {
    const cards = lists.flatMap(list => list.cards);
    return { name: "Complete", value: cards.filter(card => card.complete).length, total: cards.length };
  }, [lists]);

  if (data.total === 0) {
    return (
      <ErrorText>
        There is no task card with planning time, add planning time to generate
        chart.
      </ErrorText>
    );
  }

  return (
    <RadialBarChart
      width={CHART_SIZE.width}
      height={CHART_SIZE.height}
      data={[data]}
      cx={"50%"}
      cy={"50%"}
      innerRadius={CHART_SIZE.innerRadius}
      outerRadius={CHART_SIZE.outerRadius}
      startAngle={CHART_SIZE.startAngle}
      endAngle={CHART_SIZE.endAngle}
    >
      <PolarAngleAxis
        type="number"
        domain={[0, data.total]}
        angleAxisId={0}
        tick={false}
      />
      <RadialBar
        background
        dataKey="value"
        cornerRadius={CHART_SIZE.cornerRadius}
        fill="#82ca9d"
      />
      <text
        x={CHART_SIZE.width / 2}
        y={CHART_SIZE.height / 2}
        textAnchor="middle"
        dominantBaseline="middle"
        className="progress-label"
        fontSize={CHART_SIZE.percentageFontSize}
        fill="var(--muted)"
      >
        {`${Math.round((data.value / data.total) * 100)}`}
      </text>
      <text
        x={CHART_SIZE.percentageMarkX}
        y={CHART_SIZE.percentageMarkY}
        textAnchor="middle"
        dominantBaseline="middle"
        className="progress-label"
        fontSize={CHART_SIZE.percentageMarkFontSize}
        fill="var(--muted)"
      >
        {"%"}
      </text>
      <text
        x={CHART_SIZE.width / 2}
        y={CHART_SIZE.detailY}
        textAnchor="middle"
        dominantBaseline="middle"
        className="progress-label"
        fontSize={CHART_SIZE.detailFontSize}
        fill="var(--muted)"
      >
        {`${data.value} / ${data.total} Card Complete.`}
      </text>
    </RadialBarChart>
  );
};

export default ProgressPieChart;
