import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { runTransaction, updateDoc } from "firebase/firestore";
import CardDetail from "./CardDetail";

vi.mock("../../../../firebase", () => ({ db: {} }));
vi.mock("firebase/firestore", () => ({
  doc: vi.fn(),
  updateDoc: vi.fn().mockResolvedValue(undefined),
  runTransaction: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("./CardDetailSidebar", () => ({ default: () => null }));

const card = (title: string) => (
  <MemoryRouter initialEntries={["/projects/p/cards/c"]}>
    <Routes>
      <Route path="/projects/:projectID/cards/:cardID" element={
        <CardDetail listsArray={[{ id: "l", title: "List", cards: [{ id: "c", title }] }]}
          onDelete={vi.fn()} onClose={vi.fn()} />
      } />
    </Routes>
  </MemoryRouter>
);

beforeEach(() => vi.clearAllMocks());

test("opening a card and receiving a server refresh do not write to Firestore", async () => {
  const { rerender } = render(card("Initial title"));
  await screen.findByDisplayValue("Initial title");
  rerender(card("Updated by another member"));
  await screen.findByDisplayValue("Updated by another member");
  expect(updateDoc).not.toHaveBeenCalled();
  expect(runTransaction).not.toHaveBeenCalled();
});

test("an explicit title edit starts one transaction", async () => {
  render(card("Initial title"));
  const title = screen.getByDisplayValue("Initial title");
  fireEvent.change(title, { target: { value: "My new title" } });
  await act(async () => { fireEvent.blur(title); });
  expect(runTransaction).toHaveBeenCalledTimes(1);
  expect(updateDoc).not.toHaveBeenCalled();
});
