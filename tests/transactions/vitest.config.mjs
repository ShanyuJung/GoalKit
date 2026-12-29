import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/transactions/board.test.mjs"],
    reporters: ["verbose"],
    testTimeout: 120_000,
  },
});
