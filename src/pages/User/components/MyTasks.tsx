import { useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ActionButton, Checkbox, PrimaryButton } from "../../../components/Controls";
import { CardIcon } from "../../../components/CardIcon";
import type { WorkspaceInterface } from "../../../types";
import { firestoreErrorMessage } from "../../../utils/firestoreErrorMessage";
import { useCurrentTime } from "../../../utils/useCurrentTime";
import { summarizeTasks, taskBoards, type MyTask, type TaskBoard } from "../myTasks";
import { readMyTasks } from "../readMyTasks";
import { Page, Toolbar, Picker, Metrics, TaskList, Message } from "./TaskStyles";

type Load = { path: string; tasks?: MyTask[]; error?: string };
type BoardMap = Map<string, TaskBoard>;

function BoardPicker({ boards, current, onApply, onCancel }: {
  boards: BoardMap;
  current: string[];
  onApply: (paths: string[]) => void;
  onCancel: () => void;
}) {
  const [checked, setChecked] = useState(current);
  const paths = checked.filter(path => boards.has(path));
  return (
    <Picker onSubmit={event => { event.preventDefault(); onApply(paths); }}>
      <h2>Choose boards</h2>
      <p>Only the boards you select will be checked for tasks assigned to you.</p>
      <div className="choices">
        {[...boards.values()].map(board => (
          <label key={board.path}>
            <Checkbox checked={paths.includes(board.path)} onChange={event => {
              setChecked(event.target.checked ? [...paths, board.path] : paths.filter(path => path !== board.path));
            }} />
            <span><small>{board.workspace}</small>{board.title}</span>
          </label>
        ))}
      </div>
      <Toolbar>
        <span aria-live="polite">{paths.length} selected</span>
        {current.length > 0 && <ActionButton type="button" onClick={onCancel}>Cancel</ActionButton>}
        <PrimaryButton disabled={!paths.length}>Show tasks</PrimaryButton>
      </Toolbar>
    </Picker>
  );
}

const filters = [
  { name: "all", label: "Assigned to me", icon: "todo" },
  { name: "today", label: "Due today", icon: "date" },
  { name: "completed", label: "Completed", icon: "check" },
] as const;

function Results({ tasks }: { tasks: (MyTask & { board: TaskBoard })[] }) {
  const now = useCurrentTime();
  const summary = summarizeTasks(tasks, now);
  const [filter, setFilter] = useState<typeof filters[number]["name"]>("all");
  const shown = summary[filter];
  const empty = !tasks.length ? "No tasks assigned to you on these boards."
    : filter === "today" ? "No open tasks due today." : "No completed tasks yet.";

  return (
    <>
      <Metrics aria-label="Task filters">
        {filters.map(({ name, label, icon }) => (
          <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>
            <CardIcon name={icon} /><span>{label}</span>
            <strong>{summary[name].length}</strong>
          </button>
        ))}
      </Metrics>
      <Toolbar>
        <h2>{filters.find(item => item.name === filter)?.label}</h2>
        <small>Local time · {new Date(now).toLocaleDateString()}</small>
      </Toolbar>
      {!shown.length ? <Message role="status">{empty}</Message> : (
        <TaskList aria-label="Task results">
          {shown.map(task => {
            const due = task.deadline === undefined ? null : new Date(task.deadline);
            const overdue = !task.complete && task.deadline !== undefined && task.deadline < now;
            const path = `${task.board.path}/card/${encodeURIComponent(task.id)}`;
            return (
              <li key={path}>
                <Link to={path} data-complete={task.complete}>
                  <span className="mark" aria-hidden="true">{task.complete && <CardIcon name="check" />}</span>
                  <span><strong>{task.title}</strong><small>{task.board.workspace} / {task.board.title}</small></span>
                  <span className="status" data-late={overdue}>
                    {task.complete ? "Completed" : overdue ? "Overdue" : task.dueToday ? "Due today" : ""}
                    {due ? <time dateTime={due.toISOString()}>{due.toLocaleString(undefined, {
                      dateStyle: "medium", timeStyle: "short",
                    })}</time> : !task.complete && "No due date"}
                  </span>
                </Link>
              </li>
            );
          })}
        </TaskList>
      )}
    </>
  );
}

export default function MyTasks({ rooms, uid }: { rooms?: WorkspaceInterface[]; uid: string }) {
  const boards = useMemo(() => taskBoards(rooms ?? []), [rooms]);
  const [loads, setLoads] = useState<Load[]>([]);
  const [editing, setEditing] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Hide the entire summary during a cache-only snapshot. Only a confirmed list can revoke a board.
  if (!rooms) return <Page role="status">Waiting for a connection to verify workspace access…</Page>;
  const visible = loads.filter(entry => boards.has(entry.path));
  if (visible.length !== loads.length) setLoads(visible);
  const paths = visible.map(entry => entry.path);

  function load(selected: string[], retryOnly = false) {
    const requests = selected.map(path => ({ path }));
    setEditing(false);
    setLoads(retryOnly ? visible.map(entry => requests.find(req => req.path === entry.path) ?? entry) : requests);
    headingRef.current?.focus();
    for (const request of requests) {
      const board = boards.get(request.path);
      if (!board) continue;
      // A newer refresh or a permission change may have replaced the request.
      const finish = (result: Load) => setLoads(previous =>
        previous.map(entry => entry === request ? result : entry));
      void readMyTasks(board, uid).then(
        tasks => finish({ path: request.path, tasks }),
        error => finish({ path: request.path, error: firestoreErrorMessage(error, "Could not load this board.") }),
      );
    }
  }

  const failed = visible.filter(entry => entry.error);
  const loaded = visible.filter(entry => entry.tasks);
  const loading = visible.length - failed.length - loaded.length;
  const choosing = editing || !paths.length;
  const tasks = loaded.flatMap(entry => {
    const board = boards.get(entry.path);
    return board && entry.tasks ? entry.tasks.map(task => ({ ...task, board })) : [];
  });

  return (
    <Page>
      <Toolbar>
        <h1 ref={headingRef} tabIndex={-1}>My tasks</h1>
        {!choosing && <>
          <ActionButton onClick={() => setEditing(true)}>Edit boards</ActionButton>
          <PrimaryButton disabled={loading > 0} onClick={() => load(paths)}>Refresh</PrimaryButton>
        </>}
      </Toolbar>
      {!boards.size ? <Message role="status">No boards available. Open a workspace to create a board or join one.</Message>
        : choosing ? (
          <BoardPicker boards={boards} current={paths} onApply={load}
            onCancel={() => { setEditing(false); headingRef.current?.focus(); }} />
        ) : (
          <>
            <p role="status">
              {loaded.length} of {visible.length} {visible.length === 1 ? "board" : "boards"} loaded
              {loading > 0 && " · Loading…"}
            </p>
            {failed.length > 0 && (
              <Message role="alert">
                <strong>{loaded.length ? "Some boards are missing from these totals." : "Could not load tasks."}</strong>
                {failed.map(entry => <p key={entry.path}>{boards.get(entry.path)?.title} · {entry.error}</p>)}
                <ActionButton onClick={() => load(failed.map(entry => entry.path), true)}>Retry failed boards</ActionButton>
              </Message>
            )}
            {loaded.length > 0 && (tasks.length > 0 || !loading) && <Results tasks={tasks} />}
          </>
        )}
    </Page>
  );
}
