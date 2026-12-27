const day = { month: "short", day: "numeric" } as const;
const full = { ...day, year: "numeric" } as const;
const clock = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } as const;

export const utcDate = new Intl.DateTimeFormat("en-US", { ...full, timeZone: "UTC" });
export const utcDateTime = new Intl.DateTimeFormat("en-US", { ...full, ...clock, timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("en-US", { ...day, timeZone: "UTC" });

export const localDate = new Intl.DateTimeFormat("en-US", full);
export const localDateTime = new Intl.DateTimeFormat("en-US", { ...full, ...clock });

export function isScheduleDate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(new Date(value).getTime());
}

// 看板只在起訖都屬於今年時省略年份。舊卡片可能只有截止時間。
export function scheduleRange(start: number | undefined, deadline: number, compactAt?: number) {
  const first = isScheduleDate(start) && start <= deadline ? start : deadline;
  const year = compactAt === undefined ? undefined : new Date(compactAt).getUTCFullYear();
  const compact = year !== undefined && new Date(first).getUTCFullYear() === year &&
    new Date(deadline).getUTCFullYear() === year;
  return `${(compact ? shortDate : utcDate).formatRange(first, deadline)} UTC`;
}
