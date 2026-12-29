import type { WorkspaceInterface } from "../types";

type Visit = { workspaceID: string; projectID?: string };
export type RecentLink = { path: string; title: string; context: string };

const key = (uid: string) => `goalkit.recent.${uid}`;
const limit = 3;

function read(uid: string): Visit[] {
  try {
    const entries: unknown = JSON.parse(localStorage.getItem(key(uid)) ?? "[]");
    if (!Array.isArray(entries)) return [];
    return entries.slice(0, limit).flatMap(entry => {
      if (!entry || typeof entry.workspaceID !== "string" || !entry.workspaceID) return [];
      const { workspaceID, projectID } = entry;
      if (projectID !== undefined && (typeof projectID !== "string" || !projectID)) return [];
      return [{ workspaceID, projectID }];
    });
  } catch {
    return [];
  }
}

function save(uid: string, visits: Visit[]) {
  try {
    if (visits.length) localStorage.setItem(key(uid), JSON.stringify(visits));
    else localStorage.removeItem(key(uid));
    return true;
  } catch {
    return false;
  }
}

export function rememberVisit(uid: string, workspaceID: string, projectID?: string) {
  // Opening a board replaces the workspace shortcut used to reach it.
  const others = read(uid).filter(visit => visit.workspaceID !== workspaceID ||
    (visit.projectID && visit.projectID !== projectID));
  save(uid, [{ workspaceID, projectID }, ...others].slice(0, limit));
}

export function clearVisits(uid: string) {
  return save(uid, []);
}

// Only call with the signed-in user's full, server-confirmed workspace list.
export function recentLinks(uid: string, rooms: WorkspaceInterface[]): RecentLink[] {
  const visits = read(uid);
  const kept: Visit[] = [];
  const links: RecentLink[] = [];
  for (const visit of visits) {
    const room = rooms.find(item => item.id === visit.workspaceID);
    if (!room) continue;
    const board = room.projects?.find(item => item.id === visit.projectID);
    if (visit.projectID && !board) continue;
    const root = `/workspace/${encodeURIComponent(room.id)}`;
    const path = board ? `${root}/project/${encodeURIComponent(board.id)}` : root;
    if (links.some(link => link.path === path)) continue;
    links.push({ path, title: board?.title ?? room.title, context: board ? `Board · ${room.title}` : "Workspace" });
    kept.push(visit);
  }
  if (kept.length !== visits.length) save(uid, kept);
  return links;
}
