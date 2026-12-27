import { useRef } from "react";
import { ActionButton, Checkbox, PrimaryButton } from "../../../components/Controls";
import { SidebarIcon } from "../../../components/layout/sidebar/SidebarIcon";
import type { TaskBoard } from "../myTasks";
import { Picker, Toolbar } from "./TaskStyles";
import WorkspaceSearch from "./WorkspaceSearch";

export interface BoardDraft {
  paths: string[];
  search: string;
  selectedOnly: boolean;
}

interface Props {
  boards: Map<string, TaskBoard>;
  draft: BoardDraft;
  onChange: (draft: BoardDraft) => void;
  onApply: () => void;
  onCancel?: () => void;
}

export default function BoardPicker({ boards, draft, onChange, onApply, onCancel }: Props) {
  const { paths, search, selectedOnly } = draft;
  const selectedRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const selected = new Set(paths);
  const query = search.trim().toLowerCase();
  const groups = new Map<string, TaskBoard[]>();
  let count = 0;
  for (const board of boards.values()) {
    if (selectedOnly && !selected.has(board.path)) continue;
    if (query && !board.workspace.toLowerCase().includes(query) && !board.title.toLowerCase().includes(query)) continue;
    const group = groups.get(board.workspaceID);
    if (group) group.push(board);
    else groups.set(board.workspaceID, [board]);
    count++;
  }

  function filter(change: Partial<Pick<BoardDraft, "search" | "selectedOnly">>) {
    if (listRef.current) listRef.current.scrollTop = 0;
    onChange({ ...draft, ...change });
  }

  return (
    <Picker aria-label="Choose boards">
      <h2>Choose boards</h2>
      <p>Show tasks loads your assignments from the selected boards.</p>
      <div className="tools">
        <WorkspaceSearch value={search} onChange={value => filter({ search: value })} />
        <div role="radiogroup" aria-label="Board list">
          <label>
            <input type="radio" name="board-list" checked={!selectedOnly}
              onChange={() => filter({ selectedOnly: false })} />
            All boards <span>{boards.size}</span>
          </label>
          <label>
            <input type="radio" name="board-list" ref={selectedRef} checked={selectedOnly}
              onChange={() => filter({ selectedOnly: true })} />
            Selected <span>{paths.length}</span>
          </label>
        </div>
      </div>
      <div ref={listRef} className="choices">
        {[...groups].map(([id, items]) => (
          <div key={id} role="group" aria-labelledby={`workspace-${id}`}>
            <h3>
              <SidebarIcon name="workspace" />
              <span id={`workspace-${id}`}>{items[0].workspace}</span>
              <small>{items.length}</small>
            </h3>
            <div className="boards">
              {items.map(board => (
                <label key={board.path}>
                  <Checkbox checked={selected.has(board.path)} onChange={event => {
                    if (selectedOnly) selectedRef.current?.focus();
                    onChange({ ...draft, paths: event.target.checked
                      ? [...paths, board.path] : paths.filter(path => path !== board.path) });
                  }} />
                  <span>{board.title}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
        {!count && <p role="status">{selectedOnly && !paths.length
          ? "No boards selected. Choose a board from All boards."
          : "No matching boards. Try another name or clear your search."}</p>}
      </div>
      <Toolbar>
        <span aria-live="polite">{paths.length} selected{query && ` · ${count} shown`}</span>
        {onCancel && <ActionButton type="button" onClick={onCancel}>Cancel</ActionButton>}
        <PrimaryButton type="button" disabled={!paths.length} onClick={onApply}>Show tasks</PrimaryButton>
      </Toolbar>
    </Picker>
  );
}
