import { isScheduleDate, scheduleRange, utcDateTime } from "./scheduleDates";

const now = Date.UTC(2026, 11, 31, 23, 59);
const midnight = now + 60_000;

test("看板同年縮寫、跨年兩端保留年份，UTC 午夜顯示 00:00", () => {
  expect(scheduleRange(Date.UTC(2026, 11, 21), now, now)).toMatch(/^Dec 21.*31 UTC$/);
  expect(scheduleRange(now, midnight, now)).toMatch(/^Dec 31, 2026.*Jan 1, 2027 UTC$/);
  expect(scheduleRange(now, now, midnight)).toBe("Dec 31, 2026 UTC");
  expect(utcDateTime.format(midnight)).toMatch(/^Jan 1, 2027.*00:00$/);
});

test("同一天不重複顯示，舊卡片缺少有效開始日仍顯示截止日", () => {
  const deadline = Date.UTC(2028, 1, 29, 17);
  for (const start of [undefined, NaN, deadline + 1, deadline - 60_000]) {
    expect(scheduleRange(start, deadline)).toBe("Feb 29, 2028 UTC");
  }
  expect(isScheduleDate(0)).toBe(true);
  for (const invalid of [null, undefined, "2027", NaN, Infinity, 9e15]) {
    expect(isScheduleDate(invalid)).toBe(false);
  }
});
