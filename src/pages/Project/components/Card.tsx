import { memo } from "react";
import styled from "styled-components";
import { CardIcon } from "../../../components/CardIcon";
import { CardInterface, MemberInterface } from "../../../types";
import { useCurrentTime } from "../../../utils/useCurrentTime";
import { isScheduleDate, scheduleRange, utcDateTime } from "../../../utils/scheduleDates";
import { PriorityBadge } from "./Priority";

const Container = styled.div<{ $complete: boolean }>`
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  margin: 12px 0;
  padding: 16px;
  border-radius: var(--card-radius);
  background: ${p => p.$complete ? "color-mix(in srgb, var(--surface) 74%, var(--panel))" : "var(--surface)"};
  color: var(--muted);
  font-size: var(--text-small);
  line-height: 1.45;
  box-shadow: var(--shadow);
  border: 1px solid var(--line);
  cursor: inherit;
  &:hover { border-color: var(--accent); }
  [data-is-dragging="true"] > & {
    cursor: grabbing;
    outline: 2px solid var(--accent);
    box-shadow: 0 14px 32px #091b3240;
  }
  @media (max-height: 500px) and (orientation: landscape) {
    margin: 4px 0;
    padding: 6px 12px;
    gap: 4px;
  }
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  &:empty { display: none; }
  svg { flex: none; }
`;

const Title = styled.div<{ $complete: boolean }>`
  flex: 1;
  color: ${p => p.$complete ? "var(--muted)" : "var(--ink)"};
  text-decoration: ${p => p.$complete ? "line-through" : "none"};
  font: 650 var(--text-title)/1.45 system-ui, "Microsoft JhengHei", sans-serif;
  overflow-wrap: anywhere;
`;

const Check = styled.span`
  color: var(--on-accent);
  background: var(--accent);
  display: grid;
  padding: 2px;
  border-radius: var(--control-radius);
`;

const Owners = styled(Row)`
  flex: none;
  gap: 0;
  padding-right: 5px;
`;

const Avatar = styled.span<{ $photo?: string }>`
  display: grid;
  place-items: center;
  min-width: 28px;
  height: 28px;
  padding-inline: 4px;
  border-radius: 50%;
  background: var(--tint) center / cover;
  background-image: ${p => p.$photo ? `url("${p.$photo}")` : "none"};
  color: var(--accent);
  font-weight: 650;
  margin-right: -5px;
  outline: 2px solid var(--surface);
  html[data-style="pixel"] & { border-radius: 2px; }
`;

const Tags = styled(Row)`
  flex-wrap: wrap;
`;

const Tag = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-radius: var(--control-radius);
  background: color-mix(in srgb, var(--tag) 20%, var(--surface));
  color: var(--ink);
  font-weight: 600;
  font-size: 12px;
  padding: 3px 9px;
  &::before {
    content: "";
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-right: 6px;
    border-radius: inherit;
    background: var(--tag);
    box-shadow: inset 0 0 0 1px #17273320;
  }
`;

const Details = styled(Row)`
  flex-wrap: wrap;
  gap: 8px;
  border-top: 1px solid color-mix(in srgb, var(--line) 65%, transparent);
  padding-top: 10px;
  @media (max-height: 500px) and (orientation: landscape) {
    border: 0;
    padding: 0;
  }
`;

const Dates = styled(Row)<{ $late: boolean; $soon: boolean }>`
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
  color: ${p => p.$late ? "var(--error)" : p.$soon ? "var(--apricot)" : "var(--muted)"};
  strong {
    background: color-mix(in srgb, currentColor 8%, transparent);
    padding: 2px 6px;
    border-radius: var(--control-radius);
    font-size: 12px;
  }
`;

const Summary = styled(Row)`
  margin-left: auto;
  font-variant-numeric: tabular-nums;
`;

const Track = styled.span`
  background: color-mix(in srgb, var(--ink) 18%, var(--surface));
  border-radius: var(--control-radius);
  overflow: hidden;
  width: 50px;
  height: 6px;
  span { display: block; height: 100%; background: var(--accent); }
  html[data-style="pixel"] & { mask: repeating-linear-gradient(90deg, black 0 8px, transparent 8px 10px); }
`;

const Moving = styled.span`
  position: absolute;
  bottom: -10px;
  right: 10px;
  max-width: 90%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  background: var(--accent);
  color: var(--on-accent);
  padding: 2px 8px;
  border-radius: var(--control-radius);
`;

interface Props {
  cardInfo: CardInterface;
  commentCount?: number;
  tags?: { id: string; colorCode: string; title: string }[];
  members: MemberInterface[];
  draggingCards: { cardID: string; displayName: string }[] | undefined;
}

const Card: React.FC<Props> = ({ cardInfo, tags, members, draggingCards, commentCount }) => {
  const { time, complete, todo = [] } = cardInfo;
  const now = useCurrentTime();
  const selected = tags?.filter(tag => cardInfo.tagsIDs?.includes(tag.id)) ?? [];
  const owners = cardInfo.owner?.flatMap(id => members.find(member => member.uid === id) ?? []) ?? [];
  const done = todo.filter(item => item.isDone).length;
  const dragging = draggingCards?.find(card => card.cardID === cardInfo.id);

  const deadline = isScheduleDate(time?.deadline) ? time.deadline : undefined;
  const late = !complete && deadline !== undefined && deadline < now;
  const soon = !complete && !late && deadline !== undefined && deadline - now <= 24 * 60 * 60 * 1000;

  return (
    <Container $complete={!!complete}>
      <Tags>
        <PriorityBadge level={cardInfo.priority} />
        {selected.map(tag => (
          <Tag key={tag.id} style={{ "--tag": tag.colorCode } as React.CSSProperties} title={tag.title}>
            {tag.title}
          </Tag>
        ))}
      </Tags>
      <Row>
        {complete && <Check role="img" aria-label="Completed"><CardIcon name="check" /></Check>}
        <Title $complete={!!complete}>{cardInfo.title}</Title>
        <Owners>
          {owners.slice(0, 2).map(owner => (
            <Avatar key={owner.uid} $photo={owner.photoURL} title={owner.displayName} aria-label={owner.displayName}>
              {!owner.photoURL && owner.displayName.charAt(0)}
            </Avatar>
          ))}
          {owners.length > 2 && <Avatar title={owners.slice(2).map(owner => owner.displayName).join(", ")}>+{owners.length - 2}</Avatar>}
        </Owners>
      </Row>
      <Details>
        {deadline !== undefined && (
          <Dates $late={late} $soon={soon} title={`Due ${utcDateTime.format(deadline)} UTC`}>
            <CardIcon name="date" />
            <span>{scheduleRange(time?.start, deadline, now)}</span>
            {(late || soon) && <strong>{late ? "Overdue" : "Due soon"}</strong>}
          </Dates>
        )}
        {cardInfo.description && <Row role="img" aria-label="Has description"><CardIcon name="description" /></Row>}
        {!!commentCount && (
          <Row role="img" aria-label={`${commentCount} comment${commentCount === 1 ? "" : "s"}`}>
            <CardIcon name="comment" />{commentCount}
          </Row>
        )}
        {todo.length > 0 && (
          <Summary>
            <CardIcon name="todo" />
            <span>{done}/{todo.length}</span>
            <Track role="progressbar" aria-label="Checklist" aria-valuemin={0} aria-valuenow={done} aria-valuemax={todo.length}>
              <span style={{ width: `${done / todo.length * 100}%` }} />
            </Track>
          </Summary>
        )}
      </Details>
      {dragging && <Moving>{dragging.displayName}</Moving>}
    </Container>
  );
};

export default memo(Card);
