import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), svgr()],
  envPrefix: ["REACT_APP_FIREBASE_", "REACT_APP_DATABASE_URL"],
  server: { port: 3000 },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            { name: "firebase-firestore", test: /[\\/]node_modules[\\/]@firebase[\\/]firestore[\\/]/, priority: 1 },
            { name: "firebase-auth", test: /[\\/]node_modules[\\/]@firebase[\\/]auth[\\/]/, priority: 1 },
            { name: "firebase-core", test: /[\\/]node_modules[\\/](@firebase[\\/]|idb[\\/]|tslib[\\/])/ },
          ],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    ...(process.env.GOALKIT_SLOW_TESTS === "1" && {
      pool: "vmThreads",
      maxWorkers: 2,
      testTimeout: 30000,
      hookTimeout: 30000,
      teardownTimeout: 60000,
    }),
    globals: true,
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/setupTests.ts"],
  },
});
