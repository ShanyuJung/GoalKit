import { act, fireEvent, render, screen } from "@testing-library/react";
import NewCard from "./NewCard";

test("a failed save keeps the draft and can be retried", async () => {
  const onSubmit = jest.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  render(<NewCard onSubmit={onSubmit} parentID="list" />);
  const input = screen.getByPlaceholderText("+ Add new card") as HTMLTextAreaElement;
  const form = input.closest("form") as HTMLFormElement;
  fireEvent.change(input, { target: { value: "Card draft" } });

  await act(async () => { fireEvent.submit(form); });
  expect(input.value).toBe("Card draft");

  await act(async () => { fireEvent.submit(form); });
  expect(onSubmit).toHaveBeenNthCalledWith(2, "Card draft", "list");
  expect(input.value).toBe("");
});
