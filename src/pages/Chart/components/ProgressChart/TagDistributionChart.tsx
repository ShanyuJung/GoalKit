import { useMemo } from "react";
import type { ListInterface } from "../../../../types";
import DistributionBars from "./DistributionBars";

interface Props {
  lists: ListInterface[];
  tags: { id: string; colorCode: string; title: string }[];
}

export default function TagsDistribution({ lists, tags }: Props) {
  const data = useMemo(() => {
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

  return data.length ? <DistributionBars data={data} label="Tag card counts" color="var(--apricot)" />
    : <p>Add a tag to a card to see its count here.</p>;
}
