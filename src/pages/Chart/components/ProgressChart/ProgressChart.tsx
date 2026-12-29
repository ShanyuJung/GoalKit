import { useMemo } from "react";
import { Link } from "react-router";
import styled from "styled-components";
import type { ListInterface, MemberInterface } from "../../../../types";
import { boardProgress } from "../../../../utils/boardProgress";
import { useCurrentTime } from "../../../../utils/useCurrentTime";
import { CardIcon } from "../../../../components/CardIcon";
import { PrimaryButton } from "../../../../components/Controls";
import assistant from "../../../../assets/assistant.svg";
import TaskDistribution, { taskDistribution } from "./TaskDistributionChart";
import CardDistribution, { countCards } from "./CardDistribution";
import DurationChart from "./DurationChart";

const Container = styled.main`
  overflow-y: auto;
  height: calc(100dvh - 70px);
  color: var(--ink);
`;

const Wrapper = styled.div<{ $compact?: boolean }>`
  --gap: clamp(14px, 1.5vw, 24px);
  max-width: 1360px;
  margin: auto;
  padding: calc(40px + var(--gap)) var(--gap) 32px;
  @media (max-width: 808px) { padding-top: var(--gap); }
  display: grid;
  gap: var(--gap);
  grid-template-columns: ${p => p.$compact ? "repeat(2, minmax(0, 1fr))" : "minmax(286px, 1fr) minmax(0, 1.7fr)"};
  align-items: start;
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

const Status = styled(Panel)<{ $compact: boolean }>`
  grid-row: ${p => p.$compact ? "auto" : "span 2"};
  align-self: stretch;
  @media (min-width: 1011px), (min-width: 701px) and (max-width: 808px) {
    ${p => p.$compact && `
      grid-column: 1 / -1;
      display: grid;
      grid-template-columns: 1fr 1.7fr;
      align-items: center;
      gap: 0 var(--gap);
      h2 { grid-column: 1 / -1; }
    `}
  }
`;

const Category = styled(Panel)`
  padding-block: 16px;
  h2 { margin-bottom: 10px; }
`;

const EmptyBoard = styled(Panel)`
  grid-column: 1 / -1;
  display: grid;
  justify-items: center;
  gap: 14px;
  text-align: center;
  padding: clamp(28px, 6vw, 72px) 20px;
  img { width: 72px; image-rendering: pixelated; }
  h2 { font-size: 22px; margin: 0; }
  p { max-width: 42ch; line-height: 1.5; font-size: var(--text-body); }
  a { text-decoration: none; min-height: 44px; display: flex; align-items: center; margin-top: 6px; }
`;

interface Props {
  lists: ListInterface[];
  tags: { id: string; colorCode: string; title: string }[];
  members?: MemberInterface[];
  memberError?: boolean;
}

export default function ProgressChart({ lists, tags, members, memberError }: Props) {
  const now = useCurrentTime();
  const { total, value, percent } = useMemo(() => boardProgress(lists), [lists]);
  const breakdown = useMemo(() => taskDistribution(lists, now), [lists, now]);
  const overdue = breakdown.overdue.value;
  const owners = useMemo(() => members && !memberError
    ? countCards(lists, "owner", members.map(member => ({ id: member.uid, name: member.displayName })))
    : undefined, [lists, members, memberError]);
  const labels = useMemo(() => countCards(lists, "tagsIDs",
    tags.map(tag => ({ id: tag.id, name: tag.title }))), [lists, tags]);
  const compact = owners?.missing === total && labels.missing === total;

  if (!total) return (
    <Container aria-label="Project progress">
      <Wrapper>
        <EmptyBoard>
          <img src={assistant} alt="" />
          <h2>No cards yet</h2>
          <p>Add a card to this board to track progress, assignments and tags.</p>
          <PrimaryButton as={Link} to="../.." relative="path">Go to board</PrimaryButton>
        </EmptyBoard>
      </Wrapper>
    </Container>
  );

  return (
    <Container aria-label="Project progress">
      <Wrapper $compact={compact}>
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
        <Status $compact={compact}>
          <h2>Task Distribution</h2>
          <TaskDistribution data={breakdown} total={total} />
        </Status>
        <Category>
          <h2><CardIcon name="owner" />Cards by member</h2>
          {owners ? <CardDistribution kind="member" counts={owners} total={total} /> :
            <p role="status">{memberError ? "Member counts unavailable." : "Loading members…"}</p>}
        </Category>
        <Category>
          <h2><CardIcon name="tag" />Cards by tag</h2>
          <CardDistribution kind="tag" counts={labels} total={total} />
        </Category>
      </Wrapper>
    </Container>
  );
}
