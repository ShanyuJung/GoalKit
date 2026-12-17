import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Card from "./Card";

test("看板隱藏短編號，保留完成狀態、標籤與待辦進度", () => {
  const { container } = render(<MemoryRouter>
    <Card cardInfo={{ id: "abcdef99", title: "Launch", complete: true, tagsIDs: ["t"],
      todo: [{ id: "a", title: "Review", isDone: true }] }}
      tags={[{ id: "t", title: "Design", colorCode: "#559988" }]} members={[]} draggingCards={undefined} />
  </MemoryRouter>);
  expect(container.textContent).not.toMatch(/ABCDEF/i);
  expect(screen.getByText("Launch")).toBeVisible();
  expect(screen.getByText("Design")).toBeVisible();
  expect(screen.getByLabelText("Completed")).toBeVisible();
  expect(screen.getByText("1/1")).toBeVisible();
});
