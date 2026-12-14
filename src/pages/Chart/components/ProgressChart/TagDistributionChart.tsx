import { useMemo } from "react";
import styled from "styled-components";
import {
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Bar,
} from "recharts";
import { ListInterface } from "../../../../types";

const ErrorText = styled.div`
  width: 100%;
  padding: 20px 30px;
  font-size: 16px;
`;

const CHART_SIZE = {
  height: 300,
  barSize: 20,
  maxCharacter: 20,
  baseNumber: 5,
  fontSize: 12,
};

interface Props {
  width?: number;
  lists: ListInterface[];
  tags: { id: string; colorCode: string; title: string }[];
}

const TagsDistribution: React.FC<Props> = ({ width = 460, lists, tags }) => {
  const tagsData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const list of lists) {
      for (const card of list.cards) {
        for (const id of card.tagsIDs ?? []) {
          if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
        }
      }
    }
    return tags.map(tag => ({ name: tag.title, total: counts.get(tag.id) ?? 0, id: tag.id }));
  }, [lists, tags]);
  const barChartWidth = width * Math.max(1, tags.length / CHART_SIZE.baseNumber);

  const tickFormatter = (value: string) => {
    const limit = CHART_SIZE.maxCharacter; // put your maximum character
    if (value.length < limit) return value;
    return `${value.substring(0, limit)}...`;
  };

  if (tagsData.length == 0) {
    return (
      <ErrorText>
        There is no tag in this project, add new tag to generate chart.
      </ErrorText>
    );
  }

  return (
    <BarChart
      width={barChartWidth}
      height={CHART_SIZE.height}
      data={tagsData}
      margin={{
        top: 5,
        right: 30,
        left: 20,
        bottom: 5,
      }}
    >
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis
        stroke="var(--muted)"
        dataKey="name"
        fontSize={CHART_SIZE.fontSize}
        tickFormatter={tickFormatter}
      />
      <YAxis stroke="var(--muted)" allowDecimals={false} />
      <Tooltip />
      <Legend />
      <Bar dataKey="total" fill="#82ca9d" barSize={CHART_SIZE.barSize} />
    </BarChart>
  );
};

export default TagsDistribution;
