import { useLayoutEffect, useRef, useState } from "react";
import ProgressPieChart from "./ProgressPieChart";
import TaskDistribution from "./TaskDistributionChart";
import OwnerDistribution from "./OwnerDistributionChart";
import TagsDistribution from "./TagDistributionChart";
import DurationChart from "./DurationChart";
import styled from "styled-components";
import { ListInterface, MemberInterface } from "../../../../types";

const Container = styled.div`
  overflow: auto;
  height: calc(100dvh - 70px);
`;

const Wrapper = styled.div`
  max-width: 1540px;
  margin: auto;
  @media (max-width: 520px) { padding-inline: 12px; }
  padding: 20px;
  padding-top: 60px;
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  justify-content: center;
`;

const ChartWrapper = styled.div`
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  border-radius: var(--card-radius);
  width: min(462px, 100%);
  overflow-x: auto;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  background-color: var(--surface);
`;

const ChartTitle = styled.div`
  padding: 10px 20px;
  font-size: 18px;
  font-weight: 600;
  text-align: center;
`;

interface Props {
  lists: ListInterface[];
  tags: { id: string; colorCode: string; title: string }[];
  members: MemberInterface[];
}

const ProgressChart: React.FC<Props> = ({ lists, tags, members }) => {
  const firstChartRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(460);

  useLayoutEffect(() => {
    const tile = firstChartRef.current;
    if (!tile) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(tile);
    return () => observer.disconnect();
  }, []);

  return (
    <Container>
      <Wrapper>
        <ChartWrapper ref={firstChartRef}>
          <ChartTitle>Current Progress</ChartTitle>
          <ProgressPieChart width={width} lists={lists} />
        </ChartWrapper>
        <ChartWrapper>
          <ChartTitle>Project Duration</ChartTitle>
          <DurationChart width={width} lists={lists} />
        </ChartWrapper>
        <ChartWrapper>
          <ChartTitle>Task Distribution</ChartTitle>
          <TaskDistribution width={width} lists={lists} />
        </ChartWrapper>
        <ChartWrapper>
          <ChartTitle>Task Owner Distribution</ChartTitle>
          <OwnerDistribution width={width} lists={lists} members={members} />
        </ChartWrapper>
        <ChartWrapper>
          <ChartTitle>Tags Distribution</ChartTitle>
          <TagsDistribution width={width} lists={lists} tags={tags} />
        </ChartWrapper>
      </Wrapper>
    </Container>
  );
};

export default ProgressChart;
