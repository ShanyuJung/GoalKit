import { useRef, useState, type PointerEvent } from "react";
import styled, { keyframes } from "styled-components";
import Landscape from "../../components/layout/Landscape";
import assistant from "../../assets/assistant.svg";

const columns = ["To do", "In progress", "Done"];
const tasks = [
  { title: "Review launch copy", owner: "Mia", tag: "Content", tone: "apricot" },
  { title: "Design the pricing page", owner: "Alex", tag: "Design", tone: "purple" },
  { title: "Set up hosting", owner: "Sam", tag: "Web", tone: "accent" },
];
const initial = tasks.map((_, index) => ({ column: index, complete: index === 2 }));

const dropCard = keyframes`
  0% {
    opacity: 0;
    transform: translate(3cqw, -34cqw) rotate(8deg);
    animation-timing-function: ease-in;
  }
  20% { opacity: 1; }
  40%, 68%, 88% {
    transform: translateY(0) rotate(0);
    animation-timing-function: ease-out;
  }
  54%, 78%, 94% {
    animation-timing-function: ease-in;
  }
  54% { transform: translateY(-7cqw) rotate(-5deg); }
  78% { transform: translateY(-3.4cqw) rotate(2deg); }
  94% { transform: translateY(-1.2cqw) rotate(-1deg); }
  100% { transform: translateY(0) rotate(0); }
`;

const Example = styled.figure`
  width: 100%;
  min-width: 0;
  max-width: 740px;
  margin: 0 auto;
  padding: 9% 4% 4%;
  background: radial-gradient(color-mix(in srgb, var(--accent) 24%, transparent) 1px, transparent 1px) 0 0 / 16px 16px, var(--tint);
  border-radius: 28px;
  container-type: inline-size;
  position: relative;
  text-align: left;
  overflow: hidden;
  html:is([data-style="pixel"], [data-style="soft"]) & {
    padding-top: 21%;
    background: var(--tint);
    border-radius: var(--panel-radius);
  }
`;

const Board = styled.div`
  position: relative;
  background: var(--surface);
  padding: clamp(10px, 3cqw, 20px);
  border-radius: var(--panel-radius);
  box-shadow: 0 12px 28px #10293520;
  html[data-style="pixel"] & { border: 1px solid var(--line); box-shadow: var(--shadow); }
`;

const BoardTitle = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
  strong { font-size: clamp(16px, 3.8cqw, 24px); letter-spacing: -0.03em; }
  html[data-style="pixel"] & strong { font-family: var(--mono); }
  img { width: clamp(32px, 7cqw, 48px); }
  button {
    margin-left: auto;
    padding: 8px 10px;
    border: none;
    border-radius: var(--control-radius);
    background: var(--tint);
    font-size: 13px;
    color: var(--accent);
    font-weight: 600;
    cursor: pointer;
    &:hover { background: var(--accent); color: var(--on-accent); }
  }
`;

const Instructions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 22px;
  margin-top: 10px;
  font-size: var(--text-small);
  line-height: 1.5;
  color: var(--ink);
  span { display: flex; gap: 6px; align-items: baseline; }
  b { color: var(--accent); width: 16px; text-align: center; font: 700 16px/1 system-ui; }
`;

const Progress = styled.div`
  margin: 10px 0 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--muted);
  font-size: 13px;
  progress {
    flex: 1;
    min-width: 0;
    height: 8px;
    appearance: none;
    background: var(--panel);
    border-radius: var(--control-radius);
    border: none;
    overflow: hidden;
    &::-webkit-progress-bar { background: var(--panel); }
    &::-webkit-progress-value { background: var(--accent); }
    &::-moz-progress-bar { background: var(--accent); }
    html[data-style="pixel"] & { mask: repeating-linear-gradient(90deg, black 0 9px, transparent 9px 12px); }
  }
`;

const Lanes = styled.div`
  display: grid;
  user-select: none;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(6px, 1.6cqw, 12px);
  @media (max-width: 556px) { grid-template-columns: 1fr; }
`;

const Lane = styled.div`
  padding: clamp(6px, 1.6cqw, 12px);
  border-radius: var(--card-radius);
  background: var(--panel);
  html[data-style="soft"] &:first-child { background: var(--lane-warm); }
  html[data-style="soft"] &:last-child { background: var(--lane-cool); }
  &[data-target="true"] { outline: 2px dashed var(--accent); outline-offset: -2px; }
  h3 { font-size: 14px; margin: 3px 3px 8px; }
  h3 span { margin-left: 6px; color: var(--muted); font-size: 12px; }
  @media (max-width: 556px) { padding: 8px; }
`;

