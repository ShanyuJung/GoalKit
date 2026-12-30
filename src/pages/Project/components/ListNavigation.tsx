import { useEffect, useRef, useState, type RefObject } from "react";
import styled from "styled-components";
import { CardIcon } from "../../../components/CardIcon";
import type { ListInterface } from "../../../types";

const Navigation = styled.nav`
  display: none;
  @media (max-width: 808px) {
    display: grid;
    flex: 1 0 100%;
    grid-template-columns: 42px minmax(0, 1fr) 42px;
    gap: 6px;
    min-width: 0;
    button, label {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 42px;
      border: 1px solid var(--line);
      border-radius: var(--control-radius);
      background: var(--surface);
      color: var(--accent);
      cursor: pointer;
    }
    button:enabled:hover, label:hover { border-color: var(--accent); }
    button:disabled { color: var(--muted); opacity: 0.45; cursor: default; }
    button:first-child svg { transform: rotate(90deg); }
    button:last-child svg { transform: rotate(-90deg); }
    label { position: relative; min-width: 0; }
    label:has(:focus-visible), button:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 1px;
    }
    select {
      appearance: none;
      width: 100%;
      height: 100%;
      min-width: 0;
      padding: 0 90px 0 12px;
      border: 0;
      outline: none;
      font: inherit;
      font-weight: 600;
      background: transparent;
      color: var(--ink);
      cursor: pointer;
      text-overflow: ellipsis;
    }
    option { background: var(--surface); color: var(--ink); }
    span {
      position: absolute;
      right: 36px;
      pointer-events: none;
      font: 600 var(--text-small) var(--mono);
      padding: 4px 7px;
      background: var(--tint);
      border-radius: var(--control-radius);
    }
    label svg { position: absolute; right: 10px; pointer-events: none; }
  }
  @media (min-width: 620px) and (max-width: 808px) {
    flex: 1 1 260px;
    max-width: 330px;
    button, label { height: 38px; }
  }
`;

// 欄寬會隨視窗改變。橫向時，最末幾欄可能無法捲到視窗左緣。
function positions(scroller: HTMLElement) {
  const columns = scroller.querySelectorAll<HTMLElement>(":scope > [data-list-id]");
  const start = columns[0]?.offsetLeft ?? 0;
  const limit = scroller.scrollWidth - scroller.clientWidth;
  return Array.from(columns, column => Math.min(column.offsetLeft - start, limit));
}

interface Props {
  lists: ListInterface[];
  scrollerRef: RefObject<HTMLDivElement | null>;
  dragging: boolean;
}

export default function ListNavigation({ lists, scrollerRef, dragging }: Props) {
  const [index, setIndex] = useState(0);
  const current = Math.min(index, lists.length - 1);
  const navRef = useRef<HTMLElement>(null);
  const visibleRef = useRef(0);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    let offsets: number[] = [];
    let width = scroller.clientWidth;
    const sync = () => {
      // 轉向時瀏覽器可能先發出捲動事件，等新欄寬量好再更新目前欄。
      if (!offsets.length || width !== scroller.clientWidth) return;
      const left = scroller.scrollLeft;
      let nearest = 0;
      for (let i = 1; i < offsets.length; i++) {
        if (Math.abs(left - offsets[i]) < Math.abs(left - offsets[nearest])) nearest = i;
      }
      visibleRef.current = nearest;
      setIndex(nearest);
    };
    const measure = () => {
      const previous = offsets;
      offsets = navRef.current?.offsetWidth ? positions(scroller) : [];
      const visible = visibleRef.current;
      // 轉向時維持同一欄。一般滑動、拖曳或清單同步都不改寫捲動位置。
      if (!dragging && previous.length && width !== scroller.clientWidth && offsets[visible] !== undefined) {
        scroller.scrollLeft = offsets[visible];
      }
      width = scroller.clientWidth;
      sync();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    scroller.addEventListener("scroll", sync);
    return () => {
      observer.disconnect();
      scroller.removeEventListener("scroll", sync);
    };
  }, [lists, scrollerRef, dragging]);

  const jump = (next: number) => {
    const scroller = scrollerRef.current;
    if (!scroller || dragging) return;
    const left = positions(scroller)[next];
    if (left === undefined) return;
    visibleRef.current = next;
    scroller.scrollTo({ left, top: 0 });
    setIndex(next);
  };

  return (
    <Navigation ref={navRef} aria-label="Board lists">
      <button type="button" aria-label="Previous list" disabled={dragging || current === 0}
        onClick={() => jump(current - 1)}><CardIcon name="down" /></button>
      <label>
        <select aria-label="Jump to list" value={lists[current].id} disabled={dragging}
          onChange={event => jump(event.target.selectedIndex)}>
          {lists.map(list => <option key={list.id} value={list.id}>{list.title}</option>)}
        </select>
        <span aria-live="polite">{current + 1}/{lists.length}</span>
        <CardIcon name="down" />
      </label>
      <button type="button" aria-label="Next list" disabled={dragging || current === lists.length - 1}
        onClick={() => jump(current + 1)}><CardIcon name="down" /></button>
    </Navigation>
  );
}
