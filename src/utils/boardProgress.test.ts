import { boardProgress } from "./boardProgress";

test("counts explicit completion across lists independently of list names", () => {
  expect(boardProgress([])).toMatchObject({ total: 0, value: 0, percent: 0 });
  expect(boardProgress([
    { id: "doing", title: "Doing", cards: [{ id: "1", title: "Reviewed", complete: true }] },
    { id: "done", title: "Done", cards: [
      { id: "2", title: "Legacy" },
      { id: "3", title: "Pending", complete: false },
    ] },
  ])).toMatchObject({ total: 3, value: 1, percent: 33 });
});
