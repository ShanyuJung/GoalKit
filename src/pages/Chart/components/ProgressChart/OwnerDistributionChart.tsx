import { useMemo } from "react";
import type { ListInterface, MemberInterface } from "../../../../types";
import DistributionBars from "./DistributionBars";

interface Props {
  lists: ListInterface[];
  members: MemberInterface[];
}

export default function OwnerDistribution({ lists, members }: Props) {
  const data = useMemo(() => {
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

  return data.length ? <DistributionBars data={data} label="Member card counts" color="var(--accent)" />
    : <p>No members to show.</p>;
}
