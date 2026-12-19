import type { CardInterface, WorkspaceInterface } from "../../types";

export type TaskBoard = {
  id: string;
  workspaceID: string;
  workspace: string;
  title: string;
  path: string;
};
export type MyTask = {
  id: string;
  title: string;
  complete: boolean;
  deadline?: number;
};

export function taskBoards(rooms: WorkspaceInterface[]) {
  const boards = new Map<string, TaskBoard>();
  for (const room of rooms) {
    for (const project of room.projects ?? []) {
      if (!project?.id || typeof project.id !== "string" || project.id.includes("/") ||
        typeof project.title !== "string") continue;
      const path = `/workspace/${encodeURIComponent(room.id)}/project/${encodeURIComponent(project.id)}`;
      boards.set(path, { id: project.id, workspaceID: room.id, workspace: room.title, title: project.title, path });
    }
  }
  return boards;
}

export function assignedTasks(cards: CardInterface[], uid: string): MyTask[] {
  const tasks = new Map<string, MyTask>();
  for (const card of cards) {
    if (!Array.isArray(card?.owner) || !card.owner.includes(uid) || typeof card.id !== "string" || !card.id ||
      typeof card.title !== "string") continue;
    const deadline = card.time?.deadline;
    tasks.set(card.id, {
      id: card.id, title: card.title, complete: card.complete === true,
      deadline: typeof deadline === "number" && Number.isFinite(new Date(deadline).getTime()) ? deadline : undefined,
    });
  }
  return [...tasks.values()];
}

export function summarizeTasks(tasks: (MyTask & { board: TaskBoard })[], now: number) {
  // Local calendar days can contain 23 or 25 hours.
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(start.getDate() + 1);
  const all = tasks.map(task => ({
    ...task,
    dueToday: !task.complete && task.deadline !== undefined &&
      task.deadline >= start.getTime() && task.deadline < end.getTime(),
  })).sort((a, b) => Number(a.complete) - Number(b.complete)
    || (a.deadline ?? Infinity) - (b.deadline ?? Infinity)
    || a.title.localeCompare(b.title));
  return { all, today: all.filter(task => task.dueToday), completed: all.filter(task => task.complete) };
}
