import { useEffect, useState } from "react";
import styled, { keyframes } from "styled-components";
import type { ListInterface } from "../../../types";
import { boardProgress } from "../../../utils/boardProgress";
import assistant from "../../../assets/assistant.svg";
import animatedAssistant from "../../../assets/assistant.gif";

const cheer = keyframes`
  0%, 50%, 100% { transform: none; }
  23% { transform: translateY(-9px) rotate(-9deg); }
  73% { transform: translateY(-5px) rotate(7deg); }
`;

const Summary = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  font: 13px var(--mono);
  color: var(--muted);
  img { display: block; width: 60px; height: auto; image-rendering: pixelated; }
  picture { position: relative; }
  &[data-celebrating] {
    color: var(--accent);
    picture::after {
      content: "";
      position: absolute;
      right: -5px;
      top: 0;
      width: 5px;
      height: 5px;
      background: var(--apricot);
      box-shadow: -5px 5px var(--apricot), 0 10px var(--apricot), 5px 5px var(--apricot);
    }
    @media (prefers-reduced-motion: no-preference) {
      picture { animation: ${cheer} 950ms ease-in-out; }
      html[data-style="pixel"] & picture { animation-timing-function: steps(4); }
    }
  }
  > div { width: clamp(200px, 21vw, 300px); }
  span { display: flex; justify-content: space-between; align-items: center; }
  strong { font-size: 24px; color: var(--accent); }
  @media (max-width: 620px) {
    width: 100%;
    gap: 10px;
    img { width: 40px; }
    div { flex: 1; }
    strong { font-size: 18px; }
  }
  @media (max-height: 500px) and (orientation: landscape) {
    width: auto;
    font-size: 12px;
    picture { display: none; }
    strong { font-size: 16px; }
    > div { flex: none; width: min(54vw, 216px); }
  }
`;

const Meter = styled.div<{ $percent: number }>`
  margin-top: 6px;
  height: 12px;
  background: linear-gradient(to right, var(--accent) ${p => p.$percent}%, color-mix(in srgb, var(--ink) 18%, var(--canvas)) 0);
  mask: repeating-linear-gradient(90deg, black 0 3%, transparent 3% 4%);
  html[data-style="soft"] & { mask: none; border-radius: 6px; }
`;

export default function BoardProgress({ lists, cardOpen = false, filtered = false }: {
  lists: ListInterface[]; cardOpen?: boolean; filtered?: boolean;
}) {
  const { value, total, percent } = boardProgress(lists);
  const finished = total > 0 && value === total;
  const [previous, setPrevious] = useState({ lists, cardOpen, celebrate: false });
  if (previous.lists !== lists || previous.cardOpen !== cardOpen) {
    const reopened = cardOpen && !previous.cardOpen;
    let celebrate = finished && previous.celebrate && !reopened;
    if (finished && !celebrate && previous.lists !== lists) {
      // Deleting the last unchecked card must not count as checking it.
      const unchecked = new Set(previous.lists.flatMap(list =>
        list.cards.filter(card => !card.complete).map(card => card.id)));
      celebrate = lists.some(list => list.cards.some(card => unchecked.has(card.id)));
    }
    setPrevious({ lists, cardOpen, celebrate });
  }

  const celebrating = previous.celebrate && !cardOpen;
  useEffect(() => {
    if (!celebrating) return;
    const timer = window.setTimeout(() => setPrevious(current => ({ ...current, celebrate: false })), 2400);
    return () => window.clearTimeout(timer);
  }, [celebrating]);

  return (
    <Summary data-celebrating={celebrating || undefined}>
      <picture>
        <source media="(prefers-reduced-motion: no-preference)" srcSet={animatedAssistant} />
        <img src={assistant} width="60" height="51" alt="" />
      </picture>
      <div>
        <span role="status">
          {celebrating ? "All cards done!" : filtered ? `Board · ${value} / ${total} complete` : `${value} of ${total} complete`}
          <strong>{percent}%</strong>
        </span>
        <Meter $percent={percent} role="progressbar" aria-label="Board completion" aria-valuenow={percent} />
      </div>
    </Summary>
  );
}
