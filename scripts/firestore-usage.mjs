import { appendFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";

const minute = 60_000;
const operations = ["read", "write", "delete"];

// Use one common interval for all DELTA series. Monitoring can lag by four minutes.
export async function readUsage(client, project, now = Date.now()) {
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project)) throw new Error("請指定 Firebase 專案 ID。");
  const end = Math.floor(now / minute) * minute - 5 * minute;
  const startTime = new Date(end - 24 * 60 * minute).toISOString();
  const endTime = new Date(end).toISOString();
  const result = { startTime, endTime };
  for (const operation of operations) {
    const metric = "firestore.googleapis.com/document/" + operation + "_count";
    let total = 0;
    let samples = 0;
    let pageToken;
    do {
      const { body } = await client.get(`/projects/${project}/timeSeries`, {
        queryParams: {
          filter: `metric.type="${metric}" AND resource.type="firestore_instance" AND resource.labels.project_id="${project}"`,
          "interval.startTime": startTime,
          "interval.endTime": endTime,
          ...(pageToken && { pageToken }),
        },
      });
      if (body.executionErrors?.length || body.unreachable?.length) throw new Error("監控資料不完整。");
      for (const series of body.timeSeries ?? []) {
        if (series.metricKind !== "DELTA") throw new Error("監控指標格式已變更。");
        for (const point of series.points ?? []) {
          const value = Number(point.value.int64Value);
          if (!Number.isSafeInteger(value) || value < 0) throw new Error("監控數值無效。");
          total += value;
          samples++;
        }
      }
      pageToken = body.nextPageToken;
    } while (pageToken);
    result[operation] = samples ? total : null;
  }
  return result;
}

async function main() {
  const [project, mode, ...extra] = process.argv.slice(2);
  if (!project || (mode && mode !== "--watch") || extra.length) {
    throw new Error("用法為 npm run usage -- <專案 ID> [--watch]");
  }
  // Reuse the pinned CLI's local login. Never print, export or persist its credentials.
  const require = createRequire(new URL("../tests/security/package.json", import.meta.url));
  const auth = require("./node_modules/firebase-tools/lib/auth");
  const { Client } = require("./node_modules/firebase-tools/lib/apiv2");
  const account = auth.getGlobalDefaultAccount();
  if (!account) throw new Error("請先登入 Firebase CLI。");
  auth.setActiveAccount({}, account);
  const client = new Client({ urlPrefix: "https://monitoring.googleapis.com", apiVersion: "v3" });
  do {
    const report = await readUsage(client, project);
    console.log(`${project}　${report.startTime} 至 ${report.endTime}`);
    console.table({ 讀取: report.read ?? "無資料", 寫入: report.write ?? "無資料", 刪除: report.delete ?? "無資料" });
    if (!mode) break;
    const folder = new URL("../coverage/", import.meta.url);
    mkdirSync(folder, { recursive: true });
    appendFileSync(new URL(`firestore-cloud-${project}.jsonl`, folder), JSON.stringify(report) + "\n");
    await delay(15 * minute);
  } while (true);
}

if (import.meta.main) {
  main().catch(error => {
    console.error(error.status ? `Cloud Monitoring 查詢失敗（HTTP ${error.status}）。請核對專案與讀取權限。` : error.message);
    process.exitCode = 1;
  });
}
