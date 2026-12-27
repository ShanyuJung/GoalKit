import styled from "styled-components";
import type { ListInterface } from "../../../../types";
import DistributionBars from "./DistributionBars";

type Group = { id: string; name: string };

export function countCards(lists: ListInterface[], field: "owner" | "tagsIDs", groups: Group[]) {
  const counts = new Map(groups.map(({ id, name }) => [id, { id, name, total: 0 }]));
  let missing = 0;
  for (const { cards } of lists) {
    for (const card of cards) {
      let matched = false;
      // 只計入現有成員或標籤，同張卡片的重複 ID 只計一次。
      for (const id of new Set(card[field])) {
        const group = counts.get(id);
        if (group) {
          group.total++;
          matched = true;
        }
      }
      if (!matched) missing++;
    }
  }
  return { data: [...counts.values()], missing };
}

const Missing = styled.div`
  display: grid;
  gap: 8px;
  background: var(--panel);
  border-radius: var(--control-radius);
  padding: 16px;
  strong { font-size: var(--text-title); }
  b { font: bold 24px var(--mono); color: var(--accent); }
  p { line-height: 1.5; }
`;

const Summary = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
  font-size: var(--text-small);
  margin-bottom: 6px;
  b { font-variant-numeric: tabular-nums; }
  strong {
    margin-left: auto;
    background: var(--panel);
    padding: 4px 8px;
    border-radius: var(--control-radius);
  }
  p { width: 100%; line-height: 1.45; }
`;

interface Props {
  kind: "member" | "tag";
  counts: ReturnType<typeof countCards>;
  total: number;
}

export default function CardDistribution({ kind, counts: { data, missing }, total }: Props) {
  const member = kind === "member";
  const absent = member ? "unassigned" : "untagged";
  if (missing === total) {
    return (
      <Missing>
        <strong><b>{missing}</b> {absent} {missing === 1 ? "card" : "cards"}</strong>
        <p>{member ? "Open a card and choose Owner to assign it." : "Open a card and choose Tags to categorize it."}</p>
      </Missing>
    );
  }

  return (
    <>
      <Summary>
        <span><b>{total - missing} of {total}</b> {member ? "assigned" : "tagged"}</span>
        <strong>{missing} {absent}</strong>
        <p>Each card counts once per {member ? "assigned member" : "tag"}. Bar totals can exceed the card count.</p>
      </Summary>
      <DistributionBars data={data} label={member ? "Member card counts" : "Tag card counts"}
        color={member ? "var(--accent)" : "var(--apricot)"} />
    </>
  );
}
