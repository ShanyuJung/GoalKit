import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import CardFilter from "./CardFilter";
import type { CardPriority } from "../../../types";

function Filter() {
  const [keyword, setKeyword] = useState("Review");
  const [priority, setPriority] = useState<CardPriority | "all">("all");
  return <CardFilter keyword={keyword} setKeyword={setKeyword} priority={priority} setPriority={setPriority} />;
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
  fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  expect(screen.getByLabelText("Priority")).toHaveValue("all");
});

test("clears a closed filter without opening it or requiring the input to be mounted", () => {
  render(<Filter />);
  const trigger = screen.getByRole("button", { name: "Filter Criteria" });
  fireEvent.click(trigger);
  fireEvent.mouseDown(document.body);
  fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));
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
