import styled from "styled-components";
import type { ListInterface } from "../../../types";
import { boardProgress } from "../../../utils/boardProgress";
import assistant from "../../../assets/assistant.svg";
import animatedAssistant from "../../../assets/assistant.gif";

const Summary = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  font: 13px var(--mono);
  color: var(--muted);
  img { display: block; width: 60px; height: auto; image-rendering: pixelated; }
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
    > div { flex: none; width: 176px; }
  }
`;

const Meter = styled.div<{ $percent: number }>`
  margin-top: 6px;
  height: 12px;
  background: linear-gradient(to right, var(--accent) ${p => p.$percent}%, color-mix(in srgb, var(--ink) 18%, var(--canvas)) 0);
  mask: repeating-linear-gradient(90deg, black 0 3%, transparent 3% 4%);
  html[data-style="soft"] & { mask: none; border-radius: 6px; }
`;

export default function BoardProgress({ lists }: { lists: ListInterface[] }) {
  const { value, total, percent } = boardProgress(lists);
  return (
    <Summary>
      <picture>
        <source media="(prefers-reduced-motion: no-preference)" srcSet={animatedAssistant} />
        <img src={assistant} width="60" height="51" alt="" />
      </picture>
      <div>
        <span>{value} of {total} complete <strong>{percent}%</strong></span>
        <Meter $percent={percent} role="progressbar" aria-label="Board completion" aria-valuenow={percent} />
      </div>
    </Summary>
  );
}
