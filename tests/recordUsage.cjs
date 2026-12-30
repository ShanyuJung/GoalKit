const { appendFileSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");

const folder = join(__dirname, "..", "coverage");
let started = false;

// The caller supplies fixed scenario names and counts, never documents or account IDs.
module.exports = function recordUsage(operation, size, attempts, markers = 0) {
  const sum = key => attempts.reduce((total, attempt) => total + attempt[key], 0);
  const counts = {
    reads: sum("reads"), writes: sum("writes"), deletes: sum("deletes"),
    markers, retries: Math.max(0, attempts.length - 1),
  };
  const row = { time: new Date().toISOString(), operation, size, ...counts };
  mkdirSync(folder, { recursive: true });
  appendFileSync(join(folder, "firestore-usage.jsonl"), JSON.stringify(row) + "\n");

  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (!summary) return;
  if (!started) {
    appendFileSync(summary, [
      "### Firestore 模擬器交易量測",
      "包含重試，拖曳標記另計。未計規則與監聽，不能代表正式配額。",
      "",
      "| 操作 | 卡片數 | 讀取 | 寫入 | 刪除 | 標記 | 重試 |",
      "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
      "",
    ].join("\n"));
    started = true;
  }
  appendFileSync(summary, "| " + [operation, size, ...Object.values(counts)].join(" | ") + " |\n");
};
