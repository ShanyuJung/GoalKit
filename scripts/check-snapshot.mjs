import { execFileSync, execSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const revision = process.argv[2];
const staged = revision === "staged";
const directory = mkdtempSync(join(tmpdir(), "goalkit-"));
const gitEnv = { ...process.env };

try {
  // 推送時使用獨立索引，保留開發者目前暫存的變更。
  if (!staged) {
    gitEnv.GIT_INDEX_FILE = join(directory, ".git-index");
    execFileSync("git", ["read-tree", revision], { env: gitEnv });
  }
  const prefix = directory.replaceAll("\\", "/") + "/";
  execFileSync("git", ["checkout-index", "--all", "--prefix=" + prefix], { env: gitEnv });
  symlinkSync(resolve("node_modules"), join(directory, "node_modules"), "junction");
  execSync(staged ? "npm run check" : "npm run check:push", {
    cwd: directory,
    stdio: "inherit",
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rmSync(directory, { recursive: true, force: true });
}
