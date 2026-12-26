import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import GanttChart from "./GanttChart";
import OwnerDistribution from "./ProgressChart/OwnerDistributionChart";
import TagsDistribution from "./ProgressChart/TagDistributionChart";
import { taskDistribution } from "./ProgressChart/TaskDistributionChart";

afterEach(() => vi.unstubAllGlobals());

vi.mock("gantt-task-react", () => ({
  ViewMode: { HalfDay: "Half Day", Day: "Day", Week: "Week", Month: "Month", Year: "Year" },
  Gantt: ({ tasks, viewMode, columnWidth, listCellWidth }: import("gantt-task-react").GanttProps) => (
    <ul data-scale={viewMode} data-width={columnWidth} data-header={listCellWidth}>
      {tasks.map(task => <li key={task.id}>{task.name}</li>)}
    </ul>
  ),
}));
vi.mock("recharts", () => ({
  BarChart: ({ width, data }: { width: number; data: { name: string; total: number; id: string }[] }) => (
    <ul data-testid="chart" data-width={width}>
      {data.map(item => <li key={item.id}>{item.name} {item.total}</li>)}
    </ul>
  ),
  Bar: () => null,
  CartesianGrid: () => null,
  XAxis: () => null,
  YAxis: () => null,
  Tooltip: () => null,
  Legend: () => null,
}));

test("甘特圖可切換五種刻度與表頭", () => {
  const lists = [{ id: "list", title: "List", cards: [
    { id: "a", title: "A", time: { start: 1, deadline: 86400001 } },
  ] }];
  render(<GanttChart lists={lists} />);
  const chart = screen.getByRole("list");
  expect(screen.getByRole("radio", { name: "Day" })).toBeChecked();
  for (const [name, width] of Object.entries({ Week: 120, Month: 180, Year: 360, "Half Day": 68, Day: 56 })) {
    fireEvent.click(screen.getByRole("radio", { name }));
    expect(chart).toHaveAttribute("data-scale", name);
    expect(chart).toHaveAttribute("data-width", String(width));
  }
  fireEvent.click(screen.getByRole("checkbox", { name: "Show Header" }));
  expect(chart).toHaveAttribute("data-header", "");
});

test("the Gantt chart clears scheduled tasks when the board loses its final list", () => {
  const lists = [{ id: "list", title: "To do", cards: [{
    id: "card", title: "Scheduled card", time: { start: Date.UTC(2026, 11, 13), deadline: Date.UTC(2026, 11, 14) },
  }] }];
  const { rerender } = render(<MemoryRouter><GanttChart lists={lists} /></MemoryRouter>);
  expect(screen.getByText("Scheduled card")).toBeVisible();
  rerender(<MemoryRouter><GanttChart lists={[]} /></MemoryRouter>);
  expect(screen.queryByText("Scheduled card")).not.toBeInTheDocument();
  expect(screen.getByText(/add planning time to generate gantt chart/i)).toBeVisible();
});

test("the distribution charts shrink after removing members and tags", () => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  const members = Array.from({ length: 6 }, (_, index) => ({
    uid: String(index), displayName: `Member ${index}`, email: "",
  }));
  const tags = members.map(member => ({ id: member.uid, title: `Tag ${member.uid}`, colorCode: "#ccc" }));
  const lists = [{ id: "list", title: "To do", cards: [{ id: "card", title: "Assigned", owner: ["0"], tagsIDs: ["0"] }] }];
  const renderCharts = (limit: number) => <>
    <OwnerDistribution lists={lists} members={members.slice(0, limit)} />
    <TagsDistribution lists={lists} tags={tags.slice(0, limit)} />
  </>;
  const { rerender } = render(renderCharts(6));
  const [owners, tagChart] = screen.getAllByTestId("chart");
  const expandedWidths = [owners, tagChart].map(chart => Number(chart.dataset.width));
  rerender(renderCharts(1));
  expect(Number(owners.dataset.width)).toBeLessThan(expandedWidths[0]);
  expect(Number(tagChart.dataset.width)).toBeLessThan(expandedWidths[1]);
  expect(screen.getByText("Member 0 1")).toBeVisible();
  expect(screen.getByText("Tag 0 1")).toBeVisible();
});

test("每張卡片只列入一個狀態，已完成卡片不再列為逾期", () => {
  const cards = [
    { time: { start: 1, deadline: 2 }, complete: true },
    { time: { start: 1, deadline: 2 } },
    { time: { start: 5, deadline: 7 } },
    { time: { start: 1, deadline: 7 } },
    {},
  ].map((card, id) => ({ ...card, id: String(id), title: "Task" }));
  const data = taskDistribution([{ id: "a", title: "Test", cards }], 4);
  expect(Object.values(data).map(item => item.value)).toEqual([1, 1, 1, 1, 1]);
});
