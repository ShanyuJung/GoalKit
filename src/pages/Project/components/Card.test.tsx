import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Card from "./Card";

vi.mock("../../../utils/useCurrentTime", () => ({ useCurrentTime: () => 100_000_000 }));

test.each([
  [99_999_999, false, "Overdue"],
  [100_000_000, false, "Due soon"],
  [186_400_000, false, "Due soon"],
  [186_400_001, false, null],
  [99_999_999, true, null],
  [undefined, false, null],
] as const)("期限 %s、完成 %s 時顯示 %s", (deadline, complete, expected) => {
  render(<MemoryRouter>
    <Card cardInfo={{ id: "a", title: "Task", complete, time: { deadline } }}
      members={[]} draggingCards={undefined} />
  </MemoryRouter>);
  const status = screen.queryByText(/Overdue|Due soon/);
  if (expected) expect(status).toHaveTextContent(expected);
  else expect(status).not.toBeInTheDocument();
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
});

test("保留多個標籤、負責人及部分完成的待辦，拖曳者名稱以文字顯示", () => {
  const tags = ["Design", "Review"].map(title => ({ id: title, title, colorCode: "#99ccbb" }));
  const members = ["Alex", "Robin", "Chris"].map(uid => ({ uid, displayName: uid, email: "" }));
  render(<MemoryRouter>
    <Card cardInfo={{ id: "c", title: "Plan", priority: "high", tagsIDs: tags.map(t => t.id), owner: members.map(m => m.uid),
      todo: [{ id: "1", title: "Plan", isDone: true }, { id: "2", title: "Publish", isDone: false }] }}
      members={members} tags={tags} draggingCards={[{ cardID: "c", displayName: "Alex \"A\"" }]} />
  </MemoryRouter>);
  for (const tag of tags) expect(screen.getByTitle(tag.title)).toBeVisible();
  expect(screen.getByText("High priority")).toBeVisible();
  expect(screen.getByTitle("Chris")).toHaveTextContent("+1");
  expect(screen.getByText("Alex \"A\"")).toBeVisible();
  const progress = screen.getByRole("progressbar", { name: "Checklist" });
  expect(progress).toHaveAttribute("aria-valuenow", "1");
  expect(progress).toHaveAttribute("aria-valuemax", "2");
  expect(screen.queryByLabelText("Completed")).not.toBeInTheDocument();
});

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
