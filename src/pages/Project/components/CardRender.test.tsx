import { Profiler } from "react";
import { render } from "@testing-library/react";
import Card from "./Card";
import { useCurrentTime } from "../../../utils/useCurrentTime";
import type { CardInterface, MemberInterface } from "../../../types";

vi.mock("../../../utils/useCurrentTime", () => ({ useCurrentTime: vi.fn(() => 0) }));

test("保留卡片參照後，400 張卡片中只有異動的卡片需要重新渲染", () => {
  const cards = Array.from({ length: 400 }, (_, id) => ({ id: String(id), title: String(id) }));
  const members: MemberInterface[] = [];
  const durations: number[] = [];
  const board = (items: CardInterface[]) => (
    <Profiler id="cards" onRender={(_, phase, duration) => {
      if (phase === "update") durations.push(duration);
    }}>
      {items.map(card => (
        <Card key={card.id} cardInfo={card} members={members} draggingCards={undefined} />
      ))}
    </Profiler>
  );
  const { rerender } = render(board(cards));
  const copies = cards.map(card => ({ ...card }));
  copies[0].title = "First edit";
  vi.mocked(useCurrentTime).mockClear();
  rerender(board(copies));
  expect(useCurrentTime).toHaveBeenCalledTimes(400);
  const updated = [...copies];
  updated[0] = { ...updated[0], title: "Second edit" };
  vi.mocked(useCurrentTime).mockClear();
  rerender(board(updated));
  expect(useCurrentTime).toHaveBeenCalledTimes(1);
  console.info("Card Profiler (ms)", { full: durations[0], incremental: durations[1] });
});
