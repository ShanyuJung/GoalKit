import { useMemo, useState } from "react";
import { useParams } from "react-router";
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
  padding: 20px;
  padding-top: 60px;
  min-width: 0;
`;

const ChartWrapper = styled.div`
  /* 套件只提供表格與提示框插槽，時間軸用 SVG 群組限定樣式。 */
  .calendar rect, .gridBody .rows rect { fill: var(--surface); }
  .gridBody .rows rect:nth-child(even) { fill: var(--panel); }
  .gridBody line, .calendar line, .calendar rect { stroke: var(--line); }
  svg text { fill: var(--ink); }
  width: 100%;
  padding: 20px;
  overflow-x: auto;
`;

const TaskRow = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  align-items: center;
  font-size: 13px;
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

const ViewModeSelectWrapper = styled.div`
  position: relative;
  background-color: var(--panel);
  border-radius: 4px;
  padding: 0px 10px 0px 0px;
`;

const ViewModeSelect = styled.select`
  font-size: 1rem;
  font-weight: normal;
  max-width: 100%;
  padding: 8px 24px 8px 10px;
  border: none;
  background-color: transparent;

  &:focus {
    outline: none;
    box-shadow: none;
  }

  @media (max-width: 808px) {
    font-size: 0.8rem;
    padding: 6px 12px 6px 8px;
  }
`;

const ChartDashboardWrapper = styled.div`
  display: flex;
  gap: 20px;
  align-items: center;
`;

const TogglePillWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  background-color: var(--panel);
  border-radius: 4px;
  padding: 0px 10px 0px 10px;
  height: 35px;

  @media (max-width: 808px) {
    height: 29px;
  }
`;

const TogglePill = styled.div`
  display: flex;
  align-items: center;
  height: 2em;
`;

const ToggleInput = styled.input`
  display: none;

  &:checked + label {
    background: #47cf73;
  }

  &:checked + label:before {
    box-shadow: -2px 0px 5px rgba(0, 0, 0, 0.2);
    left: 1.6em;
    -webkit-transform: rotate(295deg);
    transform: rotate(295deg);
  }

  @media (max-width: 808px) {
    &:checked + label:before {
      left: 1em;
    }
  }
`;

const TogglePillLabel = styled.label`
  display: block;
  position: relative;
  width: 3em;
  height: 1.6em;
  border-radius: 1em;
  background: #e84d4d;
  box-shadow: inset 0px 0px 5px rgba(0, 0, 0, 0.3);
  cursor: pointer;
  -webkit-transition: background 0.1s ease-in-out;
  transition: background 0.1s ease-in-out;

  &::before {
    content: "";
    display: block;
    width: 1.2em;
    height: 1.2em;
    border-radius: 1em;
    background: var(--surface);
    box-shadow: 2px 0px 5px rgba(0, 0, 0, 0.2);
    position: absolute;
    left: 0.2em;
    top: 0.2em;
    -webkit-transition: all 0.2s ease-in-out;
    transition: all 0.2s ease-in-out;
  }

  @media (max-width: 808px) {
    width: 2em;
    height: 1.2em;

    &::before {
      width: 0.8em;
      height: 0.8em;
    }
  }
`;

const TogglePillText = styled.label`
  font-size: 16px;
  font-weight: 400;

  @media (max-width: 808px) {
    font-size: 0.8rem;
  }
`;

interface Props {
  lists: ListInterface[];
}

const GanttChart: React.FC<Props> = ({ lists }) => {
  const [view, setView] = useState(ViewMode.Day);
  const [columnWidth, setColumnWidth] = useState<number>(45);
  const [isHeader, setIsHeader] = useState(() => window.innerWidth > 808);
  const { projectID } = useParams();

  const viewModeHandler = (modeType: ViewMode) => {
    switch (modeType) {
      case ViewMode.HalfDay:
        setColumnWidth(45);
        break;
      case ViewMode.Day:
        setColumnWidth(45);
        break;
      case ViewMode.Week:
        setColumnWidth(120);
        break;
      case ViewMode.Month:
        setColumnWidth(180);
        break;
      case ViewMode.Year:
        setColumnWidth(360);
        break;
      default:
        setColumnWidth(45);
    }
    setView(modeType);
  };

  const showHeaderHandler = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      setIsHeader(true);
    } else {
      setIsHeader(false);
    }
  };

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
        fontSize="12px"
        viewMode={view}
        listCellWidth={isHeader ? "155px" : ""}
        columnWidth={columnWidth}
      />
    );
  };

  return (
    <Container>
      <Wrapper>
        <ChartDashboardWrapper>
          <ViewModeSelectWrapper>
            <ViewModeSelect
              defaultValue={"Day"}
              onChange={(e) => {
                viewModeHandler(e.target.value as ViewMode);
              }}
            >
              <option>Half Day</option>
              <option>Day</option>
              <option>Week</option>
              <option>Month</option>
              <option>Year</option>
            </ViewModeSelect>
          </ViewModeSelectWrapper>
          <TogglePillWrapper>
            <TogglePillText htmlFor={`${projectID}-gantt-checkbox`}>
              Show Header :
            </TogglePillText>
            <TogglePill>
              <ToggleInput
                type="checkbox"
                id={`${projectID}-gantt-checkbox`}
                checked={isHeader}
                onChange={showHeaderHandler}
              />
              <TogglePillLabel
                htmlFor={`${projectID}-gantt-checkbox`}
              ></TogglePillLabel>
            </TogglePill>
          </TogglePillWrapper>
        </ChartDashboardWrapper>
      </Wrapper>
      <ChartWrapper>{renderDisplayChart()}</ChartWrapper>
    </Container>
  );
};

export default GanttChart;
