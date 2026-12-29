import { useId, useRef, useState } from "react";
import styled from "styled-components";
import { useMobileNavigation, useOnClickOutside } from "../../../utils/hooks";
import ThemeSelect from "./ThemeSelect";

const styles = [
  { value: "classic", label: "Classic" },
  { value: "pixel", label: "Pixel" },
  { value: "soft", label: "Soft" },
];

const Wrapper = styled.div<{ $compact: boolean }>`
  margin-left: auto;
  flex: none;
  > button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-width: 36px;
    height: ${p => p.$compact ? "32px" : "40px"};
    padding: ${p => p.$compact ? "0" : "0 10px"};
    background: transparent;
    color: var(--muted);
    font-size: var(--text-body);
    font-weight: 600;
    border: 0;
    border-radius: var(--control-radius);
    cursor: pointer;
    &:hover, &[aria-expanded="true"] { background: var(--tint); color: var(--accent); }
    @media (max-width: 808px) {
      min-width: 44px;
      height: 44px;
      padding: 0;
      span { display: none; }
    }
  }
`;

const Panel = styled.div<{ $compact: boolean }>`
  position: absolute;
  top: ${p => p.$compact ? "52px" : "calc(100% + 6px)"};
  right: ${p => p.$compact ? "12px" : "clamp(8px, 3vw, 48px)"};
  width: min(336px, calc(100% - 24px));
  max-height: calc(100dvh - 96px);
  overflow-y: auto;
  z-index: 4;
  padding: 12px;
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  box-shadow: 0 12px 32px #10162830;
  font-size: var(--text-body);
  display: grid;
  gap: 8px;
  > strong:not(:first-child) { margin-top: 4px; }
`;

const Options = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  > label {
    display: grid;
    justify-items: center;
    gap: 6px;
    padding: 5px 4px 8px;
    border: 2px solid transparent;
    border-radius: var(--card-radius);
    cursor: pointer;
    &:hover { background: var(--panel); }
    &:has(:checked) { border-color: var(--accent); color: var(--accent); font-weight: 600; }
    &:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  }
  input { margin: 0 4px 0 0; vertical-align: middle; cursor: pointer; }
`;

const Sample = styled.span`
  width: 100%;
  background: var(--art), var(--panel);
  padding: 10px;
  border-radius: var(--control-radius);
  &::before {
    content: "";
    display: block;
    height: 34px;
    background: linear-gradient(var(--accent) 0 0) 8px 9px / 40% 5px no-repeat,
      linear-gradient(var(--muted) 0 0) 8px 21px / 60% 3px no-repeat, var(--surface);
    border: 1px solid var(--line);
    border-radius: min(var(--card-radius), 14px);
    box-shadow: var(--shadow);
  }
`;

function applyStyle(value: string) {
  document.documentElement.dataset.style = value;
  try {
    localStorage.setItem("goalkit.style", value);
  } catch {
    // 瀏覽器封鎖儲存時，保留本頁的選擇。
  }
}

export default function StyleSelect({ compact = false }: { compact?: boolean }) {
  const mobile = useMobileNavigation();
  const label = mobile ? "Visual style and theme" : "Visual style";
  const id = useId();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useOnClickOutside(wrapperRef, () => setOpen(false));
  const current = document.documentElement.dataset.style || "classic";

  return (
    <Wrapper ref={wrapperRef} $compact={compact}
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}>
      <button ref={triggerRef} type="button" aria-label={label} title={label}
        aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
          <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3z" />
          <circle cx="17.5" cy="17.5" r="3.5" fill="currentColor" />
        </svg>
        {!compact && <span>Style</span>}
      </button>
      {open && <Panel id={id} $compact={compact}>
        <strong>Visual style</strong>
        <Options role="radiogroup" aria-label="Visual style">
          {styles.map(({ value, label }) => (
            <label key={value}>
              <Sample data-style={value} aria-hidden="true" />
              <span><input type="radio" name={id} value={value}
                defaultChecked={current === value} onChange={() => applyStyle(value)} />{label}</span>
            </label>
          ))}
        </Options>
        {mobile && <><strong>Theme</strong><ThemeSelect /></>}
      </Panel>}
    </Wrapper>
  );
}
