import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import CardFilter from "./CardFilter";
import { filterCards } from "../filterCards";
import type { CardPriority } from "../../../types";

const lists = [
  { id: "a", title: "First", cards: [{ id: "1", title: "Review copy", priority: "high" as const }] },
  { id: "b", title: "Second", cards: [{ id: "2", title: "Review design" }, { id: "3", title: "Design" }] },
];

function Filter({ initial = "Review", empty = false }) {
  const [keyword, setKeyword] = useState(initial);
  const [priority, setPriority] = useState<CardPriority | "all">("all");
  return <CardFilter keyword={keyword} setKeyword={setKeyword} priority={priority} setPriority={setPriority}
    results={filterCards(empty ? [] : lists, keyword, priority)} />;
}

test("清除關鍵字仍保留優先級，關閉選單後可一次清除兩項條件", () => {
  render(<Filter />);
  const trigger = screen.getByRole("button", { name: "Filter Criteria" });
  fireEvent.click(trigger);
  const priority = screen.getByRole("combobox", { name: "Priority" });
  fireEvent.change(priority, { target: { value: "high" } });
  fireEvent.click(screen.getByRole("button", { name: "Clear keyword" }));
  expect(priority).toHaveValue("high");
  fireEvent.keyDown(priority, { key: "Escape" });
  fireEvent.click(screen.getByRole("button", { name: "Clear all filters" }));
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  expect(screen.getByLabelText("Priority")).toHaveValue("all");
});

test("clears a closed filter without opening it or requiring the input to be mounted", () => {
  render(<Filter />);
  const trigger = screen.getByRole("button", { name: "Filter Criteria" });
  fireEvent.click(trigger);
  fireEvent.mouseDown(document.body);
  fireEvent.click(screen.getByRole("button", { name: "Clear all filters" }));
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  expect(screen.getByLabelText("Key word")).toHaveValue("");
});

test("clearing inside the panel keeps it open until Escape", () => {
  render(<Filter />);
  const trigger = screen.getByRole("button", { name: "Filter Criteria" });
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Clear keyword" }));
  const input = screen.getByLabelText("Key word");
  expect(input).toHaveValue("");
  fireEvent.keyDown(input, { key: "Escape" });
  expect(trigger).toHaveFocus();
  expect(input).not.toBeInTheDocument();
});

test("空白關鍵字不啟用篩選，未設定優先級的舊卡片仍可篩選", () => {
  render(<Filter initial="  " />);
  fireEvent.click(screen.getByRole("button", { name: "Filter Criteria" }));
  expect(screen.queryByText(/drag cards/)).not.toBeInTheDocument();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Priority"), { target: { value: "none" } });
  expect(screen.getByText(/drag cards/)).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("2 / 3 shown");
  fireEvent.keyDown(screen.getByLabelText("Priority"), { key: "Escape" });
  expect(screen.queryByRole("button", { name: /Remove keyword/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Remove priority/ }));
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("篩選按欄統計，不改變原始順序，收合後可單獨移除任一條件", () => {
  const results = filterCards(lists, "^REVIEW", "none");
  expect(results.byList).toEqual([[], [lists[1].cards[0]]]);
  expect(results).toMatchObject({ matched: 1, total: 3 });
  expect(filterCards(lists, " ", "all").byList[0]).toBe(lists[0].cards);
  render(<Filter />);
  const trigger = screen.getByRole("button", { name: "Filter Criteria" });
  fireEvent.click(trigger);
  fireEvent.change(screen.getByLabelText("Priority"), { target: { value: "high" } });
  fireEvent.click(trigger);
  expect(screen.getByRole("status")).toHaveTextContent("1 / 3 shown");
  fireEvent.click(screen.getByRole("button", { name: /Remove priority/ }));
  expect(trigger).toHaveFocus();
  expect(screen.getByRole("status")).toHaveTextContent("2 / 3 shown");
  fireEvent.click(screen.getByRole("button", { name: "Remove keyword: Review" }));
  expect(screen.queryByRole("group", { name: "Active filters" })).not.toBeInTheDocument();
});

test("空看板、零筆符合與未完成的搜尋式有不同提示", () => {
  const { rerender } = render(<Filter initial="other" />);
  expect(screen.getByRole("status")).toHaveTextContent("No matching cards");
  expect(screen.getByRole("status")).toHaveTextContent("0 / 3");
  rerender(<Filter empty />);
  expect(screen.getByRole("status")).toHaveTextContent("No cards yet");
  rerender(<Filter />);
  fireEvent.click(screen.getByRole("button", { name: "Filter Criteria" }));
  const input = screen.getByLabelText("Key word");
  fireEvent.change(input, { target: { value: "[" } });
  expect(screen.getByRole("status")).toHaveTextContent("Invalid pattern");
  expect(input).toHaveAttribute("aria-invalid", "true");
  fireEvent.click(screen.getByRole("button", { name: "Clear keyword" }));
  expect(input).toHaveFocus();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
