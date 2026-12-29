export const memberName = (uid: string, name?: string | null) =>
  name?.trim().slice(0, 80) || `Member ${uid.slice(0, 6)}`;
