import { build, createLogger } from "vite";

const logger = createLogger();
await build({ customLogger: logger });
if (logger.hasWarned) {
  console.error("Vite 建置有警告，請修正後再推送。");
  process.exitCode = 1;
}
