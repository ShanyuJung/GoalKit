import { useMemo, useState } from "react";
import { Checkbox } from "../../../components/Controls";
import styled from "styled-components";
import { Gantt, type GanttProps, type Task, ViewMode } from "gantt-task-react";
import { ListInterface } from "../../../types";
import "gantt-task-react/dist/index.css";

const Container = styled.div`
  display: flex;
  flex-direction: column;
`;

const Wrapper = styled.div`
  width: 100%;
  padding: 60px 20px 0;
  min-width: 0;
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
  width: 100%;
  padding: 20px;
  overflow-x: auto;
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

const TaskHeader: GanttProps["TaskListHeader"] = ({ headerHeight, rowWidth }) => (
  <TaskRow style={{ height: headerHeight, width: `calc(3 * ${rowWidth})` }}>
    <strong>Name</strong><strong>From</strong><strong>To</strong>
  </TaskRow>
);

const TaskTable: GanttProps["TaskListTable"] = ({ tasks, rowHeight, locale }) => (
  <>
    {tasks.map(task => (
      <TaskRow key={task.id} style={{ height: rowHeight }}>
        <span title={task.name}>{task.name}</span>
        <span>{task.start.toLocaleDateString(locale)}</span>
        <span>{task.end.toLocaleDateString(locale)}</span>
      </TaskRow>
    ))}
  </>
);

const TaskTooltip: GanttProps["TooltipContent"] = ({ task }) => (
  <Tooltip role="tooltip">
    <strong>{task.name}</strong>
    <div>{task.start.toLocaleDateString()} – {task.end.toLocaleDateString()}</div>
    <div>Duration: {Math.round((task.end.getTime() - task.start.getTime()) / 86400000)} day(s)</div>
    <div>Progress: {task.progress}%</div>
  </Tooltip>
);

// en-GB 的「Wed, 30 September」跨兩個半日欄，「Wed, 30」佔一個日欄。
const modes = [
  { value: ViewMode.HalfDay, width: 68 },
  { value: ViewMode.Day, width: 56 },
  { value: ViewMode.Week, width: 120 },
  { value: ViewMode.Month, width: 180 },
  { value: ViewMode.Year, width: 360 },
];

const ChartDashboardWrapper = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  font-size: 14px;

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

interface Props {
  lists: ListInterface[];
}

const GanttChart: React.FC<Props> = ({ lists }) => {
  const [scale, setScale] = useState(modes[1]);
  const [isHeader, setIsHeader] = useState(() => window.innerWidth > 808);

  const tasks = useMemo(() => {
    const newTasks: Task[] = [];
    lists.forEach((list) => {
      list.cards.forEach((card) => {
        if (
          card.time?.start &&
          card.time?.deadline &&
          card.time?.start < card.time?.deadline
        ) {
          const newStart = new Date(card.time?.start);
          const newDeadline = new Date(card.time.deadline);

          const newCard: Task = {
            start: new Date(
              newStart.getFullYear(),
              newStart.getMonth(),
              newStart.getDate()
            ),
            end: new Date(
              newDeadline.getFullYear(),
              newDeadline.getMonth(),
              newDeadline.getDate()
            ),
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
        TaskListTable={TaskTable}
        TooltipContent={TaskTooltip}
        rowHeight={40}
        fontSize="13px"
        locale="en-GB"
        viewMode={scale.value}
        listCellWidth={isHeader ? "155px" : ""}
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
          <label>
            <Checkbox checked={isHeader} onChange={event => setIsHeader(event.target.checked)} />
            Show Header
          </label>
        </ChartDashboardWrapper>
      </Wrapper>
      <ChartWrapper data-scale={scale.value}>{renderDisplayChart()}</ChartWrapper>
    </Container>
  );
};

export default GanttChart;
