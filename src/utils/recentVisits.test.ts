import { clearVisits, recentLinks, rememberVisit } from "./recentVisits";

const room = {
  id: "studio", owner: "alex", title: "Design studio", members: ["alex", "jay"],
  projects: ["Launch", "Portfolio", "Store"].map(title => ({ title, id: title.toLowerCase() })),
};
const other = { ...room, id: "lab", title: "Lab", projects: [] };
const rooms = [room, other];
const titles = () => recentLinks("alex", rooms).map(link => link.title);

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

test("保留最近三筆，不重複記錄看板，從工作區進入看板只佔一筆", () => {
  rememberVisit("alex", "studio");
  rememberVisit("alex", "studio", "store");
  expect(titles()).toEqual(["Store"]);
  rememberVisit("alex", "lab");
  rememberVisit("alex", "studio", "portfolio");
  rememberVisit("alex", "studio", "store");
  expect(titles()).toEqual(["Store", "Portfolio", "Lab"]);
  rememberVisit("alex", "studio", "launch");
  expect(titles()).toEqual(["Launch", "Store", "Portfolio"]);
  expect(localStorage.getItem("goalkit.recent.alex")).not.toContain("Launch");
});

test("沿用最新名稱，移除看板或撤權後不再保留捷徑", () => {
  rememberVisit("alex", "studio", "store");
  rememberVisit("alex", "lab");
  const renamed = { ...room, title: "Studio B", projects: [{ id: "store", title: "Market" }] };
  expect(recentLinks("alex", [renamed])).toEqual([
    { path: "/workspace/studio/project/store", title: "Market", context: "Board · Studio B" },
  ]);
  expect(titles()).toEqual(["Store"]);
  expect(recentLinks("alex", [{ ...room, projects: [] }])).toEqual([]);
  expect(titles()).toEqual([]);
});

test("共用同一個瀏覽器時切換帳號與清除紀錄互不影響", () => {
  rememberVisit("alex", "studio");
  expect(recentLinks("jay", rooms)).toEqual([]);
  rememberVisit("jay", "studio", "launch");
  expect(clearVisits("alex")).toBe(true);
  expect(titles()).toEqual([]);
  expect(recentLinks("jay", rooms)[0].title).toBe("Launch");
});

test("損毀、無效或禁止存取的本機紀錄不影響瀏覽", () => {
  const key = "goalkit.recent.alex";
  localStorage.setItem(key, "broken");
  expect(titles()).toEqual([]);
  localStorage.setItem(key, JSON.stringify([null, { workspaceID: "lab", projectID: 4 }, { workspaceID: "other" }]));
  expect(titles()).toEqual([]);
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  expect(() => rememberVisit("alex", "studio")).not.toThrow();
  expect(titles()).toEqual([]);
});
