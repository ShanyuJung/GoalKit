import { assignedTasks, summarizeTasks, taskBoards } from "./myTasks";

const room = { id: "design", title: "Studio", owner: "me", members: ["me"],
  projects: [{ id: "launch", title: "Website" }] };
const board = [...taskBoards([room]).values()][0];

test("同一工作區重複列出看板只讀一次，不混用其他工作區的路徑", () => {
  const boards = taskBoards([room, room, { ...room, id: "second" }]);
  expect([...boards.keys()]).toEqual(["/workspace/design/project/launch", "/workspace/second/project/launch"]);
});

test("多人指派、重複 ID 只計一次，未指派、其他帳號與格式不符的舊卡排除", () => {
  const card = { id: "a", title: "A", owner: ["me", "other", "me"] };
  expect(assignedTasks([card, card, { ...card, id: "b", owner: ["other"] },
    { ...card, id: "c", owner: undefined }, { ...card, id: "d", owner: "me" as unknown as string[] }], "me"))
    .toEqual([{ id: "a", title: "A", complete: false }]);
});

test("以裝置當地午夜切換日期，包含今天已過時間，排除已勾選及沒有有效期限的卡片", () => {
  const today = new Date(2026, 11, 31).getTime();
  const tomorrow = new Date(2027, 0, 1).getTime();
  const make = (id: string, deadline?: number, complete = false) =>
    ({ id, title: id, owner: ["me"], complete, time: { deadline } });
  const cards = [make("next", tomorrow), make("done", today, true), make("none"), make("last", tomorrow - 1),
    make("start", today), make("past", today - 1), make("invalid", NaN)];
  const tasks = assignedTasks(cards, "me").map(task => ({ ...task, board }));
  const summary = summarizeTasks(tasks, today + 1000);
  expect(summary.all.map(task => task.id)).toEqual(["past", "start", "last", "next", "invalid", "none", "done"]);
  expect(summary.today.map(task => task.id)).toEqual(["start", "last"]);
  expect(summary.completed.map(task => task.id)).toEqual(["done"]);
  expect(summarizeTasks(tasks, tomorrow).today.map(task => task.id)).toEqual(["next"]);
});

test("跨看板相同卡片 ID 仍為兩項，完成率只看勾選", () => {
  const task = { id: "same", title: "In Done", complete: false, board };
  const summary = summarizeTasks([task, { ...task, board: { ...board, id: "other" }, complete: true }], Date.now());
  expect(summary.all).toHaveLength(2);
  expect(summary.completed).toHaveLength(1);
});