const Task = styled.div`
  margin-top: 8px;
  position: relative;
  padding: clamp(8px, 1.9cqw, 14px);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--card-radius);
  box-shadow: var(--shadow);
  font-size: clamp(13px, 2.4cqw, 16px);
  cursor: grab;
  touch-action: none;
  user-select: none;
  &[data-dragging="true"] {
    z-index: 2;
    outline: 2px solid var(--accent);
    box-shadow: 0 10px 18px #0e253333;
    cursor: grabbing;
    pointer-events: none;
  }
  &[data-intro="true"] {
    border-color: var(--accent);
    @media (prefers-reduced-motion: no-preference) {
      animation: ${dropCard} 1350ms 180ms backwards;
    }
  }
  @media (hover: hover) {
    &:hover { border-color: var(--accent); box-shadow: 0 4px 12px #10293526; }
    @media (prefers-reduced-motion: no-preference) {
      transition: transform 180ms ease-out, box-shadow 180ms ease-out;
      &:hover { transform: translateY(-3px); }
    }
  }
  .title { display: flex; align-items: flex-start; gap: 6px; line-height: 1.45; margin: 10px 0; font-weight: 600; }
  input { margin: 2px 0 0; width: 16px; height: 16px; flex: none; cursor: pointer; }
  input:checked + span { text-decoration: line-through; color: var(--muted); }
  select {
    width: 100%;
    font-size: 12px;
    padding: 6px 2px;
    border: 0;
    border-top: 1px solid var(--line);
    cursor: pointer;
    color: var(--muted);
    background-color: transparent;
  }
  @media (min-width: 557px) {
    .title { min-height: 3em; }
  }
  @media (max-width: 556px) {
    display: grid;
    grid-template-columns: 1fr 100px;
    gap: 8px;
    .title { grid-area: 1 / 1 / 2 / 3; margin: 0; }
    select { border: 1px solid var(--line); border-radius: var(--control-radius); }
  }
`;

const Meta = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  span {
    padding: 3px 7px;
    border-radius: var(--control-radius);
    background: color-mix(in srgb, var(--tone) 14%, var(--surface));
    color: var(--ink);
  }
  b {
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--tone);
    color: var(--on-accent);
  }
`;

type Gesture = { pointer: number; task: number; x: number; y: number };

function laneAt(event: PointerEvent<HTMLDivElement>) {
  const lane = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-lane]");
  return lane ? Number(lane.dataset.lane) : undefined;
}

export default function ExampleBoard() {
  const [cards, setCards] = useState(initial);
  const [destination, setDestination] = useState<string>();
  const [target, setTarget] = useState<number>();
  const gestureRef = useRef<Gesture | null>(null);
  const selectorsRef = useRef<(HTMLSelectElement | null)[]>([]);
  const done = cards.filter(card => card.complete).length;

  function move(id: number, column: number) {
    if (cards[id].column === column) return;
    setDestination(columns[column]);
    setCards(current => current.map((card, index) => index === id ? { ...card, column } : card));
  }

  function startDrag(event: PointerEvent<HTMLDivElement>, task: number) {
    if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("select, input")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = { pointer: event.pointerId, task, x: event.clientX, y: event.clientY };
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const start = gestureRef.current;
    if (!start || event.pointerId !== start.pointer) return;
    const element = event.currentTarget;
    element.dataset.dragging = "true";
    element.style.translate = `${event.clientX - start.x}px ${event.clientY - start.y}px`;
    setTarget(laneAt(event));
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>) {
    const start = gestureRef.current;
    if (!start || event.pointerId !== start.pointer) return;
    const element = event.currentTarget;
    if (event.type === "pointerup" && element.dataset.dragging) {
      const destination = laneAt(event);
      if (destination !== undefined) move(start.task, destination);
    }
    delete element.dataset.dragging;
    element.style.removeProperty("translate");
    gestureRef.current = null;
    setTarget(undefined);
  }

  return (
    <Example aria-label="Example project board" aria-describedby="example-instructions">
      <Landscape />
      <Board>
        <BoardTitle>
          <img src={assistant} alt="" />
          <strong>Website launch</strong>
          <button type="button" onClick={() => {
            setCards(initial);
            setDestination(undefined);
          }}>Reset</button>
        </BoardTitle>
        <Instructions id="example-instructions">
          <span role="status"><b aria-hidden="true">↔</b>
            {destination ? `Moved to ${destination}. Still ${done} of ${cards.length}.` : "Drag a card or pick a column."}
          </span>
          <span><b aria-hidden="true">✓</b>Check a task to update progress.</span>
        </Instructions>
        <Progress>
          <progress aria-label="Example progress" value={done} max={cards.length} />
          <span aria-live="polite">{done} of {cards.length} complete</span>
        </Progress>
        <Lanes>
          {columns.map((name, column) => (
            <Lane key={name} data-lane={column} data-target={target === column} role="group" aria-label={name}>
              <h3>{name}<span>{cards.filter(card => card.column === column).length}</span></h3>
              {tasks.map(({ title, owner, tag, tone }, id) => cards[id].column === column && (
                <Task key={title} role="group" aria-label={title} data-intro={id === 1 && cards === initial}
                  onPointerDown={event => startDrag(event, id)} onPointerMove={drag}
                  onPointerUp={finishDrag} onLostPointerCapture={finishDrag} onPointerCancel={finishDrag}>
                  <Meta style={{ "--tone": `var(--${tone})` } as React.CSSProperties}>
                    <span>{tag}</span><b title={owner} aria-label={owner}>{owner[0]}</b>
                  </Meta>
                  <div className="title">
                    <input type="checkbox" aria-label={`Complete ${title}`} checked={cards[id].complete}
                      onChange={() => {
                        setDestination(undefined);
                        setCards(current => current.map((card, index) =>
                          index === id ? { ...card, complete: !card.complete } : card));
                      }} />
                    <span>{title}</span>
                  </div>
                  <select aria-label={`Move ${title} to`} value={column}
                    ref={node => { selectorsRef.current[id] = node; }}
                    onChange={event => {
                      move(id, Number(event.target.value));
                      requestAnimationFrame(() => selectorsRef.current[id]?.focus());
                    }}>
                    {columns.map((label, i) => <option key={label} value={i}>{label}</option>)}
                  </select>
                </Task>
              ))}
            </Lane>
          ))}
        </Lanes>
      </Board>
    </Example>
  );
}
