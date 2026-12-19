import { useRef, useState } from "react";
import styled from "styled-components";
import { CardIcon, IconButton } from "../../../components/CardIcon";
import { ActionButton } from "../../../components/Controls";
import { useOnClickOutside } from "../../../utils/hooks";

const Actions = styled.div`
  position: relative;
  > button {
    width: 38px;
    height: 38px;
    border: 1px solid var(--line);
    border-radius: var(--control-radius);
  }
`;

const Panel = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  width: min(244px, 100vw - 32px);
  padding: 14px;
  display: grid;
  gap: 10px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--card-radius);
  box-shadow: 0 10px 26px #142a3326;
  font-size: var(--text-body);
`;

export default function BoardActions({ upgrading, onUpgrade }: {
  upgrading: boolean;
  onUpgrade: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  useOnClickOutside(ref, () => setOpen(false));

  return (
    <Actions ref={ref} onKeyDown={event => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <IconButton ref={triggerRef} type="button" aria-label="Board actions" title="Board actions"
        aria-expanded={open} onClick={() => setOpen(!open)}>
        <CardIcon name="more" />
      </IconButton>
      {open && <Panel>
        <strong>Board actions</strong>
        <ActionButton type="button" disabled={upgrading} onClick={onUpgrade}>
          {upgrading ? "Upgrading cards…" : "Upgrade card storage"}
        </ActionButton>
      </Panel>}
    </Actions>
  );
}
