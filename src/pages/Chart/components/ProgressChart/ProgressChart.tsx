import { useMemo } from "react";
import styled from "styled-components";
import type { ListInterface, MemberInterface } from "../../../../types";
import { boardProgress } from "../../../../utils/boardProgress";
import { useCurrentTime } from "../../../../utils/useCurrentTime";
import { CardIcon } from "../../../../components/CardIcon";
import assistant from "../../../../assets/assistant.svg";
import TaskDistribution, { taskDistribution } from "./TaskDistributionChart";
import OwnerDistribution from "./OwnerDistributionChart";
import TagsDistribution from "./TagDistributionChart";
import DurationChart from "./DurationChart";

const Container = styled.main`
  overflow-y: auto;
  height: calc(100dvh - 70px);
  color: var(--ink);
`;

const Wrapper = styled.div`
  --gap: clamp(14px, 1.5vw, 24px);
  max-width: 1360px;
  margin: auto;
  padding: calc(40px + var(--gap)) var(--gap) 32px;
  display: grid;
  gap: var(--gap);
  grid-template-columns: minmax(286px, 1fr) minmax(0, 1.7fr);
  @media (min-width: 809px) and (max-width: 1010px), (max-width: 700px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const Panel = styled.section`
  min-width: 0;
  padding: clamp(16px, 1.6vw, 24px);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  box-shadow: var(--shadow);
  h2 {
    font-size: 17px;
    font-weight: 650;
    line-height: 1.35;
    letter-spacing: -0.02em;
    margin: 0 0 16px;
    display: flex;
    align-items: center;
    gap: 10px;
  }
  h2 svg { color: var(--accent); flex: none; }
  p { color: var(--muted); font-size: var(--text-small); margin: 0; }
`;

const Metrics = styled.div`
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: 1fr 0.9fr 1.25fr;
  gap: var(--gap);
  h2 { margin-bottom: 10px; font-size: 15px; }
  section:first-child { background: var(--tint); }
  section:first-child p { color: var(--ink); }
  section:first-child b { color: var(--accent); }
  b { display: block; font: bold clamp(30px, 3.2vw, 44px)/1.12 var(--mono); margin-bottom: 8px; }
  img { float: right; width: 54px; image-rendering: pixelated; }
  @media (min-width: 809px) and (max-width: 1010px), (max-width: 700px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    section:last-child { grid-column: 1 / -1; }
  }
  @media (max-width: 510px) {
    gap: 10px;
    section { padding: 14px 12px; }
    h2 { font-size: 14px; gap: 6px; }
    img { display: none; }
  }
`;

const Status = styled(Panel)`
  grid-row: span 2;
`;

interface Props {
  lists: ListInterface[];
  tags: { id: string; colorCode: string; title: string }[];
  members: MemberInterface[];
}

export default function ProgressChart({ lists, tags, members }: Props) {
  const now = useCurrentTime();
  const { total, value, percent } = useMemo(() => boardProgress(lists), [lists]);
  const breakdown = useMemo(() => taskDistribution(lists, now), [lists, now]);
  const overdue = breakdown.overdue.value;

  return (
    <Container aria-label="Project progress">
      <Wrapper>
        <Metrics>
          <Panel>
            <h2><CardIcon name="check" />Completion</h2>
            <img src={assistant} alt="" />
            <b>{percent}%</b>
            <p>{value} of {total} complete</p>
          </Panel>
          <Panel>
            <h2><CardIcon name="todo" />Remaining</h2>
            <b>{total - value}</b>
            <p>{overdue ? `${overdue} overdue` : "No overdue cards"}</p>
          </Panel>
          <Panel>
            <h2><CardIcon name="date" />Project schedule</h2>
            <DurationChart lists={lists} />
          </Panel>
        </Metrics>
        <Status>
          <h2>Task Distribution</h2>
          <TaskDistribution data={breakdown} total={total} />
        </Status>
        <Panel>
          <h2><CardIcon name="owner" />Cards by member</h2>
          <OwnerDistribution lists={lists} members={members} />
        </Panel>
        <Panel>
          <h2><CardIcon name="tag" />Cards by tag</h2>
          <TagsDistribution lists={lists} tags={tags} />
        </Panel>
      </Wrapper>
    </Container>
  );
}
