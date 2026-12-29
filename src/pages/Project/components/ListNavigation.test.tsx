import { act, fireEvent, render, screen } from "@testing-library/react";
import ListNavigation from "./ListNavigation";

const lists = ["Inbox", "Review", "Review"].map((title, i) => ({ id: String(i), title, cards: [] }));

function setup() {
  const scroller = document.createElement("div");
  let width = 390;
  let resize = () => {};
  const disconnect = vi.fn();
  vi.stubGlobal("ResizeObserver", class {
    constructor(callback: () => void) { resize = callback; }
    observe() {}
    disconnect = disconnect;
  });
  const scrollTo = vi.fn(({ left }: ScrollToOptions) => { scroller.scrollLeft = left ?? 0; });
  Object.defineProperties(scroller, {
    clientWidth: { get: () => width }, scrollWidth: { value: 1200 }, scrollTo: { value: scrollTo },
  });
  for (const [i, list] of lists.entries()) {
    const column = document.createElement("div");
    column.dataset.listId = list.id;
    Object.defineProperty(column, "offsetLeft", { value: 8 + i * 330 });
    scroller.append(column);
  }
  scroller.append(document.createElement("div"));
  const ref = { current: scroller };
  const view = (dragging: boolean) => <ListNavigation lists={lists} scrollerRef={ref} dragging={dragging} />;
  const result = render(view(false));
  // jsdom 不套用手機媒體查詢或計算元素寬度。
  const nav = screen.getByRole("navigation", { hidden: true });
  nav.style.display = "grid";
  Object.defineProperty(nav, "offsetWidth", { value: 350 });
  act(() => resize());
  return {
    ...result, view, scrollTo, disconnect,
    scroll: (left: number) => fireEvent.scroll(scroller, { target: { scrollLeft: left } }),
    resize: () => act(() => { width = 740; resize(); }),
    jump: screen.getByRole("combobox", { name: "Jump to list" }),
  };
}

afterEach(() => vi.unstubAllGlobals());

test("依欄位位置找出最近一欄，同名欄可分開跳轉，新增欄入口不列入計數", () => {
  const { jump, scroll, scrollTo, resize, unmount, disconnect } = setup();
  expect(screen.getByRole("button", { name: "Previous list" })).toBeDisabled();
  scroll(150);
  expect(jump).toHaveValue("0");
  scroll(190);
  expect(jump).toHaveValue("1");
  expect(scrollTo).not.toHaveBeenCalled();
  resize();
  fireEvent.change(jump, { target: { value: "2" } });
  expect(scrollTo).toHaveBeenCalledWith({ left: 460, top: 0 });
  expect(screen.getByText("3/3")).toBeVisible();
  expect(screen.getByRole("button", { name: "Next list" })).toBeDisabled();
  unmount();
  expect(disconnect).toHaveBeenCalledOnce();
});

test("拖曳期間持續顯示捲動位置，停用跳欄且不回捲", () => {
  const { jump, scroll, scrollTo, rerender, view } = setup();
  rerender(view(true));
  expect(jump).toBeDisabled();
  scroll(330);
  expect(jump).toHaveValue("1");
  fireEvent.click(screen.getByRole("button", { name: "Next list" }));
  expect(scrollTo).not.toHaveBeenCalled();
  rerender(view(false));
  expect(jump).toHaveValue("1");
  expect(jump).toBeEnabled();
});
