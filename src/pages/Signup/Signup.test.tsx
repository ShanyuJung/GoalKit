import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import Signup from "./Signup";

const signup = vi.hoisted(() => vi.fn());
vi.mock("../../contexts/AuthContext", () => ({ useAuth: () => ({ currentUser: null, signup }) }));
vi.mock("../../utils/hooks", () => ({ useProgressiveImage: () => null }));

test("an email rejection stays visible until the email changes", async () => {
  signup.mockRejectedValueOnce(Object.assign(new Error("Firebase: Error (auth/invalid-email)."), {
    code: "auth/invalid-email",
  }));
  const { container } = render(<MemoryRouter><Signup /></MemoryRouter>);
  const name = container.querySelector("input[type=text]")!;
  const email = container.querySelector("input[type=email]")!;
  const [password, confirmation] = container.querySelectorAll("input[type=password]");
  fireEvent.change(name, { target: { value: "Member" } });
  fireEvent.change(email, { target: { value: "bad@example.test" } });
  fireEvent.change(password, { target: { value: "password1" } });
  fireEvent.change(confirmation, { target: { value: "password1" } });
  fireEvent.click(screen.getByRole("button", { name: "Signup" }));
  expect(signup).toHaveBeenCalledWith("bad@example.test", "password1", "Member");
  expect(await screen.findByText("Invalid email")).toBeVisible();
  fireEvent.change(password, { target: { value: "password2" } });
  expect(screen.getByText("Invalid email")).toBeVisible();
  fireEvent.change(email, { target: { value: "member@example.test" } });
  expect(screen.queryByText("Invalid email")).not.toBeInTheDocument();
});
