import styled from "styled-components";
import { Avatar } from "../../../components/MemberStyles";
import type { ChatMessage } from "../useChatMessages";

const Row = styled.div<{ $mine: boolean }>`
  display: flex;
  flex-direction: ${p => p.$mine ? "row-reverse" : "row"};
  align-items: flex-end;
  gap: 8px;
  margin: 16px 0;
  ${Avatar} { width: 32px; height: 32px; font-size: 14px; background: var(--surface); }
  > div { min-width: 0; max-width: 83%; }
  header {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    justify-content: ${p => p.$mine ? "flex-end" : "flex-start"};
    gap: 3px 8px;
    margin-bottom: 5px;
    font-size: var(--text-small);
    overflow-wrap: anywhere;
  }
  time { color: var(--muted); font-size: 12px; }
  p {
    margin: 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    padding: 10px 14px;
    font-size: var(--text-body);
    line-height: 1.5;
    border-radius: var(--card-radius);
    background: ${p => p.$mine ? "var(--accent)" : "var(--surface)"};
    color: ${p => p.$mine ? "var(--on-accent)" : "var(--ink)"};
    border-bottom-${p => p.$mine ? "right" : "left"}-radius: 2px;
  }
`;

const format = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default function Message({ item, name, mine }: { item: ChatMessage; name: string; mine: boolean }) {
  const date = item.time?.toDate();
  return (
    <Row $mine={mine}>
      {!mine && <Avatar>{Array.from(name)[0]}</Avatar>}
      <div>
        <header>
          <strong>{mine ? "You" : name}</strong>
          {date && <time dateTime={date.toISOString()} title={date.toLocaleString()}>{format.format(date)}</time>}
        </header>
        <p>{item.message}</p>
      </div>
    </Row>
  );
}
