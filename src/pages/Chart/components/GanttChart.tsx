import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ActionButton, Checkbox } from "../../../components/Controls";
import { SidebarIcon } from "../../../components/layout/sidebar/SidebarIcon";
import styled from "styled-components";
import { Gantt, type GanttProps, type Task, ViewMode } from "@nikmaxott/gantt-task-react";
import { ListInterface } from "../../../types";
import { isScheduleDate, localDate } from "../../../utils/scheduleDates";
import { useCurrentTime } from "../../../utils/useCurrentTime";
import "@nikmaxott/gantt-task-react/style.css";

const Container = styled.div`
  display: flex;
  flex-direction: column;
`;

const Wrapper = styled.div`
  width: 100%;
  padding: 60px 20px 0;
  min-width: 0;
  @media (max-width: 808px) { padding-top: 20px; }
  @media (max-width: 540px) { padding: 14px 12px 0; }
  @media (max-height: 450px) { padding-top: 48px; }
  @media (max-width: 808px) and (max-height: 450px) { padding-top: 8px; }
`;

const ChartWrapper = styled.div`
  /* 套件只提供表格與提示框插槽，時間軸用 SVG 群組限定樣式。 */
  .calendar rect, .gridBody .rows rect { fill: var(--surface); }
  .gridBody .rows rect:nth-child(even) { fill: var(--panel); }
  .gridBody line, .calendar line, .calendar rect { stroke: var(--line); }
  svg text { fill: var(--ink); }
  /* 半天與週刻度的文字起點在格線上，向右留白以免首字被裁掉。 */
  &[data-scale="Half Day"] .calendar > text,
  &[data-scale="Week"] .calendar > text {
    text-anchor: start;
    transform: translateX(6px);
  }
  .calendar > text { font-variant-numeric: tabular-nums; }
  /* 年檢視上下排重複顯示年份。保留上排格線，只將下排年份移到欄位中央。 */
  &[data-scale="Year"] .calendarTop text { display: none; }
  &[data-scale="Year"] .calendar > text {
    dominant-baseline: central;
    transform-box: view-box;
    transform: translateY(-30%);
  }
  [tabindex="0"]:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
  width: 100%;
  padding: 20px;
  overflow-x: auto;
  @media (max-width: 540px) { padding: 12px; }
  @media (max-height: 450px) { padding-block: 8px; }
`;

const TaskRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 120px 120px;
  align-items: center;
  font-size: var(--text-body);
  background: var(--surface);
  border: 1px solid var(--line);
  &:nth-child(even) { background: var(--panel); }
  > * {
    padding: 0 10px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const Tooltip = styled.div`
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 12px;
  font-size: 14px;
  box-shadow: var(--shadow);
`;

// 套件按本機日曆刻度定位。只將 UTC 年月日投影到同名的日曆格，顯示時不再換算時區。
function timelineDay(timestamp: number) {
  const date = new Date(timestamp);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function timelineRange(start: Date, end: Date) {
  return `${localDate.formatRange(start, end)} UTC`;
}

// 甘特圖用日曆格畫長條，提示框仍需顯示原始排程的實際經過時間。
function durationLabel(milliseconds: number) {
  const minutes = Math.floor(milliseconds / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return [
    days && `${days} day${days === 1 ? "" : "s"}`,
    hours && `${hours} h`,
    minutes % 60 && `${minutes % 60} min`,
  ].filter(Boolean).join(" ") || "< 1 min";
}

const TaskHeader: GanttProps["TaskListHeader"] = ({ headerHeight, rowWidth }) => (
  <thead><tr><th style={{ padding: 0 }}><TaskRow style={{ height: headerHeight, width: 3 * rowWidth }}>
    <strong>Name</strong><strong>From (UTC)</strong><strong>To (UTC)</strong>
  </TaskRow></th></tr></thead>
);

const TaskTable: GanttProps["TaskListBody"] = ({ tasks, rowHeight, horizontalContainerRef }) => (
  <tbody ref={horizontalContainerRef}>
    {tasks.map(task => (
      <tr key={task.id}><td style={{ padding: 0 }}><TaskRow style={{ height: rowHeight }}>
        <span title={task.name}>{task.name}</span>
        <span>{localDate.format(task.start)}</span>
        <span>{localDate.format(task.end)}</span>
      </TaskRow></td></tr>
    ))}
  </tbody>
);

const TaskTooltip: GanttProps["TooltipContent"] = ({ task }) => (
  <Tooltip role="tooltip">
    <strong>{task.name}</strong>
    <div>{timelineRange(task.start, task.end)}</div>
    {"durationMs" in task && typeof task.durationMs === "number" &&
      <div>Duration: {durationLabel(task.durationMs)}</div>}
    <div>Progress: {task.progress}%</div>
  </Tooltip>
);

const taskCellWidth = 155;
const dayWidth = 56;
// 左側三欄之外，至少保留六個日刻度給時間軸。
const sideBySideWidth = 3 * taskCellWidth + 6 * dayWidth;

// 半天模式的星期與月日跨兩欄，日模式的星期與日佔一欄。
const modes = [
  { value: ViewMode.HalfDay, width: 68 },
  { value: ViewMode.Day, width: dayWidth },
  { value: ViewMode.Week, width: 120 },
  { value: ViewMode.Month, width: 180 },
  { value: ViewMode.Year, width: 360 },
];

const ChartDashboardWrapper = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: center;
  font-size: 14px;
  > button { display: flex; align-items: center; gap: 8px; min-height: 44px; }
  > small { margin-left: auto; font-size: var(--text-small); color: var(--muted); }
  @media (max-width: 540px) {
    gap: 8px;
    > small { flex: 1; min-width: 110px; text-align: right; }
  }
  @media (max-height: 450px) { > small span { display: none; } }

  label {
    display: flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
  }
`;

const Scale = styled.div`
  display: flex;
  flex-wrap: wrap;
  padding: 4px;
  border-radius: 10px;
  border: 1px solid var(--line);
  background: var(--panel);

  label { position: relative; flex: auto; }
  @media (max-width: 540px) { width: 100%; }
  @media (max-width: 360px) { font-size: 12px; }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
  span {
    flex: auto;
    padding: 8px clamp(6px, 2vw, 14px);
    line-height: 20px;
    text-align: center;
    border-radius: 7px;
    font-weight: 600;
    color: var(--muted);
  }
  input:hover + span { background: var(--surface); }
  input:checked + span { background: var(--accent); color: var(--on-accent); }
  input:focus-visible + span { outline: 2px solid var(--accent); outline-offset: 2px; }
  @media (forced-colors: active) {
    input:checked + span { text-decoration: underline; }
  }
`;

const Sheet = styled.dialog`
  width: min(460px, 100% - 24px);
  max-height: 85dvh;
  padding: 0 16px;
  background: var(--surface);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: var(--panel-radius);
  box-shadow: var(--shadow);
  &::backdrop { background: rgb(10 20 35 / 45%); }
  form {
    position: sticky;
    top: 0;
    padding: 12px 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  h2 { margin: 0; font-size: 18px; }
  button { min-height: 44px; }
  ul { margin: 0; padding: 0; list-style: none; }
  li {
    padding: 14px 8px;
    display: grid;
    gap: 4px;
    overflow-wrap: anywhere;
    border-bottom: 1px solid var(--line);
    scroll-margin-top: 70px;
  }
  li[aria-current] { background: var(--tint); box-shadow: inset 3px 0 var(--accent); }
  li:last-child { border: none; }
  li span { font-size: var(--text-body); color: var(--muted); }
`;

function CompactTasks({ tasks, selected }: { tasks: Task[]; selected?: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const currentRef = useRef<HTMLLIElement>(null);
  return <>
    <ActionButton type="button" aria-haspopup="dialog" onClick={() => {
      dialogRef.current?.showModal();
      currentRef.current?.scrollIntoView({ block: "nearest" });
    }}>
      <SidebarIcon name="tasks" />Show task list
    </ActionButton>
    <Sheet ref={dialogRef} aria-labelledby="task-list-heading">
      <form method="dialog">
        <h2 id="task-list-heading">Task list</h2>
        <ActionButton>Back to timeline</ActionButton>
      </form>
      <ul>
        {tasks.map(task => (
          <li key={task.id} ref={selected === task.id ? currentRef : undefined}
            aria-current={selected === task.id || undefined}>
            <strong>{task.name}</strong>
            <span>{timelineRange(task.start, task.end)}</span>
          </li>
        ))}
      </ul>
    </Sheet>
  </>;
}

interface Props {
  lists: ListInterface[];
}

const GanttChart: React.FC<Props> = ({ lists }) => {
  const [scale, setScale] = useState(modes[1]);
  const now = new Date(useCurrentTime());
  // 套件只能標記本地「現在」。與 UTC 不同日或不同半天時，避免標錯格。
  const samePeriod = now.getDate() === now.getUTCDate() &&
    (scale.value !== ViewMode.HalfDay || (now.getHours() < 12) === (now.getUTCHours() < 12));
  const chartRef = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(true);
  const [showTasks, setShowTasks] = useState(true);
  const [selected, setSelected] = useState<string>();

  useLayoutEffect(() => {
    const chart = chartRef.current;
    if (!chart || scale.value !== ViewMode.HalfDay) return;
    // 套件固定以「Wed, 30 September」組合半天刻度，且在資料變動後重建 SVG。
    // 只調整該層的文字，保留原始格線、標籤座標和鍵盤導覽。
    const formatTicks = () => {
      for (const label of chart.querySelectorAll(".calendarTop text")) {
        const text = label.firstChild;
        const parts = text?.nodeValue?.match(/^([A-Za-z]+), (\d{1,2}) ([A-Za-z]+)$/);
        if (text && parts) text.nodeValue = `${parts[1]}, ${parts[3].slice(0, 3)} ${parts[2]}`;
      }
    };
    formatTicks();
    const observer = new MutationObserver(formatTicks);
    observer.observe(chart, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [scale.value]);

  useLayoutEffect(() => {
    const element = chartRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setCompact(entry.contentRect.width < sideBySideWidth);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const tasks = useMemo(() => {
    const newTasks: Task[] = [];
    lists.forEach((list) => {
      list.cards.forEach((card) => {
        const { start, deadline } = card.time ?? {};
        if (isScheduleDate(start) && isScheduleDate(deadline) && start < deadline) {
          const newCard: Task & { durationMs: number } = {
            start: timelineDay(start),
            end: timelineDay(deadline),
            durationMs: deadline - start,
            name: card.title,
            id: card.id,
            type: "task",
            progress: card.complete ? 100 : 0,
            isDisabled: true,
            styles: {
              backgroundColor: "light-dark(#ffbb54, #795124)",
              backgroundSelectedColor: "light-dark(#ff9e0d, #896030)",
              progressColor: "light-dark(#92dfbf, #246353)",
              progressSelectedColor: "light-dark(#79ceab, #2a705e)",
            },
          };
          newTasks.push(newCard);
        }
      });
    });

    return newTasks.sort((a, b) => {
      return a.start.getTime() - b.start.getTime();
    });
  }, [lists]);

  const range = useMemo(() => {
    if (!tasks.length) return "";
    const end = tasks.reduce((last, task) => task.end > last ? task.end : last, tasks[0].end);
    return localDate.formatRange(tasks[0].start, end);
  }, [tasks]);

  const renderDisplayChart = () => {
    if (tasks.length === 0) {
      return (
        <div>
          There is no task card with planning time, add planning time to
          generate gantt chart.
        </div>
      );
    }
    return (
      <Gantt
        tasks={tasks}
        TaskListHeader={TaskHeader}
        TaskListBody={TaskTable}
        TooltipContent={TaskTooltip}
        rowHeight={40}
        fontSize="13px"
        locale="en-GB"
        todayColor={samePeriod ? undefined : "transparent"}
        viewMode={scale.value}
        listCellWidth={!compact && showTasks ? taskCellWidth : 0}
        onSelect={(task, active) => setSelected(active ? task.id : undefined)}
        columnWidth={scale.width}
      />
    );
  };

  return (
    <Container>
      <Wrapper>
        <ChartDashboardWrapper>
          <Scale role="radiogroup" aria-label="Time scale">
            {modes.map(mode => (
              <label key={mode.value}>
                <input
                  type="radio"
                  name="gantt-scale"
                  value={mode.value}
                  checked={scale.value === mode.value}
                  onChange={() => setScale(mode)}
                />
                <span>{mode.value}</span>
              </label>
            ))}
          </Scale>
          {tasks.length > 0 && (compact ? (
            <CompactTasks tasks={tasks} selected={selected} />
          ) : (
            <label>
              <Checkbox checked={showTasks} onChange={event => setShowTasks(event.target.checked)} />
              Show task list
            </label>
          ))}
          {range && <small><span>{range} </span>UTC</small>}
        </ChartDashboardWrapper>
      </Wrapper>
      <ChartWrapper ref={chartRef} data-scale={scale.value} role="region" aria-label="Gantt timeline"
        onKeyDownCapture={event => {
          // 套件會攔截所有按鍵，讓 Tab 保留瀏覽器原有的焦點導覽。
          if (event.key === "Tab") event.stopPropagation();
        }}>
        {renderDisplayChart()}
      </ChartWrapper>
    </Container>
  );
};

export default GanttChart;
