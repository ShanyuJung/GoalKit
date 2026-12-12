const { defineConfig } = require("@playwright/test");
const path = require("node:path");

module.exports = defineConfig({
  testDir: ".",
  testMatch: "**/*.spec.cjs",
  timeout: 60_000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3010",
    channel: process.env.GOALKIT_BROWSER_CHANNEL || "chrome",
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: "npm start",
    cwd: path.resolve(__dirname, "../.."),
    url: "http://127.0.0.1:3010",
    timeout: 60_000,
    env: {
      BROWSER: "none",
      HOST: "127.0.0.1",
      PORT: "3010",
      REACT_APP_FIREBASE_API_KEY: "demo-goalkit-browser",
      REACT_APP_FIREBASE_AUTH_DOMAIN: "demo-goalkit-browser.firebaseapp.com",
      REACT_APP_FIREBASE_PROJECT_ID: "demo-goalkit-browser",
      REACT_APP_FIREBASE_APP_ID: "1:123:web:goalkit-browser",
    },
  },
});
