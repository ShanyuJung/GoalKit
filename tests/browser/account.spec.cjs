const { test, expect } = require("@playwright/test");
const { randomUUID } = require("node:crypto");
const { initializeApp, deleteApp } = require("firebase/app");
const { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, updateProfile } = require("firebase/auth");

async function localAccount(name) {
  const id = randomUUID();
  const projectId = "demo-goalkit-browser";
  const app = initializeApp({ apiKey: projectId, projectId, appId: "1:123:web:goalkit-browser" }, id);
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const email = `alex-${id}@example.test`;
  const password = "local-password";
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName: name });
  return { app, email, password, uid: user.uid };
}

async function inspectPage(page, testInfo, name) {
  for (const [style, width, height, colorScheme] of [
    ["Classic", 1280, 850, "light"], ["Soft", 1280, 850, "light"],
    ["Pixel", 320, 740, "dark"], ["Soft", 740, 360, "dark"],
  ]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
    await page.getByRole("button", { name: "Visual style" }).click();
    await page.getByRole("radio", { name: style }).check();
    await page.keyboard.press("Escape");
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: testInfo.outputPath(`P3-${name}-${style}-${width}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 850 });
}

test("account forms support Enter, field errors, retry and password reset", async ({ page }, testInfo) => {
  await page.goto("/login");
  await inspectPage(page, testInfo, "login");
  const email = page.getByLabel("Email", { exact: true });
  await email.fill("local-only@example.test");
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("wrong-local-password");
  await password.press("Enter");
  await expect(password).toBeFocused();
  await expect(password).toHaveAccessibleDescription(/Could not log in/);
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await inspectPage(page, testInfo, "forgot-password");
  await email.fill("reset@example.test");
  await email.press("Enter");
  await expect(email).toHaveAccessibleDescription(/Could not send/);
  const account = await localAccount("Alex");
  await deleteApp(account.app);
  await email.fill(account.email);
  await email.press("Enter");
  await expect(page.getByRole("status")).toContainText("inbox");
  await page.getByRole("link", { name: "Signup" }).click();
  await inspectPage(page, testInfo, "signup");
  await page.getByRole("button", { name: "Signup", exact: true }).click();
  const name = page.getByLabel("Name", { exact: true });
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription("Enter a name.");
  await name.fill("Alex");
  await email.fill(`alex-${randomUUID()}@example.test`);
  await password.fill("localtest123");
  const confirm = page.getByLabel("Confirm password");
  await confirm.fill("different123");
  await confirm.press("Enter");
  await expect(confirm).toHaveAccessibleDescription("Enter the same password again.");
  await confirm.fill("localtest123");
  await confirm.press("Enter");
  await page.waitForURL("**/dashboard");
});
