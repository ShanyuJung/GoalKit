export const firestoreErrorMessage = (error: unknown, fallback = "Please try again later.") => {
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
  switch (code) {
    case "resource-exhausted":
      return "Firestore has reached a usage limit. Please try again later.";
    case "permission-denied":
      return "You do not have access to this data.";
    case "unauthenticated":
      return "Please sign in and try again.";
    case "unavailable":
      return "Firestore is temporarily unavailable. Please try again later.";
    default:
      return fallback;
  }
};
