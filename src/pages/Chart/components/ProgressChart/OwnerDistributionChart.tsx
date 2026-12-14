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
import { ListInterface, MemberInterface } from "../../../../types";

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
  members: MemberInterface[];
}

const OwnerDistribution: React.FC<Props> = ({ width = 460, lists, members }) => {
  const ownerData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const list of lists) {
      for (const card of list.cards) {
        for (const id of card.owner ?? []) {
          if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
        }
      }
    }
    return members.map(member => ({ name: member.displayName, total: counts.get(member.uid) ?? 0, id: member.uid }));
  }, [lists, members]);
  const barChartWidth = width * Math.max(1, members.length / CHART_SIZE.baseNumber);

  const tickFormatter = (value: string) => {
    const limit = CHART_SIZE.maxCharacter; // put your maximum character
    if (value.length < limit) return value;
    return `${value.substring(0, limit)}...`;
  };

  if (ownerData.length == 0) {
    return <ErrorText>Members are not found.</ErrorText>;
  }

  return (
    <BarChart
      width={barChartWidth}
      height={CHART_SIZE.height}
      data={ownerData}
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
      <Bar dataKey="total" fill="#8884d8" barSize={CHART_SIZE.barSize} />
    </BarChart>
  );
};

export default OwnerDistribution;
