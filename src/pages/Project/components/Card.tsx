import { useNavigate, useParams } from "react-router";
import styled from "styled-components";
import { CardIcon } from "../../../components/CardIcon";
import { CardInterface, MemberInterface } from "../../../types";
import { useCurrentTime } from "../../../utils/useCurrentTime";

interface IsDraggingProps {
  $stripe?: string;
  $isDragging: boolean;
  $draggingUser: string;
}

const Container = styled.div<IsDraggingProps>`
  position: relative;
  z-index: 9;
  width: 100%;
  display: grid;
  gap: 8px;
  margin: 12px 0;
  background-color: var(--surface);
  border-radius: var(--card-radius);
  padding: 16px;
  @media (max-height: 500px) and (orientation: landscape) {
    min-height: 0;
    margin: 4px 0;
    padding: 6px 12px;
  }
  font-size: 16px;
  font-weight: 400;
  line-height: 20px;
  box-shadow: var(--shadow);
  border: 1px solid var(--line);
  &:hover { border-color: var(--edge); }
  &::after {
    content: "";
    position: absolute;
    inset: -1px;
    border-radius: inherit;
    border-left: 4px solid ${p => p.$stripe ?? "transparent"};
    pointer-events: none;
  }
  outline: ${(props) => (props.$isDragging ? "2px solid blue" : "none")};

  &::before {
    content: ${(props) =>
      props.$draggingUser ? `"${props.$draggingUser}"` : ""};
    position: absolute;
    z-index: 10;
    background-color: #3498db;
    padding: 0px 5px;
    border-radius: 5px;
    bottom: -10px;
    right: 10px;
  }
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--muted);
  font-size: var(--text-small);
  &:empty { display: none; }
  svg { flex: none; }
`;

const Title = styled.div`
  flex: 1;
  color: var(--ink);
  font: 600 var(--text-title)/1.45 system-ui, "Microsoft JhengHei", sans-serif;
  overflow-wrap: anywhere;
`;

const Owners = styled.div`
  display: flex;
  padding-right: 5px;
  &:empty { display: none; }
`;

const Avatar = styled.div<{ $photo?: string }>`
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--tint) center / cover;
  background-image: ${p => p.$photo ? `url("${p.$photo}")` : "none"};
  color: var(--accent);
  font-weight: 600;
  margin-right: -5px;
  outline: 2px solid var(--surface);
`;

const Tag = styled.span<{ $color: string }>`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: color-mix(in srgb, ${p => p.$color} 38%, var(--ink));
  font-weight: 600;
`;

const Details = styled(Row)`
  flex-wrap: wrap;
  gap: 4px 8px;
`;

const Summary = styled(Row)`
  margin-left: auto;
  gap: 5px;
`;

interface Props {
  cardInfo: CardInterface;
  tags?: { id: string; colorCode: string; title: string }[];
  members: MemberInterface[];
  draggingCards: { cardID: string; displayName: string }[] | undefined;
}

const Card: React.FC<Props> = ({ cardInfo, tags, members, draggingCards }) => {
  const { time, complete, todo = [] } = cardInfo;
  const now = useCurrentTime();
  const selected = tags?.filter(tag => cardInfo.tagsIDs?.includes(tag.id)) ?? [];
  const owners = cardInfo.owner?.flatMap(id => members.find(member => member.uid === id) ?? []) ?? [];
  const done = todo.filter(item => item.isDone).length;
  const dragging = draggingCards?.find(card => card.cardID === cardInfo.id);
  const navigate = useNavigate();
  const { workspaceID, projectID } = useParams();

  const date = (value: number) => {
    const day = new Date(value);
    return `${day.getMonth() + 1}/${day.getDate()}`;
  };

  return (
    <Container
      $stripe={selected[0]?.colorCode}
      $isDragging={Boolean(dragging)}
      $draggingUser={dragging?.displayName ?? ""}
      onClick={() => {
        navigate(
          `/workspace/${workspaceID}/project/${projectID}/card/${cardInfo.id}`
        );
      }}
    >
      <Row>
        {complete && <span role="img" aria-label="Completed" style={{ color: "var(--accent)" }}><CardIcon name="check" /></span>}
        <Title>{cardInfo.title}</Title>
        <Owners>
          {owners.slice(0, 2).map(owner => (
            <Avatar key={owner.uid} $photo={owner.photoURL} title={owner.displayName}>
              {!owner.photoURL && owner.displayName.charAt(0)}
            </Avatar>
          ))}
          {owners.length > 2 && <Avatar>+{owners.length - 2}</Avatar>}
        </Owners>
      </Row>
      <Details>
        {selected.map(tag => <Tag key={tag.id} $color={tag.colorCode} title={tag.title}>{tag.title}</Tag>)}
        {time?.start !== undefined && time.deadline !== undefined && (
          <span style={{ color: complete ? "var(--accent)" : time.deadline < now ? "var(--error)" : undefined }}>
            {selected.length > 0 && "· "}{date(time.start)} – {date(time.deadline)}
          </span>
        )}
        {(cardInfo.description || todo.length > 0) && (
          <Summary>
            {cardInfo.description && <CardIcon name="description" />}
            {todo.length > 0 && <><CardIcon name="todo" />{done}/{todo.length}</>}
          </Summary>
        )}
      </Details>
    </Container>
  );
};

export default Card;
