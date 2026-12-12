import { firestoreErrorMessage } from "./firestoreErrorMessage";

test("usage limits have a separate message from permissions and availability", () => {
  expect(firestoreErrorMessage({ code: "resource-exhausted" })).toMatch(/usage limit/i);
  expect(firestoreErrorMessage({ code: "permission-denied" })).toMatch(/do not have access/i);
  expect(firestoreErrorMessage({ code: "unauthenticated" })).toMatch(/sign in/i);
  expect(firestoreErrorMessage({ code: "unavailable" })).toMatch(/temporarily unavailable/i);
});

test("unknown errors use the supplied message without exposing raw details", () => {
  const fallback = "Could not load the workspace.";
  expect(firestoreErrorMessage(new Error("raw error"), fallback)).toBe(fallback);
  expect(firestoreErrorMessage(null, fallback)).toBe(fallback);
});
