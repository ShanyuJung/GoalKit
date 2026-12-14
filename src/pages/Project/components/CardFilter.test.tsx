import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import CardFilter from "./CardFilter";

function Filter() {
  const [keyword, setKeyword] = useState("Review");
  return <CardFilter keyword={keyword} setKeyword={setKeyword} />;
}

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
