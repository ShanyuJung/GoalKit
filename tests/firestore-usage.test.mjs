import assert from "node:assert/strict";
import { test } from "node:test";
import { readUsage } from "../scripts/firestore-usage.mjs";

const series = (...values) => ({
  metricKind: "DELTA", points: values.map(number => ({ value: { int64Value: String(number) } })),
});

test("三項指標共用時間窗，合併分頁和多個序列，區分零和缺資料", async () => {
  const pages = [
    { timeSeries: [series(2, 3), series(4)], nextPageToken: "more" },
    { timeSeries: [series(5)] }, { timeSeries: [series(0)] }, {},
  ];
  const calls = [];
  const client = { get: async (path, { queryParams }) => {
    assert.equal(path, "/projects/demo-goalkit/timeSeries");
    calls.push(queryParams);
    return { body: pages.shift() };
  } };
  const report = await readUsage(client, "demo-goalkit", Date.parse("2026-12-30T10:15:22Z"));
  assert.deepEqual(report, {
    startTime: "2026-12-29T10:10:00.000Z", endTime: "2026-12-30T10:10:00.000Z",
    read: 14, write: 0, delete: null,
  });
  assert.equal(calls[1].pageToken, "more");
  assert.equal(calls[2].pageToken, undefined);
  for (const call of calls) {
    assert.equal(call["interval.startTime"], report.startTime);
    assert.equal(call["interval.endTime"], report.endTime);
    assert.match(call.filter, /resource.labels.project_id="demo-goalkit"/);
  }
});

test("拒絕無效專案和不完整回應", async () => {
  await assert.rejects(readUsage({}, "../demo-goalkit"), /專案 ID/);
  await assert.rejects(readUsage({ get: async () => ({ body: { executionErrors: [{}] } }) }, "demo-goalkit"), /不完整/);
});
