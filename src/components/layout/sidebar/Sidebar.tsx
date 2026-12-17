import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { SidebarIcon, type SidebarGlyph } from "./SidebarIcon";
import { Panel, Group, Item, Shade } from "./SidebarStyles";

export interface SidebarProps {
  isShow: boolean;
  onClose: () => void;
}

type Entry = {
  icon: SidebarGlyph;
  label: string;
  current?: boolean;
  shortLabel?: string;
} & ({ to: string } | { action: () => void; pressed?: boolean });

interface Props extends SidebarProps {
  heading: string;
  back?: { label: string; to: string };
  compact?: boolean;
  items: Entry[];
}

export function Sidebar({ isShow, onClose, heading, back, compact = false, items }: Props) {
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!isShow && window.matchMedia("(max-width: 808px)").matches) {
      panelRef.current?.querySelector<HTMLElement>("[aria-current]")?.focus();
    }
  }, [isShow]);

  useEffect(() => {
    if (isShow) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && window.matchMedia("(max-width: 808px)").matches) {
        onClose();
        document.getElementById("drawer-toggle")?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [isShow, onClose]);

  function closeDrawer() {
    if (!isShow && window.matchMedia("(max-width: 808px)").matches) onClose();
  }

  return (
    <>
      <Panel ref={panelRef} id="sidebar" aria-label={heading} $expanded={isShow} $compact={compact}>
        {back && (
          <Item as={Link} to={back.to} title={back.label} aria-label={back.label} data-short="Back" data-icon="back" onClick={closeDrawer}>
            <SidebarIcon name="back" /><span>{back.label}</span>
          </Item>
        )}
        <Group>{heading}</Group>
        {items.map(item => {
          const props = {
            title: item.label,
            "aria-label": item.label,
            "data-short": item.shortLabel ?? item.label,
            "data-icon": item.icon,
            "aria-current": item.current ? "page" as const : undefined,
          };
          const content = <><SidebarIcon name={item.icon} /><span>{item.label}</span></>;
          return "to" in item ? (
            <Item key={item.icon} as={Link} to={item.to} {...props} onClick={closeDrawer}>
              {content}
            </Item>
          ) : (
            <Item key={item.icon} type="button" aria-pressed={item.pressed} {...props}
              onClick={() => { closeDrawer(); item.action(); }}>
              {content}
            </Item>
          );
        })}
      </Panel>
      {!isShow && <Shade onClick={onClose} />}
    </>
  );
}
