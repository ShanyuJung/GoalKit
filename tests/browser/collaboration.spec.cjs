const { test, expect } = require("@playwright/test");
const { checkThemes } = require("./appearance.cjs");
const recordUsage = require("../recordUsage.cjs");
const { initializeApp, deleteApp } = require("firebase/app");
const { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, updateProfile } = require("firebase/auth");
const { connectFirestoreEmulator, doc, getDocFromServer, getFirestore, serverTimestamp, setDoc, updateDoc, writeBatch } = require("firebase/firestore");
const { randomUUID } = require("node:crypto");
const { readFile, readdir, stat } = require("node:fs/promises");
const { gzipSync } = require("node:zlib");
const path = require("node:path");

const projectId = "demo-goalkit-browser";
const password = "local-only-password";

function watchBrowser(page, problems) {
  page.on("pageerror", error => problems.push(error.message));
  page.on("response", response => {
    if (response.status() >= 400) {
      const { origin, pathname } = new URL(response.url());
      problems.push(`HTTP ${response.status()} ${origin}${pathname}`);
    }
  });
  page.on("console", message => {
    if (message.type() === "warning" || message.type() === "error") {
      problems.push(`${page.url()} ${message.text()}`);
    }
  });
}

test("the example card bounces three times with decreasing height and respects reduced motion", async ({ page }) => {
  const problems = [];
  watchBrowser(page, problems);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const card = page.getByRole("group", { name: "Design the pricing page", exact: true });
  await expect(card).toBeVisible();
  await expect(card).not.toHaveCSS("animation-name", "none");
  await expect(card).toHaveCSS("animation-iteration-count", "1");
  const peaks = await card.evaluate(el => {
    const animation = el.getAnimations()[0];
    const frames = animation.effect.getKeyframes();
    const { delay, duration } = animation.effect.getTiming();
    animation.pause();
    const heights = frames.filter(frame => frame.transform).map(frame => {
      animation.currentTime = delay + duration * frame.computedOffset;
      return -new DOMMatrix(getComputedStyle(el).transform).m42;
    });
    animation.play();
    return heights.filter((height, i) => height > heights[i - 1] && height > heights[i + 1]);
  });
  expect(peaks).toHaveLength(3);
  expect(peaks[0]).toBeGreaterThan(peaks[1]);
  expect(peaks[1]).toBeGreaterThan(peaks[2]);
  expect(peaks[2]).toBeGreaterThan(0);
  await card.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  await expect(card).toHaveCSS("transform", "none");
  const heading = page.getByRole("heading", { name: /Assign tasks.*See progress/ });
  const secondLine = heading.getByText("See progress.");
  await expect(secondLine).not.toHaveCSS("animation-name", "none");
  await heading.hover();
  await expect.poll(() => secondLine.evaluate(el => getComputedStyle(el, "::after").transform)).toBe("matrix(1, 0, 0, 1, 0, 0)");
  await card.hover();
  await expect(card).not.toHaveCSS("transform", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(secondLine).toHaveCSS("animation-name", "none");
  await expect(card).toHaveCSS("transform", "none");
  await expect(card).toHaveCSS("animation-name", "none");
  await expect(card).toHaveCSS("opacity", "1");
  expect(problems).toEqual([]);
});

test("homepage demo separates moving from completing, restores focus and resets locally", async ({ page }, testInfo) => {
  const problems = [];
  watchBrowser(page, problems);
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("/");
  const demo = page.getByRole("figure", { name: "Example board" });
  const title = demo.getByText("Design the pricing page", { exact: true });
  const move = demo.getByRole("combobox", { name: "Move Design the pricing page to" });
  const progress = demo.getByRole("progressbar", { name: "Example progress" });
  const feedback = demo.getByRole("status");
  const hint = demo.getByText("Check a task to update progress.");
  const count = demo.locator('[aria-live="polite"]');
  await expect(feedback).toContainText("Drag a card or pick a column.");
  await expect(count).toHaveText("1 of 3 complete");
  await expect(demo.getByRole("group", { name: "Design the pricing page", exact: true })).toHaveCSS("animation-name", "none");
  await expect(progress).toHaveJSProperty("value", 1);
  await title.dragTo(demo.getByRole("heading", { name: /Done/ }));
  await expect(move).toHaveValue("2");
  await expect(feedback).toContainText("Moved to Done. Still 1 of 3.");
  await expect(count).toHaveText("1 of 3 complete");
  await expect(progress).toHaveJSProperty("value", 1);
  await move.press("ArrowUp");
  await expect(move).toHaveValue("1");
  await expect(move).toBeFocused();
  await expect(feedback).toContainText("Moved to In progress. Still 1 of 3.");
  await demo.getByRole("checkbox", { name: "Complete Design the pricing page" }).press("Space");
  await expect(count).toHaveText("2 of 3 complete");
  await expect(feedback).toContainText("Drag a card or pick a column.");
  await expect(progress).toHaveJSProperty("value", 2);
  await demo.getByRole("button", { name: "Reset" }).click();
  await expect(progress).toHaveJSProperty("value", 1);
  await expect(move).toHaveValue("1");
  for (const style of ["Classic", "Pixel", "Soft"]) {
    await page.getByRole("button", { name: "Visual style" }).click();
    await page.getByRole("radio", { name: style }).check();
    await page.keyboard.press("Escape");
    for (const [width, height] of [[1440, 900], [940, 900], [390, 844], [320, 568], [740, 360]]) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme: width === 320 ? "dark" : "light" });
      await checkThemes(page, width, { action: page.getByRole("link", { name: /Get Started/ }), feedback, hint, count }, async () => {
        if (height > 360) {
          await expect(feedback).toBeInViewport({ ratio: 1 });
          await expect(hint).toBeInViewport({ ratio: 1 });
          await expect(demo.getByRole("checkbox", { name: "Complete Review launch copy" })).toBeInViewport({ ratio: 1 });
        }
      });
      await expect(page.getByRole("link", { name: /Get Started/ })).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const first = await demo.getByRole("group", { name: "To do", exact: true }).boundingBox();
      const last = await demo.getByRole("group", { name: "Done", exact: true }).boundingBox();
      if (width <= 556) expect(last.y).toBeGreaterThan(first.y + first.height);
      else expect(last.x).toBeGreaterThan(first.x + first.width);
      await expect(title.locator("..").locator("..")).toHaveCSS("cursor", "grab");
      await page.mouse.move(1, 1);
      if (width === 390 || width === 320 || width === 1440) {
        await page.screenshot({ path: testInfo.outputPath(`First-${style}-${width}.png`) });
      }
      await page.screenshot({ path: testInfo.outputPath(`Home-${style}-${width}.png`), fullPage: true });
      if (height === 360) {
        await feedback.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - 80));
        await expect(feedback).toBeInViewport({ ratio: 1 });
        await expect(hint).toBeInViewport({ ratio: 1 });
        await expect(demo.getByRole("checkbox", { name: "Complete Review launch copy" })).toBeInViewport({ ratio: 1 });
        await page.evaluate(() => window.scrollTo(0, 0));
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await move.press("ArrowDown");
  await expect(move).toHaveValue("2");
  await expect(move).toBeFocused();
  await expect(feedback).toContainText("Moved to Done. Still 1 of 3.");
  await expect(progress).toHaveJSProperty("value", 1);
  await demo.screenshot({ path: testInfo.outputPath("moved.png") });
  await page.keyboard.press("Shift+Tab");
  const checkbox = demo.getByRole("checkbox", { name: "Complete Design the pricing page" });
  await expect(checkbox).toBeFocused();
  await page.keyboard.press("Space");
  await expect(progress).toHaveJSProperty("value", 2);
  await expect(count).toHaveText("2 of 3 complete");
  await demo.screenshot({ path: testInfo.outputPath("checked.png") });
  await page.keyboard.press("Space");
  await expect(count).toHaveText("1 of 3 complete");
  await move.selectOption("0");
  await expect(move).toHaveValue("0");
  await page.reload();
  await expect(move).toHaveValue("1");
  await expect(feedback).toContainText("Drag a card or pick a column.");
  expect(problems).toEqual([]);
});

test("an unknown URL redirects to the home page", async ({ page }) => {
  const problems = [];
  watchBrowser(page, problems);
  await page.goto("/unknown-route");
  await page.waitForURL("/");
  await expect(page).toHaveTitle("GoalKit");
  expect(problems).toEqual([]);
});

test("the production build serves lazy public routes within the JavaScript size limit", async ({ page }, testInfo) => {
  const { build, createLogger, preview } = await import("vite");
  const root = path.resolve(__dirname, "../..");
  const outDir = testInfo.outputPath("dist");
  const problems = [];
  const define = Object.fromEntries(Object.entries({
    API_KEY: projectId, AUTH_DOMAIN: `${projectId}.firebaseapp.com`, PROJECT_ID: projectId, APP_ID: "1:123:web:goalkit-browser",
  }).map(([key, value]) => [`import.meta.env.REACT_APP_FIREBASE_${key}`, JSON.stringify(value)]));
  const logger = createLogger();
  const customLogger = {
    ...logger,
    warn(message, options) {
      problems.push(message);
      logger.warn(message, options);
    },
    warnOnce(message, options) {
      problems.push(message);
      logger.warnOnce(message, options);
    },
    error(message, options) {
      problems.push(message);
      logger.error(message, options);
    },
  };
  await build({ root, define, customLogger, build: { outDir } });
  const assetsDir = path.join(outDir, "assets");
  const files = await readdir(assetsDir);
  for (const file of files.filter(name => name.endsWith(".js"))) {
    expect((await stat(path.join(assetsDir, file))).size, file).toBeLessThanOrEqual(500_000);
  }

  const server = await preview({ root, build: { outDir }, preview: { host: "127.0.0.1", port: 0, strictPort: true } });
  try {
    watchBrowser(page, problems);
    const loadedScripts = [];
    page.on("response", response => {
      if (response.request().resourceType() === "script") loadedScripts.push(new URL(response.url()).pathname);
    });
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    await page.goto(origin);
    await expect(page.getByRole("heading", { name: /Assign tasks.*See progress/ })).toBeVisible();
    const demo = page.getByRole("figure", { name: "Example board" });
    const move = demo.getByRole("combobox", { name: "Move Design the pricing page to" });
    await move.selectOption("2");
    await expect(move).toHaveValue("2");
    await expect(move).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(demo.getByRole("checkbox", { name: "Complete Design the pricing page" })).toBeFocused();
    await page.keyboard.press("Space");
    await expect(demo.locator('[aria-live="polite"]')).toHaveText("2 of 3 complete");
    const home = new Set(loadedScripts.filter(file => file.startsWith("/assets/")));
    expect(home.size).toBeGreaterThan(0);
    let compressed = 0;
    for (const file of home) compressed += gzipSync(await readFile(path.join(assetsDir, path.basename(file)))).length;
    expect(compressed).toBeLessThan(298_711);
    expect(loadedScripts.filter(file => /\/(?:firebase-firestore|Project|Chart|ProgressChart|GanttChart|Login|Signup)-/.test(file))).toEqual([]);
    await page.goto(`${origin}/login`);
    await expect(page.getByRole("button", { name: "Login", exact: true })).toBeVisible();
    await page.goto(`${origin}/signup`);
    await expect(page.getByRole("button", { name: "Signup", exact: true })).toBeVisible();
    expect(loadedScripts.filter(file => file.includes("/firebase-firestore-"))).toEqual([]);
    expect(loadedScripts.some(file => file.includes("/Login-"))).toBe(true);
    expect(loadedScripts.some(file => file.includes("/Signup-"))).toBe(true);
    expect(problems).toEqual([]);
  } finally {
    await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()));
  }
});

async function createAccount(app, name, suffix) {
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const email = `${name.toLowerCase()}-${suffix}@example.test`;
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName: name });
  return { email, uid: user.uid };
}

async function signIn(page, email) {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await page.waitForURL("**/dashboard");
}

async function login(page, email, boardTitle = "Test board", cardTitle = "Original card") {
  await signIn(page, email);
  const current = page.locator('nav [aria-current="page"]');
  await expect(current).toHaveText("Workspace");
  await page.getByText("Test workspace", { exact: true }).click();
  await expect(current).toHaveText("Boards");
  const menu = page.getByRole("button", { name: "Toggle sidebar" });
  await page.setViewportSize({ width: 390, height: 844 });
  await menu.click();
  await page.getByRole("button", { name: "Members", exact: true }).click();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#sidebar")).toBeHidden();
  await menu.click();
  await expect(current).toHaveText("Members");
  await page.getByRole("button", { name: "Boards" }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByText(boardTitle, { exact: true }).click();
  await expect(current).toHaveText("Board");
  await expect(page.getByText(cardTitle, { exact: true })).toBeVisible();
}

test("dashboard supports first creation, workspace counts and direct board links", async ({ page }, testInfo) => {
  const suffix = randomUUID();
  const app = initializeApp({ apiKey: projectId, projectId, appId: "1:123:web:goalkit-browser" }, suffix);
  try {
    const owner = await createAccount(app, "Alex", suffix);
    await updateProfile(getAuth(app).currentUser, { displayName: "Alexandra Montgomery-Williams".repeat(2) });
    const db = getFirestore(app);
    connectFirestoreEmulator(db, "127.0.0.1", 8088);
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await signIn(page, owner.email);
    await page.setViewportSize({ width: 320, height: 680 });
    const create = page.getByRole("button", { name: "Create New Workspace" });
    await expect(create).toBeInViewport({ ratio: 1 });
    await create.click();
    await expect(page.getByLabel("New workspace", { exact: true })).toBeFocused();
    await expect(page.getByRole("button", { name: "Add new workspace" })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(create).toBeFocused();
    await create.click();
    await page.getByLabel("New workspace", { exact: true }).fill("Personal lab");
    await page.getByRole("button", { name: "Add new workspace" }).click();
    await expect(page.getByRole("link", { name: "Personal lab" })).toBeVisible();
    const id = "studio-" + suffix;
    const space = doc(db, "workspaces", id);
    await setDoc(space, { id, title: "Design studio", owner: owner.uid, members: [owner.uid], projects: [] });
    const projects = [{ id: "launch-" + suffix, title: "Website launch" }, { id: "kit-" + suffix, title: "Brand guidelines" }];
    for (const project of projects) {
      await setDoc(doc(db, "projects", project.id), { ...project, workspaceID: id, lists: [] });
    }
    await updateDoc(space, { projects });
    await page.reload();
    await expect(page.getByText("2 workspaces · 2 boards")).toBeVisible();
    for (const style of ["Classic", "Pixel", "Soft"]) {
      await page.getByRole("button", { name: "Visual style" }).click();
      await page.getByRole("radio", { name: style }).check();
      await page.keyboard.press("Escape");
      for (const [width, height] of [[320, 740], [740, 360], [1440, 900]]) {
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ colorScheme: width === 320 ? "dark" : "light" });
        const groups = page.getByRole("radiogroup", { name: "Workspace groups" });
        await checkThemes(page, width, {
          create, active: groups.locator("label").first(), inactive: groups.locator("label").last(),
          count: groups.locator("span").first(),
        });
        const main = page.getByRole("main");
        await expect(main).toBeVisible();
        await expect(create).toBeInViewport({ ratio: 1 });
        await expect(groups).toBeInViewport({ ratio: 1 });
        expect(await main.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        await page.screenshot({ path: testInfo.outputPath(`Dashboard-${style}-${width}.png`) });
      }
    }
    await page.getByRole("link", { name: "Website launch" }).click();
    await expect(page.getByRole("heading", { name: "Website launch" })).toBeVisible();
  } finally {
    await deleteApp(app);
  }
});

test("dashboard search reaches every board across workspace groups", async ({ page }, testInfo) => {
  const suffix = randomUUID();
  const config = { apiKey: projectId, projectId, appId: "1:123:web:goalkit-browser" };
  const app = initializeApp(config, suffix);
  const hostApp = initializeApp(config, "host-" + suffix);
  try {
    const alex = await createAccount(app, "Alex", suffix);
    const host = await createAccount(hostApp, "Jamie", suffix);
    const db = getFirestore(app);
    const hostDb = getFirestore(hostApp);
    for (const store of [db, hostDb]) connectFirestoreEmulator(store, "127.0.0.1", 8088);
    const rooms = [
      ["Design studio", "Website redesign", "Brand guidelines", "Research", "Typography", "Photography",
        "Illustrations", "Design system", "Motion", "Icons", "Templates", "Testing", "Summer launch"],
      ["Product team", "Roadmap", "Sprint planning"], ["Marketing", "Campaigns", "Newsletter"],
      ["Personal lab", "Sketches", "Reading list"], ["Customer research", "Interviews", "Insights"],
      ["Editorial", "Stories", "Archive"], ["Engineering", "Backlog", "Releases"],
      ["Photography", "Locations", "Portraits"], ["Events", "Workshops", "Meetups"],
      ["Hiring", "Interviews", "Onboarding"], ["Travel", "Ideas"],
      ["Community", "Summer launch"], ["Brand studio"], ["Operations"], ["Partnerships".repeat(3)],
    ];
    const ids = rooms.map((_, i) => suffix + "-" + String(i).padStart(2, "0"));
    await Promise.all(rooms.map(async ([title, ...boards], i) => {
      const shared = i >= 11;
      const owner = shared ? host.uid : alex.uid;
      const store = shared ? hostDb : db;
      const id = ids[i];
      const ref = doc(store, "workspaces", id);
      await setDoc(ref, { id, title, owner, members: [owner], projects: [] });
      const projects = boards.map((title, index) => ({ title, id: id + "-" + index }));
      await Promise.all(projects.map(project =>
        setDoc(doc(store, "projects", project.id), { ...project, workspaceID: id, lists: [] })));
      await updateDoc(ref, { projects, members: shared ? [owner, alex.uid] : [owner] });
    }));
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await signIn(page, alex.email);
    await expect(page.getByText("15 workspaces · 32 boards")).toBeVisible();
    const search = page.getByRole("searchbox", { name: "Search workspaces and boards" });
    const more = page.getByRole("link", { name: /\+10 more in Design studio/ });
    const mine = page.getByRole("radio", { name: "My workspaces 11" });
    const shared = page.getByRole("radio", { name: "Shared with me 4" });
    const results = page.getByRole("list", { name: "Search results" });
    const design = results.getByRole("link", { name: /Summer launch.*Design studio/ });
    const community = results.getByRole("link", { name: /Summer launch.*Community/ });
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.mouse.move(1, 1);
      await expect(more).toBeInViewport({ ratio: 1 });
      await page.screenshot({ path: testInfo.outputPath(`overview-${width}.png`) });
      await shared.check();
      await search.fill("Summer");
      await expect(design).toHaveAttribute("href", `/workspace/${ids[0]}/project/${ids[0]}-11`);
      await expect(community).toHaveAttribute("href", `/workspace/${ids[11]}/project/${ids[11]}-0`);
      await expect(page.getByText("2 results")).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath(`results-${width}.png`) });
      await search.press("Escape");
      await expect(shared).toBeChecked();
      await mine.check();
    }
    await more.click();
    await expect(page).toHaveURL(new RegExp("/workspace/" + ids[0] + "$"));
    await expect(page.getByText("Summer launch", { exact: true }).first()).toBeVisible();
    await page.goBack();
    await page.setViewportSize({ width: 320, height: 740 });
    await search.fill("partnerships");
    await expect(results.getByRole("link")).toHaveCount(1);
    expect(await results.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await search.fill("no such board");
    await expect(page.getByText("0 results")).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(search).toBeFocused();
    await expect(page.getByRole("region", { name: "Recently viewed" })).toBeVisible();
    await search.fill("Studio");
    await expect(results.getByRole("link")).toHaveCount(2);
    await search.fill("Summer");
    await expect(community).toBeVisible();
    await updateDoc(doc(hostDb, "workspaces", ids[11]), { members: [host.uid] });
    await expect(community).toHaveCount(0);
    await expect(page.getByText("1 result")).toBeVisible();
    for (const style of ["Classic", "Pixel", "Soft"]) {
      await page.getByRole("button", { name: "Visual style" }).click();
      await page.getByRole("radio", { name: style }).check();
      await page.keyboard.press("Escape");
      for (const [width, height] of [[320, 740], [740, 360], [1366, 768]]) {
        await page.setViewportSize({ width, height });
        await checkThemes(page, width, {
          search, title: design.locator("strong"), context: design.locator("small"),
        }, async () => {
          expect(await page.getByRole("main").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        });
      }
    }
    await search.focus();
    await search.press("Tab");
    await expect(page.getByRole("button", { name: "Clear search" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(design).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Summer launch" })).toBeVisible();
  } finally {
    await Promise.all([deleteApp(app), deleteApp(hostApp)]);
  }
});

test("dashboard keeps workspace actions in view with 15 workspaces", async ({ page }, testInfo) => {
  const suffix = randomUUID();
  const config = { apiKey: projectId, projectId, appId: "1:123:web:goalkit-browser" };
  const app = initializeApp(config, suffix);
  const hostApp = initializeApp(config, "host-" + suffix);
  try {
    const owner = await createAccount(app, "Alex", suffix);
    const host = await createAccount(hostApp, "Jamie", suffix);
    const names = ["Design studio", "Product team", "Marketing", "Personal lab", "Customer research",
      "Editorial", "Engineering", "Photography", "Events", "Hiring", "Travel",
      "Community", "Brand studio", "Operations", "Partnerships"];
    const db = getFirestore(app);
    const hostDb = getFirestore(hostApp);
    for (const store of [db, hostDb]) connectFirestoreEmulator(store, "127.0.0.1", 8088);
    const ids = names.map((_, index) => suffix + "-" + String(index).padStart(2, "0"));
    await Promise.all(names.map(async (title, index) => {
      const shared = index >= 11;
      const uid = shared ? host.uid : owner.uid;
      const id = ids[index];
      const ref = doc(shared ? hostDb : db, "workspaces", id);
      await setDoc(ref, { id, title, owner: uid, members: [uid], projects: [] });
      if (shared) await updateDoc(ref, { members: [uid, owner.uid] });
    }));
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await signIn(page, owner.email);
    await expect(page.getByText("15 workspaces · 0 boards")).toBeVisible();
    const mine = page.getByRole("radio", { name: "My workspaces 11" });
    const shared = page.getByRole("radio", { name: "Shared with me 4" });
    const create = page.getByRole("button", { name: "Create New Workspace" });
    const recent = page.getByRole("region", { name: "Recently viewed" });
    for (const visits of [0, 3]) {
      if (visits) {
        await page.evaluate(({ uid, ids }) => localStorage.setItem("goalkit.recent." + uid,
          JSON.stringify(ids.map(workspaceID => ({ workspaceID })))), { uid: owner.uid, ids: ids.slice(0, visits) });
        await page.reload();
        await expect(recent.getByRole("link")).toHaveCount(visits);
      }
      for (const [width, height] of [[1366, 768], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await page.mouse.move(1, 1);
        await expect(mine).toBeChecked();
        await page.screenshot({ path: testInfo.outputPath(`overview-${width}-${visits}.png`) });
        await expect(create).toBeInViewport({ ratio: 1 });
        await expect(shared).toBeInViewport({ ratio: 1 });
        await shared.check();
        await expect(page.getByRole("article")).toHaveCount(4);
        await expect(page.getByRole("article").first()).toBeInViewport();
        await expect(recent.getByRole("link")).toHaveCount(visits);
        if (width === 390 && visits) {
          await page.screenshot({ path: testInfo.outputPath("shared-recent.png") });
        }
        await create.click();
        await expect(page.getByLabel("New workspace", { exact: true })).toBeFocused();
        const cancel = page.getByRole("button", { name: "Cancel creation" });
        await expect(cancel).toBeInViewport({ ratio: 1 });
        if (width === 390 && !visits) {
          await page.screenshot({ path: testInfo.outputPath("create.png") });
        }
        await cancel.click();
        await expect(create).toBeFocused();
        await expect(shared).toBeChecked();
        await shared.press("ArrowLeft");
        await expect(mine).toBeChecked();
        await mine.blur();
        await expect(page.getByRole("article")).toHaveCount(11);
      }
    }
  } finally {
    await Promise.all([deleteApp(app), deleteApp(hostApp)]);
  }
});

async function withLaunchBoard(page, run, title = "Website launch") {
  const suffix = randomUUID();
  const app = initializeApp({ apiKey: projectId, projectId, appId: "1:123:web:goalkit-browser" }, suffix);
  try {
    const owner = await createAccount(app, "Alex", suffix);
    const db = getFirestore(app);
    connectFirestoreEmulator(db, "127.0.0.1", 8088);
    const workspaceID = "studio-" + suffix;
    const boardID = "launch-" + suffix;
    const workspace = doc(db, "workspaces", workspaceID);
    const board = doc(db, "projects", boardID);
    await setDoc(workspace, { id: workspaceID, title: "Test workspace", owner: owner.uid, members: [owner.uid], projects: [] });
    await setDoc(board, { id: boardID, title, workspaceID, lists: [] });
    await updateDoc(workspace, { projects: [{ id: boardID, title }] });
    const day = 86400000;
    const now = Date.now();
    const time = days => ({ start: now - 4 * day, deadline: now + days * day });
    const todo = ["Copy", "Design", "Review"].map((title, i) => ({ id: String(i), title, isDone: i < 2 }));
    const tags = [
      { id: "design", title: "Design", colorCode: "#9770ec" },
      { id: "web", title: "Web", colorCode: "#2fbd8c" },
      { id: "copy", title: "Content", colorCode: "#eba94c" },
    ];
    const ownerIDs = [owner.uid];
    const lists = [
      { id: "todo", title: "To do", cards: [
        { id: "landing", title: "Review mobile checkout screens", owner: ownerIDs,
          tagsIDs: ["design", "web"], time: time(-1), todo },
        { id: "email", title: "Write the launch email", tagsIDs: ["copy"], description: "Draft" },
      ] },
      { id: "active", title: "In progress", cards: [
        { id: "pricing", title: "Design the pricing page", owner: ownerIDs, tagsIDs: ["design"], time: time(0.5) },
        { id: "keys", title: "Check keyboard navigation", tagsIDs: ["web"], time: time(5), todo },
      ] },
      { id: "done", title: "Done", cards: [
        { id: "preview", title: "Connect the preview site", tagsIDs: ["web"], time: time(-1), complete: true },
        { id: "copy", title: "Approve homepage copy", owner: ownerIDs, tagsIDs: ["copy"], complete: true },
      ] },
    ];
    await updateDoc(board, { lists, tags });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await login(page, owner.email, title, lists[0].cards[0].title);
    await run({ board, lists, tags, workspace, owner });
  } finally {
    await deleteApp(app);
  }
}

test("mobile chart navigation keeps the current board and chart in reach", async ({ page }, testInfo) => {
  const title = "International website redesign";
  await withLaunchBoard(page, async () => {
    const boardURL = page.url();
    const menu = page.getByRole("button", { name: "Toggle sidebar" });
    const avatar = page.getByRole("banner").getByRole("link", { name: "Dashboard" });
    const style = page.getByRole("button", { name: "Visual style" });
    const capture = async name => {
      await page.mouse.move(1, 1);
      await page.screenshot({ path: testInfo.outputPath(name + ".png") });
    };
    const size = async locator => {
      await expect(locator).toBeVisible();
      const { width, height } = await locator.boundingBox();
      expect(Math.min(width, height), await locator.getAttribute("aria-label")).toBeGreaterThanOrEqual(44);
    };
    await page.setViewportSize({ width: 320, height: 740 });
    for (const target of [menu, avatar, style]) await size(target);
    await page.getByRole("button", { name: "Filter Criteria" }).click();
    const closeFilter = page.getByRole("button", { name: "Close filter" });
    await size(closeFilter);
    await closeFilter.click();
    await page.locator('[data-rfd-draggable-id="landing"]').press("Enter");
    const dialog = page.locator("#overlays");
    const close = dialog.getByRole("button", { name: "Close card" });
    await expect(close).toBeVisible();
    for (const name of ["Close card", "Card actions", "Add task", "Visual style"]) await size(dialog.getByRole("button", { name }));
    await capture("card");
    await dialog.getByRole("button", { name: "Visual style" }).click();
    await expect(dialog.getByRole("radio", { name: "Auto" })).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(dialog.getByRole("button", { name: "Visual style" })).toBeFocused();
    await close.click();
    await expect(close).toHaveCount(0);
    for (const [name, type] of [["Progress Chart", "progress"], ["Gantt Chart", "gantt"]]) {
      await menu.click();
      await page.getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(boardURL + "/chart/" + type);
      await expect(type === "progress" ? page.getByRole("main", { name: "Board progress" }) : page.locator("svg .calendar")).toBeVisible();
      await expect(page.getByText(title, { exact: true })).toBeVisible();
      const banner = page.getByRole("banner");
      const back = banner.getByRole("link", { name: "Back to Board" });
      const heading = banner.getByRole("heading", { name });
      const boardName = banner.getByText(title, { exact: true });
      await expect(heading).toBeVisible();
      await expect(back).toHaveAttribute("href", new URL(boardURL).pathname);
      await size(back);
      await expect(boardName).toHaveCSS("text-overflow", "ellipsis");
      expect(await boardName.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
      await capture(type);
      for (const look of ["Pixel", "Soft", "Classic"]) {
        await style.press("Enter");
        await banner.getByRole("radio", { name: look }).check();
        await banner.getByRole("radio", { name: "Dark" }).check();
        await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
        if (look === "Pixel" && type === "progress") await capture("settings");
        await page.keyboard.press("Escape");
        await expect(style).toBeFocused();
        await expect(heading).toBeInViewport({ ratio: 1 });
        if (look === "Pixel") await capture(type + "-pixel");
        await checkThemes(page, 320, { heading, boardName });
        if (look === "Soft") await capture(type + "-soft");
      }
      await page.setViewportSize({ width: 740, height: 360 });
      await expect(heading).toBeInViewport({ ratio: 1 });
      await style.click();
      await expect(banner.getByRole("radio", { name: "Light" })).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Escape");
      await page.setViewportSize({ width: 1366, height: 768 });
      await expect(back).toHaveCount(0);
      await expect(page.getByText(title, { exact: true })).toBeVisible();
      await expect(banner.getByRole("radiogroup", { name: "Theme" })).toBeVisible();
      await page.setViewportSize({ width: 320, height: 740 });
      await page.reload();
      await expect(boardName).toBeVisible();
      await back.press("Enter");
      await expect(page).toHaveURL(boardURL);
      await expect(banner.getByRole("link", { name: "GoalKit" })).toBeVisible();
      await expect(heading).toHaveCount(0);
    }
  }, title);
});

test("mobile card summary stays above empty and full comment threads", async ({ page }, testInfo) => {
  await withLaunchBoard(page, async ({ board, lists, owner }) => {
    const card = lists[0].cards[0];
    Object.assign(card, {
      title: "Review checkout", priority: "high",
      time: { start: Date.UTC(2027, 0, 4, 9), deadline: Date.UTC(2027, 0, 8, 17) },
    });
    await updateDoc(board, { lists });
    await page.setViewportSize({ width: 320, height: 568 });
    const open = page.locator('[data-rfd-draggable-id="landing"]');
    const dialog = page.locator("#overlays");
    const close = dialog.getByRole("button", { name: "Close card" });
    for (const count of [0, 50]) {
      if (count) {
        const ref = doc(board, "threads", card.id);
        for (let i = 1; i <= count; i++) {
          const changed = "note-" + i;
          await setDoc(ref, { listIndex: 0, cardIndex: 0, changed, items: {
            [changed]: { author: owner.uid, text: "Checkout review note " + i, time: serverTimestamp() },
          } }, { merge: true });
        }
        await expect(open.getByRole("img", { name: "50 comments" })).toBeVisible();
      }
      await open.getByText(card.title).click();
      await expect(dialog.getByLabel("Card title")).toHaveValue(card.title);
      const priority = dialog.getByRole("combobox", { name: "Priority" });
      const date = dialog.getByRole("button", { name: "Edit Date" });
      const owners = dialog.getByRole("button", { name: "Add Owners" });
      const toggle = dialog.getByRole("button", { name: new RegExp("Comments.*" + count) });
      const write = dialog.getByRole("button", { name: "Write", exact: true });
      const box = dialog.getByRole("textbox", { name: "Add a comment" });
      await expect(priority).toHaveValue("high");
      await expect(date).toHaveAccessibleDescription(/Jan.*4.*8.*2027 UTC/);
      await expect(owners).toHaveAccessibleDescription("Alex");
      for (const item of [priority, date, owners, toggle]) await expect(item).toBeInViewport({ ratio: 1 });
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(box).toBeHidden();
      await page.mouse.move(1, 1);
      await page.screenshot({ path: testInfo.outputPath(`summary-${count}.png`) });
      if (!count) {
        await write.click();
        await expect(box).toBeFocused();
        const draft = "Please check the payment screen.";
        await box.fill(draft);
        await toggle.click();
        await expect(box).toBeHidden();
        await dialog.getByRole("button", { name: "Resume draft" }).press("Enter");
        await expect(box).toBeFocused();
        await expect(box).toHaveValue(draft);
        await page.screenshot({ path: testInfo.outputPath("draft.png") });
        await box.press("Escape");
        await expect(toggle).toBeFocused();
        await expect(box).toBeHidden();
        await page.setViewportSize({ width: 1440, height: 900 });
        await expect(box).toHaveValue(draft);
        await expect(box).toBeVisible();
        await expect(dialog.getByRole("button", { name: /Jan.*4.*8.*2027 UTC/ })).toBeVisible();
        const edit = dialog.getByRole("button", { name: "Edit description" });
        expect((await edit.boundingBox()).x).toBeLessThan((await priority.boundingBox()).x);
        await page.screenshot({ path: testInfo.outputPath("desktop.png") });
        await page.setViewportSize({ width: 320, height: 568 });
        await toggle.click();
        await expect(box).toHaveValue(draft);
      } else {
        await expect(write).toHaveCount(0);
        await toggle.click();
        await expect(dialog.getByText(/limit of 50/)).toBeVisible();
        const notes = dialog.getByRole("region", { name: /Comments/ }).getByRole("listitem");
        await expect(notes).toHaveCount(50);
        await expect(notes.first()).toContainText("Checkout review note 50");
        await toggle.click();
        await date.click();
        await expect(dialog.getByLabel("Start from (UTC)")).toBeInViewport();
        await dialog.getByRole("button", { name: "Cancel" }).click();
        await owners.click();
        const alex = dialog.getByRole("button", { name: "Alex", exact: true });
        await expect(alex).toHaveAttribute("aria-pressed", "true");
        await alex.click();
        await expect(owners).toHaveAccessibleDescription("Unassigned");
        await priority.selectOption("low");
        await expect.poll(async () => (await getDocFromServer(board)).data().lists[0].cards[0])
          .toMatchObject({ priority: "low", owner: [] });
      }
      await close.click();
    }
  });
});

test("card comments survive simultaneous posts, upgrade and reload, with author-only deletion", async ({ page, browser, baseURL }, testInfo) => {
  const suffix = randomUUID();
  const app = initializeApp({ apiKey: projectId, projectId, appId: "1:123:web:goalkit-browser" }, suffix);
  const guest = await browser.newPage({ baseURL });
  try {
    const user = await createAccount(app, "Jamie", suffix);
    await withLaunchBoard(page, async ({ workspace, owner, board }) => {
      await updateDoc(workspace, { members: [owner.uid, user.uid] });
      await signIn(guest, user.email);
      await guest.goto(page.url());
      await page.reload();
      const card = client => client.locator('[data-rfd-draggable-id="landing"]');
      const box = client => client.getByRole("textbox", { name: "Add a comment" });
      const send = client => client.getByRole("button", { name: "Post comment" });
      const close = client => client.getByRole("button", { name: "Close card" });
      const thread = doc(board, "threads", "landing");
      await page.getByRole("button", { name: "Visual style" }).click();
      await page.getByRole("radio", { name: "Soft" }).check();
      await page.keyboard.press("Escape");
      for (const client of [page, guest]) {
        await card(client).click();
        await box(client).fill("   ");
        await expect(send(client)).toBeDisabled();
      }
      const question = "Can we check the checkout flow on mobile?";
      const reply = "I’ll test the payment screen at 320 px.";
      await box(page).fill(question);
      await box(guest).fill(reply);
      await Promise.all([send(page).click(),send(guest).click()]);
      for (const client of [page, guest]) {
        await expect(client.getByText(question)).toBeVisible();
        await expect(client.getByText(reply)).toBeVisible();
        await expect(client.getByRole("button", { name: "Delete comment" })).toHaveCount(1);
        await expect(box(client)).toHaveValue("");
      }
      await page.screenshot({ path: testInfo.outputPath("comments-detail.png") });
      await close(page).click();
      await expect(close(page)).toHaveCount(0);
      await expect(card(page).getByRole("img", { name: "2 comments" })).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath("comments-board.png") });
      await page.getByRole("button", { name: "Board actions" }).click();
      await page.getByRole("button", { name: "Upgrade card storage" }).click();
      await expect.poll(async () => (await getDocFromServer(board)).data().cardIds).toContain("landing");
      await page.reload();
      await expect(card(page).getByRole("img", { name: "2 comments" })).toBeVisible();
      await guest.setViewportSize({ width: 320, height: 740 });
      await guest.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
      await guest.locator("#overlays").getByRole("button", { name: "Visual style" }).click();
      await guest.locator("#overlays").getByRole("radio", { name: "Pixel" }).check();
      await guest.keyboard.press("Escape");
      const panel = guest.getByRole("region", { name: /Comments/ });
      await panel.getByRole("button", { name: /Comments/ }).click();
      await box(guest).scrollIntoViewIfNeeded();
      expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await panel.scrollIntoViewIfNeeded();
      await guest.screenshot({ path: testInfo.outputPath("comments-mobile.png") });
      await panel.getByRole("button", { name: "Delete comment" }).click();
      await panel.getByRole("button", { name: "Cancel" }).click();
      await expect(guest.getByText(reply)).toBeVisible();
      await panel.getByRole("button", { name: "Delete comment" }).click();
      await panel.getByRole("button", { name: "Delete", exact: true }).click();
      await expect(card(page).getByRole("img", { name: "1 comment" })).toBeVisible();
      await expect(guest.getByText(reply)).toHaveCount(0);
      await expect(guest.getByText(question)).toBeVisible();
      await updateDoc(workspace, { members: [owner.uid] });
      await card(page).click();
      await box(page).fill("Ready for review.");
      await send(page).click();
      await expect(page.getByText("Ready for review.")).toBeVisible();
      await expect(guest.getByText(question)).toHaveCount(0);
      await expect(guest.getByText("Ready for review.")).toHaveCount(0);
      await page.getByRole("button", { name: "Card actions" }).click();
      await page.getByRole("button", { name: "Delete Card" }).click();
      await page.getByRole("button", { name: "Yes, delete it!" }).click();
      await expect.poll(async () => (await getDocFromServer(thread)).exists()).toBe(false);
      await expect(card(page)).toHaveCount(0);
    });
  } finally {
    await Promise.all([guest.close(),deleteApp(app)]);
  }
});

test("card comments disappear on last deletion and legacy list removal", async ({ page }) => {
  await withLaunchBoard(page, async ({ board }) => {
    const thread = doc(board,"threads","landing");
    const card = page.locator('[data-rfd-draggable-id="landing"]');
    await card.click();
    const post = async () => {
      await page.getByLabel("Add a comment").fill("Release notes");
      await page.getByRole("button", { name: "Post comment" }).click();
      await expect(page.getByText("Release notes")).toBeVisible();
    };
    await post();
    await page.getByRole("button", { name: "Delete comment" }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect.poll(async () => (await getDocFromServer(thread)).exists()).toBe(false);
    await expect(card.getByLabel("1 comment")).toHaveCount(0);
    await post();
    await page.getByRole("button", { name: "Close card" }).click();
    await page.getByRole("button", { name: "List actions: To do" }).click();
    await page.getByRole("button", { name: "Delete list" }).click();
    await page.getByRole("button", { name: "Yes, delete it!" }).click();
    await expect.poll(async () => (await getDocFromServer(thread)).exists()).toBe(false);
    await expect(card).toHaveCount(0);
  });
});

test("indexed list transactions append in board order and remove matching threads", async ({ page }) => {
  test.setTimeout(120_000);
  await withLaunchBoard(page, async ({ board, lists, owner }) => {
    await page.getByRole("button", { name: "Board actions" }).click();
    await page.getByRole("button", { name: "Upgrade card storage" }).click();
    await expect.poll(async () => (await getDocFromServer(board)).data().cardIds).toContain("landing");
    const initial = (await getDocFromServer(board)).data().cardIds;
    const extra = Array.from({ length: 400 - initial.length }, (_, i) => "unrelated-" + i);
    const batch = writeBatch(board.firestore);
    batch.update(board, { cardIds: [...initial, ...extra] });
    extra.forEach((id, position) => batch.set(doc(board, "cards", id), {
      id, position, title: id, listId: lists[1].id,
    }));
    await batch.commit();
    const thread = doc(board, "threads", "landing");
    await setDoc(thread, {
      listIndex: 0, cardIndex: 0, changed: "note",
      items: { note: { author: owner.uid, time: serverTimestamp(), text: "Keep until deletion" } },
    });
    await page.reload();
    const requests = [];
    const querySizes = [];
    page.on("response", async response => {
      if (response.request().method() === "POST" && response.url().endsWith(":runQuery")) {
        const rows = await response.json();
        querySizes.push(rows.filter(row => row.document).length);
      }
    });
    page.on("request", request => {
      if (request.method() !== "POST" || !request.url().includes("127.0.0.1:8088")) return;
      if (/:(runQuery|batchGet|commit)$/.test(request.url())) {
        const body = request.postDataJSON();
        if (body.transaction) requests.push(body);
      }
    });
    const select = title => page.getByRole("button", { name: "List actions: " + title }).click();
    await select("To do");
    await page.getByText("Move all cards", { exact: true }).click();
    await page.getByRole("button", { name: "Done", exact: true }).click();
    const landing = doc(board, "cards", "landing");
    await expect.poll(async () => (await getDocFromServer(landing)).data().listId).toBe("done");
    const moved = lists[0].cards.map(card => card.id);
    const combined = [...lists.at(-1).cards.map(card => card.id), ...moved];
    expect((await getDocFromServer(board)).data().cardIds.slice(-moved.length)).toEqual(moved);
    expect((await getDocFromServer(thread)).exists()).toBe(true);
    expect(requests).toHaveLength(3);
    expect(new Set(requests.map(body => body.transaction)).size).toBe(1);
    expect(requests[1].structuredQuery.where.fieldFilter.value.stringValue).toBe("todo");
    expect(requests[2].writes).toHaveLength(1 + moved.length);
    await page.reload();
    const done = page.locator('[data-rfd-droppable-id="done"]');
    await expect.poll(() => done.locator("[data-rfd-draggable-id]").evaluateAll(cards =>
      cards.map(card => card.getAttribute("data-rfd-draggable-id")))).toEqual(combined);
    await select("Done");
    await page.getByRole("button", { name: "Delete list" }).click();
    await page.getByRole("button", { name: "Yes, delete it!" }).click();
    await expect.poll(async () => (await getDocFromServer(thread)).exists()).toBe(false);
    expect((await getDocFromServer(landing)).exists()).toBe(false);
    expect((await getDocFromServer(board)).data().cardIds).toEqual([...lists[1].cards.map(card => card.id), ...extra]);
    expect(querySizes).toEqual([moved.length, combined.length]);
    expect(requests.slice(3)).toHaveLength(4);
    expect(new Set(requests.slice(3).map(body => body.transaction)).size).toBe(1);
    expect(requests[5].documents).toHaveLength(combined.length);
    expect(requests[6].writes).toHaveLength(combined.length + 2);
    recordUsage("move list", 400, [{ reads: 1 + querySizes[0], writes: requests[2].writes.length, deletes: 0 }]);
    recordUsage("delete list", 400, [{
      reads: 1 + querySizes[1] + requests[5].documents.length,
      writes: requests[6].writes.filter(write => write.update).length,
      deletes: requests[6].writes.filter(write => write.delete).length,
    }]);
  });
});

test("indexed list deletion rejects a new member card added after confirmation opened", async ({ page }) => {
  const suffix = randomUUID();
  const app = initializeApp({ apiKey: projectId, projectId, appId: "1:123:web:goalkit-browser" }, suffix);
  try {
    const member = await createAccount(app, "Jamie", suffix);
    const db = getFirestore(app);
    connectFirestoreEmulator(db, "127.0.0.1", 8088);
    await withLaunchBoard(page, async ({ workspace, owner, board }) => {
      await updateDoc(workspace, { members: [owner.uid, member.uid] });
      await page.getByRole("button", { name: "Board actions" }).click();
      await page.getByRole("button", { name: "Upgrade card storage" }).click();
      await expect.poll(async () => (await getDocFromServer(board)).data().cardIds).toContain("landing");
      await page.reload();
      await page.getByRole("button", { name: "List actions: To do" }).click();
      await page.getByRole("button", { name: "Delete list" }).click();
      const confirm = page.getByRole("button", { name: "Yes, delete it!" });
      await expect(confirm).toBeVisible();
      const before = (await getDocFromServer(board)).data();
      const add = writeBatch(db);
      const cardIds = [...before.cardIds, "late"];
      add.update(doc(db, board.path), { cardIds });
      add.set(doc(db, board.path, "cards", "late"), { id: "late", title: "Added later", listId: "todo", position: 399 });
      await add.commit();
      await confirm.click();
      await expect(page.getByText(/Review the list before deleting it/)).toBeVisible();
      expect((await getDocFromServer(board)).data()).toMatchObject({ cardIds, boardLists: before.boardLists });
      await page.reload();
      await expect(page.getByText("Added later", { exact: true })).toBeVisible();
    });
  } finally {
    await deleteApp(app);
  }
});

test("last check celebrates after closing the card and respects reduced motion", async ({ page }) => {
  await withLaunchBoard(page, async ({ board, lists }) => {
    const last = lists[0].cards[1];
    await updateDoc(board, { lists: [{ ...lists[0], cards: [last] }] });
    const progress = page.getByRole("progressbar", { name: "Board completion" });
    await expect(progress).toHaveAttribute("aria-valuenow", "0");
    await page.getByText(last.title, { exact: true }).click();
    const checkbox = page.getByLabel("Complete card", { exact: true });
    await checkbox.press("Space");
    await expect(checkbox).toBeChecked();
    await expect(progress).toHaveAttribute("aria-valuenow", "100");
    const robot = page.locator("[data-celebrating] picture");
    await expect(robot).toHaveCount(0);
    await page.getByRole("button", { name: "Close card" }).click();
    await expect(page.getByText("All cards done!")).toBeVisible();
    await expect(robot).toHaveCSS("animation-name", "none");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(robot).not.toHaveCSS("animation-name", "none");
    await page.reload();
    await expect(progress).toHaveAttribute("aria-valuenow", "100");
    await expect(robot).toHaveCount(0);
  });
});

test("progress counts separate empty boards, missing values and shared cards", async ({ page }, testInfo) => {
  await withLaunchBoard(page, async ({ board, lists, workspace, owner }) => {
    const done = { id: "landing", title: "Publish release notes", complete: true };
    const update = cards => updateDoc(board, { lists: [{ ...lists[0], cards }] });
    await update([done]);
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.getByRole("link", { name: "Progress Chart" }).click();
    const summary = page.getByRole("main", { name: "Board progress" });
    const capture = async name => {
      await page.mouse.move(1, 1);
      await page.screenshot({ path: testInfo.outputPath(name + ".png") });
    };
    await expect(summary.getByText("1 of 1 complete")).toBeVisible();
    const status = summary.getByRole("list", { name: "Card status" });
    await expect(status.getByText("Complete").locator("span")).toHaveText("100%");
    await expect(summary.getByText("1 unassigned card")).toBeVisible();
    await expect(summary.getByText("1 untagged card")).toBeVisible();
    await expect(summary.locator("svg.recharts-surface")).toHaveCount(1);
    await capture("unassigned");
    await page.setViewportSize({ width: 320, height: 740 });
    await checkThemes(page, 320, {
      unassigned: summary.getByText("1 unassigned card"),
      hint: summary.getByText(/choose Tags to categorize/),
    });
    await summary.getByText("1 untagged card").scrollIntoViewIfNeeded();
    await expect(summary.getByText("1 unassigned card")).toBeInViewport();
    expect(await summary.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await capture("mobile");
    await page.setViewportSize({ width: 1366, height: 900 });
    await update([]);
    await expect(summary.getByRole("heading", { name: "No cards yet" })).toBeVisible();
    await expect(summary.locator("svg.recharts-surface")).toHaveCount(0);
    await expect(summary.getByText(/unassigned|untagged/)).toHaveCount(0);
    await capture("empty");
    const back = summary.getByRole("link", { name: "Go to board" });
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(back).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 1366, height: 900 });
    await back.press("Enter");
    await expect(page).toHaveURL(new RegExp("/project/" + board.id + "$"));
    await updateDoc(workspace, { members: [owner.uid, "Jamie"] });
    const shared = { owner: [owner.uid, "Jamie"], tagsIDs: ["design", "web"] };
    await update([done, { id: "email", title: "Review", ...shared },
      { id: "design", title: "Design", ...shared },
      { id: "copy", title: "Write", owner: [owner.uid], tagsIDs: ["copy"] }]);
    await page.getByRole("link", { name: "Progress Chart" }).click();
    await expect(summary.getByText("1 of 4 complete")).toBeVisible();
    const members = summary.getByRole("region", { name: "Member card counts" });
    const tags = summary.getByRole("region", { name: "Tag card counts" });
    await expect(members.getByRole("listitem").locator("b")).toHaveText(["3", "2"]);
    await expect(tags.getByRole("listitem").locator("b")).toHaveText(["2", "2", "1"]);
    for (const text of ["3 of 4 assigned", "3 of 4 tagged", "1 unassigned", "1 untagged"]) {
      await expect(summary.getByText(text, { exact: true })).toBeVisible();
    }
    await expect(summary.getByText(/Bar totals can exceed/)).toHaveCount(2);
    await expect(tags.getByRole("listitem").last()).toBeInViewport({ ratio: 1 });
    await capture("mixed");
    await update([{ ...done, tagsIDs: ["web"] }]);
    await expect(members).toHaveCount(0);
    await expect(summary.getByText("1 unassigned card")).toBeVisible();
    await expect(tags.getByRole("listitem").locator("b")).toHaveText(["0", "1", "0"]);
    await update([{ ...done, owner: [owner.uid] }]);
    await expect(tags).toHaveCount(0);
    await expect(summary.getByText("1 untagged card")).toBeVisible();
    await expect(members.getByRole("listitem").locator("b")).toHaveText(["1", "0"]);
  });
});

test("progress summary and long labels fit all styles without page overflow", async ({ page }, testInfo) => {
  await withLaunchBoard(page, async ({ board, lists, tags, workspace, owner }) => {
    const longTag = "Accessibility and keyboard navigation";
    const extra = ["Jamie", "Riley", "Taylor", "Blair", "Sam", "Morgan"];
    await updateDoc(workspace, { members: [owner.uid, ...extra] });
    lists[0].cards[0].owner = ["Jamie", "Riley"];
    lists[0].cards[1].owner = ["Taylor"];
    await updateDoc(board, { lists, tags: [...tags, { ...tags[0], id: "a11y", title: longTag }] });
    await page.getByRole("link", { name: "Progress Chart" }).click();
    const summary = page.getByRole("main", { name: "Board progress" });
    await expect(summary.getByText("2 of 6 complete")).toBeVisible();
    await expect(summary.getByText("1 overdue")).toBeVisible();
    await expect(summary.getByText("44% elapsed")).toBeVisible();
    await expect(summary.getByRole("heading", { name: "Board schedule" })).toBeVisible();
    const members = page.getByRole("region", { name: "Member card counts" });
    const tagCounts = page.getByRole("region", { name: "Tag card counts" });
    await expect(members.getByRole("listitem")).toHaveCount(7);
    const label = tagCounts.getByText(longTag);
    await expect(label).toBeVisible();
    for (const style of ["Classic", "Pixel", "Soft"]) {
      await page.getByRole("button", { name: "Visual style" }).click();
      await page.getByRole("radio", { name: style }).check();
      await page.keyboard.press("Escape");
      for (const [width, height] of [[1440, 940], [320, 740], [844, 390]]) {
        await page.setViewportSize({ width, height });
        await checkThemes(page, width, {
          assignments: summary.getByText(/Each card counts once per assigned member/),
          untagged: summary.getByText("0 untagged", { exact: true }),
        });
        const sidebar = page.locator("#sidebar");
        if (width > 808) {
          const sidebarBox = await sidebar.boundingBox();
          expect((await summary.boundingBox()).x).toBeGreaterThanOrEqual(sidebarBox.x + sidebarBox.width);
        }
        await expect.poll(() => summary.evaluate(el =>
          el.scrollWidth === el.clientWidth && document.documentElement.scrollWidth === innerWidth
        )).toBe(true);
        await expect.poll(() => members.evaluate(el => {
          const column = Math.max(88, el.clientWidth / 5);
          return Math.abs(el.scrollWidth - column * 7) <= 2;
        })).toBe(true);
        await expect.poll(() => label.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        for (const colorScheme of ["light", "dark"]) {
          await page.emulateMedia({ colorScheme });
          await page.screenshot({ path: testInfo.outputPath(`Progress-${style}-${width}-${colorScheme}.png`) });
        }
      }
    }
    await page.setViewportSize({ width: 320, height: 740 });
    await members.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => members.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    await label.scrollIntoViewIfNeeded();
    await expect(label).toBeInViewport({ ratio: 0.99 });
    const tagChart = tagCounts.locator("svg.recharts-surface");
    await tagChart.hover({ position: { x: 308, y: 60 } });
    await expect(page.getByRole("tooltip")).toContainText(longTag);
    await expect(page.getByRole("tooltip")).toBeInViewport({ ratio: 0.99 });
  });
});

for (const timezoneId of ["Asia/Taipei", "America/Los_Angeles"]) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId });
    test("shared schedule across midnight keeps local Due today", async ({ page }, testInfo) => {
      await withLaunchBoard(page, async ({ board, lists }) => {
        const card = lists[0].cards[0];
        card.title = "Publish release notes";
        card.time = { start: Date.UTC(2026, 11, 31, 23), deadline: Date.UTC(2027, 0, 1) };
        await updateDoc(board, { lists: [{ ...lists[0], cards: [card] }] });
        await page.setViewportSize({ width: 390, height: 844 });
        const item = page.locator('[data-rfd-draggable-id="landing"]');
        await expect(item).toContainText(card.title);
        const range = /Dec 31, 2026.*Jan 1, 2027 UTC/;
        await expect(item).toContainText(range);
        await expect(item.getByTitle(/Due Jan 1, 2027.*00:00 UTC/)).toBeVisible();
        await page.mouse.move(1, 1);
        await page.screenshot({ path: testInfo.outputPath("board.png") });
        await item.getByText(card.title).click();
        const date = page.getByRole("button", { name: "Edit Date" });
        await expect(date).toContainText(range);
        await page.screenshot({ path: testInfo.outputPath("detail.png") });
        await page.getByRole("button", { name: "Close card" }).click();
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.getByRole("link", { name: "Gantt Chart" }).click();
        const row = page.getByTitle(card.title).locator("..");
        await expect(row).toBeVisible();
        await expect(row).toContainText("Dec 31, 2026");
        await expect(row).toContainText("Jan 1, 2027");
        await expect(page.getByText("From (UTC)", { exact: true })).toBeVisible();
        await expect(page.getByText("To (UTC)", { exact: true })).toBeVisible();
        expect(await row.locator("span").evaluateAll(cells => cells.slice(1).every(el => el.scrollWidth <= el.clientWidth))).toBe(true);
        const bar = page.locator("svg .bar rect").first();
        await expect(bar).toBeVisible();
        expect((await bar.boundingBox()).width).toBeCloseTo(56);
        await page.mouse.move(1, 1);
        await page.screenshot({ path: testInfo.outputPath("gantt.png") });
        await bar.hover();
        await expect(page.getByRole("tooltip")).toContainText(range);
        await expect(page.getByRole("tooltip")).toContainText("Duration: 1 h");
        await page.getByRole("radio", { name: "Half Day", exact: true }).check();
        const ticks = page.locator("svg .calendarTop");
        await expect(ticks.getByText("Thu, Dec 31", { exact: true })).toBeAttached();
        await expect(ticks.getByText("Fri, Jan 1", { exact: true })).toBeAttached();
        await page.mouse.move(1, 1);
        await page.screenshot({ path: testInfo.outputPath("half-day.png") });
        await page.setViewportSize({ width: 320, height: 568 });
        await page.getByRole("button", { name: "Show task list" }).click();
        const dialog = page.getByRole("dialog", { name: "Task list" });
        await expect(dialog.getByRole("listitem")).toContainText(range);
        expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        await page.keyboard.press("Escape");
        await page.setViewportSize({ width: 1366, height: 768 });
        await page.getByRole("link", { name: "Progress Chart" }).click();
        await expect(page.getByRole("progressbar", { name: "Schedule elapsed" })).toBeVisible();
        await expect(page.locator("time").first().locator("..")).toContainText(range);
        await page.goto("/dashboard");
        await page.getByRole("button", { name: "My tasks", exact: true }).click();
        await page.getByRole("checkbox", { name: /Website launch/ }).check();
        await page.clock.setFixedTime(new Date("2026-12-31T15:30:00Z"));
        await page.getByRole("button", { name: "Show tasks" }).click();
        const results = page.getByRole("list", { name: "Task results" });
        await expect(results).toContainText(card.title);
        const taipei = timezoneId === "Asia/Taipei";
        await expect(page.getByText(/Local time/)).toContainText(timezoneId.replaceAll("_", " "));
        await expect(results.locator("time")).toHaveText(taipei ? /Jan 1, 2027.*08:00/ : /Dec 31, 2026.*16:00/);
        await expect(results.locator("time")).toHaveAttribute("datetime", "2027-01-01T00:00:00.000Z");
        await page.screenshot({ path: testInfo.outputPath("tasks.png") });
        const today = page.getByRole("button", { name: /Due today/ });
        await expect(today).toContainText(taipei ? "0" : "1");
        await today.click();
        if (taipei) await expect(page.getByText("No open tasks due today.")).toBeVisible();
        else await expect(results).toContainText(card.title);
      });
    });
  });
}

test("timeline keeps dates legible and tasks accessible on resize", async ({ page }, testInfo) => {
  await withLaunchBoard(page, async ({ board, lists }) => {
    const day = n => Date.UTC(2026, 8, n, 12);
    const cards = [
      { id: "content", title: "Review homepage copy", time: { start: day(21), deadline: day(24) }, complete: true },
      { id: "layout", title: "Design checkout flow", time: { start: day(23), deadline: day(30) } },
      { id: "publish", title: "Publish release notes", time: { start: day(30), deadline: day(35) } },
    ];
    await updateDoc(board, { lists: [{ ...lists[0], cards }] });
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.getByRole("link", { name: "Gantt Chart" }).click();
    const calendar = page.locator("svg .calendar");
    await expect(calendar).toBeVisible();
    const show = page.getByRole("checkbox", { name: "Show task list" });
    const open = page.getByRole("button", { name: "Show task list" });
    await expect(show).toBeChecked();
    await expect(page.getByText("Review homepage copy").first()).toBeVisible();
    const scale = name => page.getByRole("radio", { name, exact: true });
    for (const [name, tick] of [["Half Day", "Wed, Sep 30"], ["Week", "W39"],
      ["Month", "October"], ["Year", "2027"], ["Day", "Wed, 30"]]) {
      await scale(name).check();
      if (name === "Year") {
        // The previous month header also contains 2027. Wait for the actual year ticks.
        await expect(calendar.locator(":scope > text")).toHaveText(["2025", "2026", "2027"]);
        await expect(calendar.locator("text:visible")).toHaveText(["2025", "2026", "2027"]);
        const offsets = await calendar.evaluate(el => {
          const rect = el.querySelector("rect").getBoundingClientRect();
          const ticks = el.querySelectorAll(":scope > text");
          return Array.from(ticks, (tick, index) => {
            const box = tick.getBoundingClientRect();
            return Math.abs(box.x + box.width / 2 - rect.x - (index + 0.5) * rect.width / ticks.length);
          });
        });
        expect(Math.max(...offsets)).toBeLessThan(1);
      } else {
        await expect(calendar.getByText(tick, { exact: true }).first()).toBeAttached();
      }
      const gaps = await calendar.evaluate((el, scaleName) => {
        const gaps = [];
        const rows = scaleName === "Year" ? [":scope > text"] : [":scope > text", ".calendarTop text"];
        for (const selector of rows) {
          const boxes = Array.from(el.querySelectorAll(selector), label => label.getBoundingClientRect())
            .sort((a, b) => a.left - b.left);
          for (let i = 1; i < boxes.length; i++) gaps.push(boxes[i].left - boxes[i - 1].right);
        }
        return gaps;
      }, name);
      expect(gaps.length).toBeGreaterThan(0);
      expect(Math.min(...gaps), name).toBeGreaterThanOrEqual(4);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1366);
    }
    const firstBar = page.locator("svg .bar rect").first();
    const tick = calendar.getByText("Mon, 21", { exact: true });
    const center = await tick.evaluate(el => el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2);
    const bar = await firstBar.boundingBox();
    expect(Math.abs(bar.x + bar.width / 6 - center)).toBeLessThan(1);
    await page.mouse.move(1, 1);
    await page.screenshot({ path: testInfo.outputPath("timeline-1366.png") });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(open).toBeVisible();
    await expect(tick).toBeInViewport({ ratio: 1 });
    await expect(firstBar).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: testInfo.outputPath("timeline-390.png") });
    await page.setViewportSize({ width: 1000, height: 768 });
    await expect(open).toBeVisible();
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(show).toBeChecked();
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(open).toBeVisible();
    await page.setViewportSize({ width: 1366, height: 768 });
    await expect(show).toBeChecked();
    await show.uncheck();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(open).toBeVisible();
    await page.setViewportSize({ width: 1366, height: 768 });
    await expect(show).not.toBeChecked();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await expect(open).toBeVisible();
    await expect(tick).toBeInViewport({ ratio: 1 });
    await scale("Half Day").check();
    await expect(calendar.getByText("Wed, Sep 30")).toBeAttached();
    const timeline = page.getByRole("region", { name: "Gantt timeline" });
    await open.focus();
    await page.keyboard.press("Tab");
    await expect(timeline.locator('div[tabindex="0"]').first()).toBeFocused();
    await page.keyboard.press("ArrowRight");
    const offset = () => calendar.evaluate(el => el.parentElement.parentElement.scrollLeft);
    await expect.poll(offset).toBeGreaterThan(0);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(timeline.locator(".bar [tabindex]").nth(1)).toBeFocused();
    const position = await offset();
    await open.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Task list" });
    await expect(dialog.getByRole("listitem")).toHaveCount(3);
    await expect(dialog.locator('[aria-current="true"]')).toContainText("Design checkout flow");
    await expect(dialog).toContainText(/Sep 21.*24, 2026 UTC/);
    await page.screenshot({ path: testInfo.outputPath("task-list.png") });
    await page.setViewportSize({ width: 740, height: 390 });
    await dialog.getByRole("button", { name: "Back to timeline" }).click();
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    await expect(scale("Half Day")).toBeChecked();
    expect(await offset()).toBe(position);
    await open.click();
    await expect(dialog.locator('[aria-current="true"]')).toContainText("Design checkout flow");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(740);
  });
});

test("card details and scheduled tasks fit desktop, portrait and landscape screens", async ({ page }) => {
  await withLaunchBoard(page, async () => {
    for (const view of ["Board", "Gantt Chart"]) {
      if (view === "Gantt Chart") {
        await page.getByRole("link", { name: view }).click();
        await expect(page.locator("svg .calendar rect").first()).toBeVisible();
      }
      for (const name of ["Classic", "Pixel", "Soft"]) {
        await page.getByRole("button", { name: "Visual style" }).click();
        await page.getByRole("radio", { name }).check();
        await page.keyboard.press("Escape");
        for (const [width, height] of [[320, 740], [740, 360], [1440, 900]]) {
          await page.setViewportSize({ width, height });
          await checkThemes(page, width, {}, async () => {
            if (view === "Gantt Chart") {
              await expect(page.getByRole("radiogroup", { name: "Time scale" })).toBeInViewport();
              const control = page.getByRole(width === 1440 ? "checkbox" : "button", { name: "Show task list" });
              await expect(control).toBeInViewport({ ratio: 1 });
              await expect(page.locator("svg .calendar > text").first()).toBeInViewport({ ratio: 1 });
              return;
            }
            await page.locator('[data-rfd-draggable-id="landing"]').press("Enter");
            const close = page.getByRole("button", { name: "Close card" });
            await expect(close).toBeInViewport({ ratio: 1 });
            const dialog = page.locator("#overlays > div").filter({ has: close });
            if (width === 320) {
              await expect(dialog.getByRole("combobox", { name: "Priority" })).toBeInViewport({ ratio: 1 });
              for (const name of ["Edit Date", "Add Owners", /Comments/, "Write"]) {
                await expect(dialog.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
              }
            }
            expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
            await close.click();
            await expect(dialog).toHaveCount(0);
          });
        }
      }
    }
  });
});

test("board filters distinguish no matches from an empty board", async ({ page }, testInfo) => {
  await withLaunchBoard(page, async ({ board, lists }) => {
    const trigger = page.getByRole("button", { name: "Filter Criteria" });
    const keyword = page.getByLabel("Key word");
    const priority = page.getByRole("combobox", { name: "Priority" });
    const card = { id: "copy", title: "Approve homepage copy", priority: "high", complete: true };
    const columns = [{ ...lists[0], cards: [] }, { ...lists[2], cards: [card] }];
    await updateDoc(board, { lists: columns });
    await expect(page.getByRole("progressbar", { name: "Board completion" })).toHaveAttribute("aria-valuenow", "100");
    const handle = page.locator('[data-rfd-drag-handle-draggable-id="copy"]');
    const active = page.getByRole("group", { name: "Active filters" });
    const clear = page.getByRole("button", { name: "Clear all filters" });
    await trigger.click();
    await keyword.fill("   ");
    await expect(page.getByText(/drag cards and lists/)).toHaveCount(0);
    await expect(handle).toHaveCount(1);
    await keyword.fill("checkout");
    await priority.selectOption("high");
    await priority.press("Escape");
    await expect(trigger).toBeFocused();
    await expect(active).toContainText("No matching cards");
    await expect(active).toContainText("0 / 1");
    await expect(page.getByText("Board · 1 / 1 complete")).toBeVisible();
    await expect(page.locator('[data-rfd-draggable-id="copy"]')).toHaveCount(0);
    for (const [width, height] of [[1366, 768], [390, 844], [320, 568], [740, 360]]) {
      await page.setViewportSize({ width, height });
      await page.mouse.move(1, 1);
      await expect(clear).toBeInViewport({ ratio: 1 });
      await expect(active.getByRole("button", { name: /Remove keyword/ })).toBeInViewport({ ratio: 1 });
      await expect(active.getByRole("button", { name: /Remove priority/ })).toBeInViewport({ ratio: 1 });
      expect(await active.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`no-match-${width}.png`) });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await active.getByRole("button", { name: "Remove keyword: checkout" }).press("Enter");
    await expect(trigger).toBeFocused();
    await expect(active).toContainText("1 / 1 shown");
    await expect(handle).toHaveCount(0);
    await expect(page.getByText(card.title)).toBeVisible();
    await trigger.click();
    await keyword.fill("approve");
    await keyword.press("Escape");
    await active.getByRole("button", { name: /Remove priority/ }).press("Enter");
    await expect(active).toContainText("approve");
    await expect(active).toContainText("1 / 1 shown");
    await updateDoc(board, { lists: [{ ...columns[0], cards: [lists[0].cards[0]] }, columns[1]] });
    await expect(active).toContainText("1 / 2 shown");
    await clear.press("Enter");
    await expect(trigger).toBeFocused();
    await expect(handle).toHaveCount(1);
    await expect(page.locator('[data-rfd-drag-handle-draggable-id="todo"]')).toHaveCount(1);
    await expect(active).toHaveCount(0);
    await page.setViewportSize({ width: 320, height: 568 });
    await trigger.click();
    await keyword.fill("Long keyword ".repeat(12));
    await priority.selectOption("medium");
    await priority.press("Escape");
    await expect(clear).toBeInViewport({ ratio: 1 });
    expect(await active.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await clear.click();
    await updateDoc(board, { lists: [] });
    await expect(page.getByText("No cards yet")).toBeVisible();
    await expect(page.getByText("No matching cards")).toHaveCount(0);
  });
});

test("priority badges, editing and filters work in all three styles", async ({ page }, testInfo) => {
  await withLaunchBoard(page, async ({ board, lists }) => {
    lists[0].cards[0].priority = "high";
    lists[1].cards[0].priority = "medium";
    lists[2].cards[0].priority = "low";
    await updateDoc(board, { lists });
    const high = page.getByText("High priority", { exact: true });
    const medium = page.getByText("Medium priority", { exact: true });
    const low = page.getByText("Low priority", { exact: true });
    const landing = page.locator('[data-rfd-draggable-id="landing"]');
    const filter = page.getByRole("button", { name: "Filter Criteria" });
    const priority = page.getByRole("combobox", { name: "Priority" });
    for (const [style, width, height, colorScheme] of [
      ["Soft", 1440, 900, "light"], ["Pixel", 320, 740, "dark"], ["Classic", 740, 360, "light"],
    ]) {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme });
      await page.getByRole("button", { name: "Visual style" }).click();
      await page.getByRole("radio", { name: style }).check();
      await page.keyboard.press("Escape");
      await checkThemes(page, width, { high, medium, low });
      await expect(landing.getByText("Overdue")).toBeVisible();
      await page.screenshot({ path: testInfo.outputPath(`priority-board-${style}.png`) });
      await filter.click();
      await priority.selectOption("high");
      await expect(priority).toBeInViewport({ ratio: 1 });
      await expect(high).toBeVisible();
      await expect(medium).toHaveCount(0);
      await expect(low).toHaveCount(0);
      await expect(landing).not.toHaveAttribute("data-rfd-drag-handle-draggable-id", "landing");
      await expect(page.getByRole("progressbar", { name: "Board completion" })).toHaveAttribute("aria-valuenow", "33");
      await page.screenshot({ path: testInfo.outputPath(`priority-filter-${style}.png`) });
      await priority.selectOption("none");
      await expect(landing).toHaveCount(0);
      await expect(page.getByText("Write the launch email")).toBeVisible();
      await priority.press("Escape");
      const clear = page.getByRole("button", { name: "Clear all filters" });
      const active = page.getByRole("group", { name: "Active filters" });
      await expect(active).toContainText("3 / 6 shown");
      await checkThemes(page, width, { clear, count: active.getByRole("status"),
        priority: active.getByRole("button", { name: /Remove priority/ }) });
      await clear.click();
      await expect(landing).toHaveAttribute("data-rfd-drag-handle-draggable-id", "landing");
      await landing.press("Enter");
      await expect(priority).toHaveValue("high");
      await priority.scrollIntoViewIfNeeded();
      await expect(priority).toBeInViewport({ ratio: 1 });
      await page.screenshot({ path: testInfo.outputPath(`priority-detail-${style}.png`) });
      await page.getByRole("button", { name: "Close card" }).click();
      await expect(priority).toHaveCount(0);
    }
    await landing.press("Enter");
    await priority.selectOption("none");
    await expect(priority).toHaveValue("none");
    await page.getByRole("button", { name: "Close card" }).click();
    await expect(priority).toHaveCount(0);
    await page.reload();
    await expect(landing).toBeVisible();
    await expect(high).toHaveCount(0);
    await expect.poll(async () => (await getDocFromServer(board)).data().lists[0].cards[0].priority).toBe("none");
  });
});

test("mobile list navigation follows scrolling, keyboard jumps and card drops", async ({ page }, testInfo) => {
  await withLaunchBoard(page, async ({ board, lists }) => {
    const columns = [
      { id: "ideas", title: "Ideas", cards: [] },
      { ...lists[0], cards: [lists[0].cards[1]] },
      { ...lists[1], cards: [{ id: "draft", title: "Review the landing page" }] },
      { id: "review", title: "Waiting for accessibility and design review", cards: [] },
      { ...lists[2], cards: [lists[2].cards[1]] },
    ];
    await updateDoc(board, { lists: columns });
    const column = id => page.locator(`[data-rfd-droppable-id="${id}"]`);
    await expect(column("ideas")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Board lists" });
    const jump = nav.getByRole("combobox", { name: "Jump to list" });
    const next = nav.getByRole("button", { name: "Next list" });
    const previous = nav.getByRole("button", { name: "Previous list" });
    const position = async index => {
      await expect(jump).toHaveValue(columns[index].id);
      await expect(nav.getByText(`${index + 1}/5`)).toBeVisible();
      await expect(column(columns[index].id).locator("button").first()).toBeInViewport();
    };
    await expect(nav).toBeHidden();
    for (const [width, height] of [[390, 844], [740, 360]]) {
      await page.setViewportSize({ width, height });
      await page.mouse.move(1, 1);
      await expect(nav).toBeInViewport({ ratio: 1 });
      await expect(previous).toBeDisabled();
      await expect(column("ideas").getByText("Ideas", { exact: true })).toBeInViewport();
      await page.screenshot({ path: testInfo.outputPath(`board-${width}.png`) });
      await jump.selectOption("done");
      await position(4);
      await expect(next).toBeDisabled();
      await previous.click();
      await position(3);
      await jump.press("Home");
      await position(0);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.mouse.move(200, 420);
    await page.mouse.wheel(320, 0);
    await position(1);
    await jump.press("ArrowDown");
    await position(2);
    await next.click();
    await position(3);
    await jump.selectOption("todo");
    await position(1);
    const card = page.locator('[data-rfd-drag-handle-draggable-id="email"]');
    await card.press("Space");
    await expect(jump).toBeDisabled();
    await page.keyboard.press("ArrowRight");
    await expect(column("active")).toHaveCSS("outline-style", "dashed");
    await page.keyboard.press("Space");
    await expect(column("active").getByText("Write the launch email")).toBeVisible();
    await expect(jump).toBeEnabled();
    await expect(card).toBeFocused();
    await expect(card).toBeInViewport({ ratio: 1 });
    await position(2);
    await card.press("Space");
    await expect(jump).toBeDisabled();
    await page.keyboard.press("ArrowLeft");
    await expect(column("todo")).toHaveCSS("outline-style", "dashed");
    await page.keyboard.press("Escape");
    await expect(jump).toBeEnabled();
    await expect(card).toBeFocused();
    await expect(card).toBeInViewport({ ratio: 1 });
    await position(2);
    await page.screenshot({ path: testInfo.outputPath("drop-390.png") });
    await jump.selectOption("done");
    await position(4);
    await page.setViewportSize({ width: 740, height: 360 });
    await position(4);
    await page.setViewportSize({ width: 320, height: 680 });
    await position(4);
    await previous.click();
    await position(3);
    for (const style of ["Classic", "Pixel", "Soft"]) {
      await page.getByRole("button", { name: "Visual style" }).click();
      await page.getByRole("radio", { name: style }).check();
      await page.keyboard.press("Escape");
      await checkThemes(page, 320, { jump, count: nav.getByText("4/5") });
      await position(3);
      await expect(nav).toBeInViewport({ ratio: 1 });
      expect(await nav.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`long-${style}.png`) });
    }
    await updateDoc(board, { lists: [columns[0]] });
    await expect(nav).toHaveCount(0);
    await expect(column("ideas")).toBeInViewport();
  });
});

test("card metadata and progress fit narrow boards in all three styles", async ({ page }, testInfo) => {
  await withLaunchBoard(page, async ({ board, workspace, lists, owner }) => {
    const longTitle = "Review mobile checkout screens with the accessibility and design teams before launch";
    const owners = [owner.uid, "Jamie", "Riley"];
    await updateDoc(workspace, { members: owners });
    Object.assign(lists[0].cards[0], { title: longTitle, owner: owners });
    await updateDoc(board, { lists });
    await page.reload();
    const landing = page.locator('[data-rfd-draggable-id="landing"]');
    await expect(landing.getByText("+1", { exact: true })).toBeVisible();
    await expect(page.getByText("Overdue", { exact: true })).toHaveCount(1);
    await expect(page.getByText("Due soon", { exact: true })).toHaveCount(1);
    await expect(page.getByRole("progressbar", { name: "Board completion" })).toHaveAttribute("aria-valuenow", "33");
    await expect(page.getByLabel("Completed")).toHaveCount(2);
    for (const style of ["Classic", "Pixel", "Soft"]) {
      await page.getByRole("button", { name: "Visual style" }).click();
      await page.getByRole("radio", { name: style }).check();
      await page.keyboard.press("Escape");
      for (const [width, height] of [[1440, 900], [740, 360], [320, 680]]) {
        await page.setViewportSize({ width, height });
        await checkThemes(page, width, {
          title: landing.getByText(longTitle),
          completed: page.getByText("Connect the preview site", { exact: true }),
          overdue: page.getByText("Overdue", { exact: true }),
          soon: page.getByText("Due soon", { exact: true }),
        });
        const title = await landing.getByText(longTitle).boundingBox();
        const avatar = await landing.locator("[aria-label]").first().boundingBox();
        expect(title.x + title.width).toBeLessThanOrEqual(avatar.x);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        const cards = page.locator('[data-rfd-draggable-id] > div:not([data-rfd-droppable-id])');
        await expect(cards).toHaveCount(6);
        expect(await cards.evaluateAll(items => items.every(el => el.scrollWidth <= el.clientWidth))).toBe(true);
        for (const colorScheme of ["light", "dark"]) {
          await page.emulateMedia({ colorScheme });
          await page.screenshot({ path: testInfo.outputPath(`${style}-${width}-${colorScheme}.png`) });
        }
      }
    }
    const listActions = page.getByRole("button", { name: "List actions: To do", exact: true });
    await listActions.click();
    await expect(page.getByRole("button", { name: "Delete list", exact: true })).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(listActions).toBeFocused();
    await page.setViewportSize({ width: 1440, height: 900 });
    // The keyboard sensor cancels an active drag on resize. Wait for the desktop columns first.
    await expect(page.locator('[data-rfd-droppable-id="done"]')).toBeInViewport({ ratio: 1 });
    const listHandle = page.locator('[data-rfd-drag-handle-draggable-id="todo"]');
    await listHandle.press("Space");
    await expect(page.locator('[data-rfd-draggable-id="todo"]')).toHaveAttribute("data-is-dragging", "true");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Space");
    await expect.poll(async () => (await getDocFromServer(board)).data().lists.map(list => list.id))
      .toEqual(["active", "todo", "done"]);
    await expect(listHandle).toBeFocused();
  });
});

for (const upgraded of [false, true]) test(`two members can edit and move a card on a ${upgraded ? "validated" : "legacy"} board`, async ({ browser, baseURL }) => {
  const suffix = randomUUID();
  const config = { apiKey: projectId, projectId, appId: "1:123:web:goalkit-browser" };
  const ownerApp = initializeApp(config, `owner-${suffix}`);
  const moverApp = initializeApp(config, `mover-${suffix}`);
  const editorContext = await browser.newContext({ baseURL });
  const moverContext = await browser.newContext({ baseURL });
  try {
    const owner = await createAccount(ownerApp, "Editor", suffix);
    const mover = await createAccount(moverApp, "Mover", suffix);
    const db = getFirestore(ownerApp);
    connectFirestoreEmulator(db, "127.0.0.1", 8088);
    const workspaceID = `workspace-${suffix}`;
    const boardID = `board-${suffix}`;
    const workspace = doc(db, "workspaces", workspaceID);
    const board = doc(db, "projects", boardID);
    const boardPath = `/workspace/${workspaceID}/project/${boardID}`;

    await setDoc(workspace, { id: workspaceID, title: "Test workspace", owner: owner.uid, members: [owner.uid], projects: [] });
    await setDoc(board, { id: boardID, title: "Test board", workspaceID, lists: [] });
    await updateDoc(workspace, { members: [owner.uid, mover.uid], projects: [{ id: boardID, title: "Test board" }] });
    const checklist = [{ id: "review", title: "檢查 | 50%：保留原文", isDone: false }];
    await updateDoc(board, { lists: [
      { id: "todo", title: "To do", cards: [{ id: "moving", title: "Original card", ...(upgraded && { todo: checklist, priority: "medium" }) }] },
      { id: "done", title: "Done", cards: [{ id: "keep", title: "Existing card" }] },
    ] });

    const editorPage = await editorContext.newPage();
    const moverPage = await moverContext.newPage();
    const problems = [];
    watchBrowser(editorPage, problems);
    watchBrowser(moverPage, problems);
    await Promise.all([login(editorPage, owner.email), login(moverPage, mover.email)]);
    for (const [width, height] of [[568, 320], [667, 375], [844, 390]]) {
      await editorPage.setViewportSize({ width, height });
      await expect(editorPage.getByText("Original card", { exact: true })).toBeInViewport({ ratio: 1 });
      await expect(editorPage.getByRole("progressbar", { name: "Board completion" })).toBeInViewport();
    }
    await editorPage.setViewportSize({ width: 1440, height: 900 });
    const toggle = editorPage.getByRole("button", { name: /^(Collapse|Expand|Toggle) sidebar$/ });
    const sidebar = editorPage.getByRole("navigation", { name: "Board", exact: true });
    const sidebarBottom = () => sidebar.evaluate(el => el.getBoundingClientRect().bottom);
    await expect(toggle).toHaveAccessibleName("Collapse sidebar");
    const arrow = toggle.locator("svg");
    async function expectCenteredArrow() {
      const rail = await sidebar.boundingBox();
      const button = await toggle.boundingBox();
      const chevrons = arrow.locator("path");
      await expect(chevrons).toHaveCount(2);
      const [first, second] = await chevrons.evaluateAll(paths => paths.map(path => path.getBoundingClientRect().toJSON()));
      const left = Math.min(first.left, second.left);
      const right = Math.max(first.right, second.right);
      const top = Math.min(first.top, second.top);
      const bottom = Math.max(first.bottom, second.bottom);
      expect(first.x > second.x).toBe(await toggle.getAttribute("aria-expanded") === "true");
      expect(right - left).toBe(18);
      expect(bottom - top).toBe(14);
      expect((left + right) / 2).toBe(rail.x + rail.width / 2);
      expect((top + bottom) / 2).toBe(button.y + button.height / 2);
    }
    await expectCenteredArrow();
    const progress = sidebar.getByRole("link", { name: "Progress Chart" });
    const hint = progress.getByText("Progress Chart");
    await expect(hint).toBeHidden();
    await progress.hover();
    await expect(hint).toBeInViewport({ ratio: 1 });
    await editorPage.mouse.move(300, 35);
    await expect(hint).toBeHidden();
    await sidebar.getByRole("link", { name: "Gantt Chart" }).focus();
    await editorPage.keyboard.press("Tab");
    await expect(hint).toBeVisible();
    await arrow.click();
    await expect(toggle).toHaveAccessibleName("Expand sidebar");
    await expect(arrow).toBeInViewport({ ratio: 1 });
    await expectCenteredArrow();
    await expect(sidebar).toHaveCSS("width", "48px");
    await expect(sidebar.locator("a:visible, button:visible")).toHaveCount(0);
    expect(await sidebarBottom()).toBe(editorPage.viewportSize().height);
    await arrow.click();
    await expect(toggle).toHaveAccessibleName("Collapse sidebar");
    await expect(sidebar).toHaveCSS("width", "80px");
    await expect(progress).toBeVisible();
    await expectCenteredArrow();
    expect(await sidebarBottom()).toBe((await toggle.boundingBox()).y);
    const robot = editorPage.locator("picture img").filter({ visible: true });
    for (const [reducedMotion, source] of [
      ["reduce", /^(data:image\/svg\+xml|.*\/assistant\.svg)/],
      ["no-preference", /^(data:image\/gif|.*\/assistant\.gif)/],
    ]) {
      await editorPage.emulateMedia({ reducedMotion });
      await expect.poll(() => robot.evaluate(img => img.currentSrc)).toMatch(source);
      await robot.evaluate(img => img.decode());
      await expect(robot).toBeVisible();
    }
    if (upgraded) {
      await expect(moverPage.getByRole("button", { name: "Board actions" })).toHaveCount(0);
      await expect(moverPage.getByRole("button", { name: "Upgrade card storage" })).toHaveCount(0);
      const actions = editorPage.getByRole("button", { name: "Board actions" });
      await actions.click();
      const upgrade = editorPage.getByRole("button", { name: "Upgrade card storage" });
      await expect(upgrade).toBeVisible();
      await upgrade.press("Escape");
      await expect(actions).toBeFocused();
      await actions.click();
      await upgrade.click();
      await expect(actions).toHaveCount(0);
      await expect(upgrade).toHaveCount(0);
      await expect.poll(async () => (await getDocFromServer(board)).data().cardIds).toEqual(["moving", "keep"]);
      await expect(moverPage.getByText("Original card", { exact: true })).toBeVisible();
    }
    const storedCard = async id => (await getDocFromServer(doc(board, "cards", id))).data();
    if (upgraded) expect((await storedCard("moving")).priority).toBe("medium");
    await editorPage.locator('[data-rfd-draggable-id="moving"]').press("Enter");
    const cardPriority = editorPage.getByRole("combobox", { name: "Priority" });
    await expect(cardPriority).toHaveValue(upgraded ? "medium" : "none");
    await cardPriority.selectOption("high");
    await expect(moverPage.getByText("High priority")).toBeVisible();
    await editorPage.getByRole("button", { name: "Card actions" }).click();
    await editorPage.getByRole("button", { name: "Delete Card" }).click();
    const deleteDialog = editorPage.getByRole("dialog", { name: "Confirm to delete selected card" });
    await expect(deleteDialog).toBeVisible();
    await deleteDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(deleteDialog).toBeHidden();
    const title = editorPage.locator('input[value="Original card"]');
    await expect(title).toBeVisible();
    if (upgraded) await expect(editorPage.getByText(checklist[0].title, { exact: true })).toBeVisible();

    if (upgraded) {
      const dialog = editorPage.locator("#overlays > div").filter({ has: title });
      const expectNoOverflow = async () => {
        await expect.poll(() => dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      };
      for (const width of [320, 390, 720, 721]) {
        await editorPage.setViewportSize({ width, height: 844 });
        await expectNoOverflow();
      }
      await editorPage.setViewportSize({ width: 320, height: 640 });
      await dialog.getByRole("button", { name: "Edit description" }).click();
      const draft = dialog.getByLabel("Description", { exact: true });
      await draft.fill("Unsaved changes");
      const styleButton = dialog.getByRole("button", { name: "Visual style" });
      await styleButton.click();
      await dialog.getByRole("radio", { name: "Pixel" }).check();
      await expectNoOverflow();
      await editorPage.keyboard.press("Escape");
      await expect(styleButton).toBeFocused();
      await expect(draft).toHaveValue("Unsaved changes");
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await expect(moverPage.locator("html")).not.toHaveAttribute("data-style", "pixel");
      await editorPage.getByRole("button", { name: "Edit Date" }).click();
      await expect(editorPage.getByLabel("Start from (UTC)")).toBeInViewport();
      await editorPage.getByLabel("Choose Start from date").click();
      await expectNoOverflow();
      await dialog.getByRole("button", { name: "Cancel" }).click();
      const addTodo = dialog.getByRole("button", { name: "Add task" });
      await addTodo.click();
      await expect(dialog.getByLabel("Item name")).toBeVisible();
      await expectNoOverflow();
      await dialog.getByRole("button", { name: "Edit Tags" }).click();
      await expect(dialog.getByText("Tag name:")).toBeVisible();
      await expectNoOverflow();
      await editorPage.setViewportSize({ width: 1440, height: 900 });
      await title.click();
    }

    const handle = moverPage.locator('[data-rfd-drag-handle-draggable-id="moving"]');
    await moverPage.bringToFront();
    await handle.press("Space");
    await expect.poll(async () => (await getDocFromServer(board)).data().draggingCards).toEqual([
      { cardID: "moving", displayName: "Mover" },
    ]);
    const cardIndicator = page => page.locator('[data-rfd-draggable-id="moving"]').getByText("Mover", { exact: true });
    await expect(cardIndicator(editorPage)).toBeVisible();

    await title.fill("Edited while dragging");
    await editorPage.keyboard.press("Tab");
    await expect.poll(async () => upgraded
      ? (await storedCard("moving"))?.title
      : (await getDocFromServer(board)).data().lists[0].cards[0]?.title)
      .toBe("Edited while dragging");

    await moverPage.bringToFront();
    await moverPage.keyboard.press("ArrowRight");
    await expect(moverPage.locator('[data-rfd-droppable-id="done"]')).toHaveCSS("outline-style", "dashed");
    // The dragged card must paint above cards in a later sibling list.
    const cardLayer = id => moverPage.locator(`[data-rfd-droppable-id="${id}"] [data-rfd-draggable-id]`)
      .first().evaluate(el => Number(getComputedStyle(el.parentElement).zIndex));
    await expect.poll(async () => (await cardLayer("todo")) > (await cardLayer("done"))).toBe(true);
    await moverPage.keyboard.press("Space");
    if (upgraded) {
      await expect.poll(async () => (await storedCard("moving"))?.listId).toBe("done");
      await expect.poll(async () => (await getDocFromServer(board)).data().draggingCards).toEqual([]);
    } else {
      await expect.poll(async () => {
        const { lists, draggingCards } = (await getDocFromServer(board)).data();
        return { source: lists[0].cards, target: lists[1].cards.find(card => card.id === "moving"), draggingCards };
      }).toEqual({ source: [], target: { id: "moving", title: "Edited while dragging", priority: "high" }, draggingCards: [] });
    }
    await expect.poll(() => moverPage.evaluate(() => {
      const active = document.activeElement;
      return active?.getAttribute("data-rfd-drag-handle-draggable-id") ?? active?.tagName;
    })).toBe("moving");

    await Promise.all([editorPage.goto(boardPath), moverPage.reload()]);
    for (const page of [editorPage, moverPage]) {
      const done = page.locator('[data-rfd-droppable-id="done"]');
      await expect(done.getByText("Edited while dragging", { exact: true })).toBeVisible();
      await expect(done.getByText("High priority")).toBeVisible();
      await expect(done.getByText("Existing card", { exact: true })).toBeVisible();
      await expect(cardIndicator(page)).toHaveCount(0);
    }

    await editorPage.setViewportSize({ width: 390, height: 844 });
    const heading = editorPage.getByRole("heading", { name: "Test board" });
    await expect(heading).toBeVisible();
    expect((await heading.boundingBox()).y).toBeGreaterThanOrEqual(70);
    expect(await editorPage.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await editorPage.getByRole("button", { name: "Toggle sidebar" }).click();
    await expect(editorPage.getByText("Back to Workspace")).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(progress.getByText("Progress Chart")).toBeVisible();
    await expect(sidebar.getByRole("link", { name: "Board", exact: true })).toBeFocused();
    await editorPage.keyboard.press("Escape");
    await expect(toggle).toBeFocused();
    await expect(sidebar).toBeHidden();
    await editorPage.setViewportSize({ width: 1440, height: 900 });
    const filter = editorPage.getByRole("button", { name: "Filter Criteria" });
    await filter.click();
    const panel = editorPage.getByRole("group", { name: "Filter Criteria" });
    await expect(panel).toBeInViewport();
    const triggerBox = await filter.boundingBox();
    const panelBox = await panel.boundingBox();
    expect(Math.abs(panelBox.x - triggerBox.x)).toBeLessThan(4);
    expect(panelBox.y).toBeGreaterThanOrEqual(triggerBox.y + triggerBox.height);
    const filteredList = editorPage.locator('[data-rfd-droppable-id="done"]');
    const keyword = editorPage.getByText("Key word", { exact: true }).locator("..").locator("input");
    const priority = panel.getByRole("combobox", { name: "Priority" });
    await priority.selectOption("high");
    await expect(filteredList.getByText("Existing card")).toHaveCount(0);
    await keyword.fill("existing");
    await expect(filteredList.getByText("0", { exact: true })).toBeVisible();
    await keyword.fill("^edited");
    await expect(filteredList.getByText("1", { exact: true })).toBeVisible();
    await expect(editorPage.getByText("Edited while dragging", { exact: true })).toBeVisible();
    await expect(editorPage.getByText("Existing card", { exact: true })).toHaveCount(0);
    await keyword.fill("[");
    await expect(editorPage.getByText("Edited while dragging", { exact: true })).toHaveCount(0);
    await keyword.press("Escape");
    await expect(keyword).toHaveCount(0);
    await editorPage.getByRole("button", { name: "Clear all filters" }).click();
    await expect(keyword).toHaveCount(0);
    await expect(editorPage.locator('[data-rfd-drag-handle-draggable-id="moving"]')).toHaveCount(1);
    await expect(filteredList.getByText("2", { exact: true })).toBeVisible();
    await expect(editorPage.getByText("Existing card", { exact: true })).toBeVisible();

    await editorPage.getByText("Existing card", { exact: true }).click();
    await editorPage.getByRole("button", { name: "Card actions" }).click();
    await editorPage.getByRole("button", { name: "Delete Card" }).click();
    await editorPage.getByRole("dialog", { name: "Confirm to delete selected card" })
      .getByRole("button", { name: "Yes, delete it!" }).click();
    await expect(moverPage.getByText("Existing card", { exact: true })).toHaveCount(0);
    await expect(moverPage.getByText("Edited while dragging", { exact: true })).toBeVisible();

    // Hold the mover's next long poll after the drag marker, but let the transaction finish.
    const snapshots = Promise.withResolvers();
    let holdSnapshots = false;
    let requestHeld = false;
    await moverPage.route("**/Listen/channel?**", async route => {
      if (holdSnapshots && route.request().method() === "GET") {
        requestHeld = true;
        await snapshots.promise;
      }
      await route.continue();
    });
    const done = moverPage.locator('[data-rfd-droppable-id="done"]');
    const cardInput = done.getByPlaceholder("+ Add new card");
    await cardInput.fill("Generated ID card");
    const inputBox = await cardInput.boundingBox();
    await moverPage.mouse.move(inputBox.x + 4, inputBox.y + 14);
    await moverPage.mouse.down();
    await moverPage.mouse.move(inputBox.x + inputBox.width - 6, inputBox.y + 14, { steps: 8 });
    await moverPage.mouse.up();
    expect(await cardInput.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd))).toBe("Generated ID card");
    await done.getByRole("button", { name: "Add New card" }).click();
    await expect(done.getByText("Generated ID card", { exact: true })).toBeVisible();
    await expect.poll(async () => {
      const { lists, cardIds } = (await getDocFromServer(board)).data();
      if (upgraded) {
        const cards = await Promise.all(cardIds.map(storedCard));
        return cards.find(card => card?.title === "Generated ID card")?.id;
      }
      return lists[1].cards.find(card => card.title === "Generated ID card")?.id;
    }).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

    const toDo = moverPage.locator('[data-rfd-droppable-id="todo"]');
    const mouseCard = await done.getByText("Generated ID card", { exact: true }).boundingBox();
    const targetList = await toDo.boundingBox();
    const startX = mouseCard.x + mouseCard.width / 2;
    const startY = mouseCard.y + mouseCard.height / 2;
    await moverPage.mouse.move(startX, startY);
    // Start a second gesture while the first drop is still being saved.
    const save = Promise.withResolvers();
    await moverPage.route("**/documents:commit*", async route => {
      await save.promise;
      await route.continue();
    }, { times: 1 });
    holdSnapshots = true;
    await moverPage.mouse.down();
    await moverPage.mouse.move(startX - 12, startY, { steps: 3 });
    await moverPage.mouse.move(targetList.x + targetList.width / 2, targetList.y + 45, { steps: 18 });
    try {
      await expect.poll(() => requestHeld).toBe(true);
      await moverPage.mouse.up();
      await expect(toDo.getByText("Generated ID card", { exact: true })).toBeVisible();
      await expect(handle).toHaveCount(0);
      const other = await done.getByText("Edited while dragging", { exact: true }).boundingBox();
      await moverPage.mouse.move(other.x + 3, other.y + other.height / 2);
      await moverPage.mouse.down();
      await moverPage.mouse.move(other.x + 110, other.y + other.height / 2, { steps: 8 });
      const selected = await moverPage.evaluate(() => window.getSelection().toString());
      await moverPage.mouse.move(targetList.x, targetList.y);
      await moverPage.mouse.up();
      expect(selected).toBe("");
      save.resolve();
      await expect(editorPage.locator('[data-rfd-droppable-id="todo"]')
        .getByText("Generated ID card", { exact: true })).toBeVisible();
      // The other card becomes draggable again when the save has finished.
      await expect(handle).toBeVisible();
      expect(await toDo.getByText("Generated ID card", { exact: true }).isVisible()).toBe(true);
    } finally {
      save.resolve();
      holdSnapshots = false;
      snapshots.resolve();
    }

    // Re-enabling this handle requires the server's drag marker removal.
    await expect(toDo.locator("[data-rfd-drag-handle-draggable-id]")
      .filter({ hasText: "Generated ID card" })).toBeVisible();
    await moverPage.getByRole("link", { name: "Progress Chart" }).click();
    await expect(moverPage.locator('nav [aria-current="page"]')).toHaveText("Progress Chart");
    await expect(moverPage.getByText("Task Distribution", { exact: true })).toBeVisible();
    const taskChart = moverPage.locator("svg.recharts-surface").filter({ has: moverPage.locator(".recharts-pie") });
    await expect(taskChart.locator(".recharts-pie-sector path").first()).toBeVisible();
    await taskChart.hover({ position: { x: 110, y: 18 } });
    await expect(moverPage.getByRole("tooltip")).toContainText("Without plan");
    await expect(moverPage.getByRole("tooltip")).toContainText("2 cards");
    for (const width of [390, 320]) {
      await moverPage.setViewportSize({ width, height: 844 });
      await expect.poll(() => moverPage.locator("svg.recharts-surface").evaluateAll(svgs =>
        svgs.length === 1 && svgs.every(svg => {
          const box = svg.getBoundingClientRect();
          return box.width > 0 && box.left >= 0 && box.right <= window.innerWidth;
        })
      )).toBe(true);
      const duration = moverPage.getByText(/choose Set date/);
      await expect(moverPage.getByText("2 unassigned cards")).toBeVisible();
      await expect(moverPage.getByText("2 untagged cards")).toBeVisible();
      await expect(duration).toBeInViewport({ ratio: 0.99 });
      const status = moverPage.getByRole("list", { name: "Card status" });
      await expect(status.getByText("Without plan").locator("b")).toHaveText("2");
    }
    await moverPage.setViewportSize({ width: 1440, height: 900 });
    await moverPage.getByRole("link", { name: "Gantt Chart" }).click();
    await expect(moverPage.locator('nav [aria-current="page"]')).toHaveText("Gantt Chart");
    await expect(moverPage.getByText(/add planning time to generate gantt chart/i)).toBeVisible();
    const time = { start: Date.UTC(2026, 11, 1), deadline: Date.UTC(2026, 11, 5) };
    if (upgraded) {
      await updateDoc(doc(board, "cards", "moving"), { time });
    } else {
      const { lists } = (await getDocFromServer(board)).data();
      lists.flatMap(list => list.cards).find(card => card.id === "moving").time = time;
      await updateDoc(board, { lists });
    }
    const row = moverPage.getByTitle("Edited while dragging").locator("..");
    await expect(row).toBeVisible();
    const theme = moverPage.getByRole("radiogroup", { name: "Theme" });
    const axis = moverPage.locator("svg .calendar rect").first();
    const colors = [];
    for (const mode of ["Light", "Dark"]) {
      await theme.getByRole("radio", { name: mode }).check();
      const surface = await row.evaluate(el => getComputedStyle(el).backgroundColor);
      await expect(axis).toHaveCSS("fill", surface);
      colors.push(surface);
    }
    expect(colors[0]).not.toBe(colors[1]);
    const bar = moverPage.locator("svg .bar text").filter({ hasText: "Edited while dragging" }).locator("..");
    await bar.hover({ timeout: 5000 });
    await expect(moverPage.getByRole("tooltip")).toContainText("Duration: 4 days");
    await expect(moverPage.getByRole("tooltip")).toContainText("Progress: 0%");
    expect(problems).toEqual([]);
  } finally {
    await Promise.all([editorContext.close(), moverContext.close(), deleteApp(ownerApp), deleteApp(moverApp)]);
  }
});

test("visual styles work with keyboard, narrow screens and independent light preferences", async ({ page }) => {
  const problems = [];
  watchBrowser(page, problems);
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.setItem("goalkit.theme", "dark");
    localStorage.setItem("goalkit.style", "unknown");
  });
  await page.reload();
  const trigger = page.getByRole("button", { name: "Visual style" });
  const style = name => page.getByRole("radio", { name, exact: true });
  const root = page.locator("html");
  const example = page.getByRole("figure", { name: "Example board" });
  await trigger.click();
  await expect(style("Classic")).toBeChecked();
  await expect(example.locator("svg")).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(style("Classic")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(root).toHaveAttribute("data-style", "pixel");
  await expect(example.locator("svg")).toBeVisible();
  await expect(example).toHaveCSS("border-radius", "2px");
  await expect(root).toHaveCSS("background-color", "rgb(24, 26, 50)");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.reload();
  await expect(root).toHaveAttribute("data-style", "pixel");
  await expect(style("Dark")).toBeChecked();
  await style("Auto").check();
  await expect(root).toHaveCSS("background-color", "rgb(248, 246, 232)");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveCSS("background-color", "rgb(24, 26, 50)");
  await page.setViewportSize({ width: 320, height: 568 });
  await trigger.click();
  await expect(style("Pixel")).toBeChecked();
  await style("Soft").check();
  await expect(example).toHaveCSS("border-radius", "24px");
  await expect(root).toHaveCSS("background-color", "rgb(30, 27, 48)");
  expect(await root.evaluate(el => el.scrollWidth)).toBe(320);
  // 在矮螢幕上，展開的風格選單會遮住首頁簡介。點選選單下方的範例標題。
  await example.getByText("Website launch", { exact: true }).click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await page.goto("/login");
  await expect(root).toHaveAttribute("data-style", "soft");
  await trigger.click();
  await style("Classic").check();
  await expect(style("Auto")).toBeChecked();
  await expect(root).toHaveCSS("background-color", "rgb(32, 42, 50)");
  expect(problems).toEqual([]);
});

test("blocked storage does not prevent visual style changes", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "goalkit.style") throw new DOMException("Blocked", "SecurityError");
      original.call(this, key, value);
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Visual style" }).click();
  await page.getByRole("radio", { name: "Soft" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-style", "soft");
  await page.reload();
  await page.getByRole("button", { name: "Visual style" }).click();
  await expect(page.getByRole("radio", { name: "Classic" })).toBeChecked();
});

test("theme follows the system or persists an explicit choice across reloads", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  const theme = page.getByRole("radiogroup", { name: "Theme" });
  const option = name => theme.getByRole("radio", { name, exact: true });
  const background = () => page.locator("html").evaluate(root => getComputedStyle(root).backgroundColor);
  await expect(option("Auto")).toBeChecked();
  const dark = await background();
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(background).not.toBe(dark);
  const light = await background();
  await option("Auto").focus();
  await page.keyboard.press("ArrowRight");
  await expect(option("Light")).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(option("Dark")).toBeChecked();
  await page.reload();
  await expect(option("Dark")).toBeChecked();
  expect(await background()).toBe(dark);
  await option("Light").check();
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/login");
  await expect(option("Light")).toBeChecked();
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole("button", { name: "Visual style" }).click();
  await expect(theme.locator("svg")).toHaveCount(3);
  for (const icon of await theme.locator("svg").all()) {
    await expect(icon).toBeInViewport({ ratio: 1 });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  expect(await background()).toBe(light);
  await option("Auto").check();
  await expect.poll(background).toBe(dark);
});

test.describe("touch menus and failed card moves", () => {
  test.use({ hasTouch: true });
  test("mobile list navigation tracks a touch swipe and never pulls a dragged card back", async ({ page }) => {
    await withLaunchBoard(page, async ({ board }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const jump = page.getByRole("combobox", { name: "Jump to list" });
      const session = await page.context().newCDPSession(page);
      const touch = (type, x, y) => session.send("Input.dispatchTouchEvent", {
        type, touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
      await touch("touchStart", 320, 780);
      for (let x = 300; x >= 40; x -= 20) await touch("touchMove", x, 780);
      // 讓手指在放開前停下，避免慣性滑動跨過第二欄。
      await page.waitForTimeout(150);
      await touch("touchEnd");
      await expect(jump).toHaveValue("active");
      await page.getByRole("button", { name: "Previous list" }).tap();
      await expect(jump).toHaveValue("todo");
      const handle = page.locator('[data-rfd-draggable-id="landing"]');
      const box = await handle.boundingBox();
      const y = box.y + box.height / 2;
      await touch("touchStart", 180, y);
      await expect(jump).toBeDisabled();
      await touch("touchMove", 378, y);
      await expect(jump).toHaveValue("active");
      await touch("touchMove", 190, y);
      const target = page.locator('[data-rfd-droppable-id="active"]');
      await expect(target).toHaveAttribute("data-drop-target", "true");
      await touch("touchEnd");
      await expect(jump).toBeEnabled();
      await expect(target.locator('[data-rfd-draggable-id="landing"]')).toHaveCount(1);
      await expect(jump).toHaveValue("active");
      await expect.poll(async () => (await getDocFromServer(board)).data().lists[1].cards.some(c => c.id === "landing")).toBe(true);
      await session.detach();
    });
  });

  for (const upgraded of [false, true]) test(`restore the synced order on a ${upgraded ? "validated" : "legacy"} board`, async ({ page }) => {
    await withLaunchBoard(page, async ({ board, lists }) => {
      if (upgraded) {
        await page.getByRole("button", { name: "Board actions" }).tap();
        await page.getByRole("button", { name: "Upgrade card storage" }).tap();
        await expect(page.getByRole("button", { name: "Board actions" })).toHaveCount(0);
      }
      await page.setViewportSize({ width: 390, height: 740 });
      await page.locator('[data-rfd-draggable-id="landing"]').tap();
      const actions = page.getByRole("button", { name: "Card actions" });
      await actions.tap();
      await expect(page.getByRole("button", { name: "Delete Card" })).toBeInViewport();
      await page.keyboard.press("Escape");
      await expect(actions).toBeFocused();
      await page.getByRole("button", { name: "Close card" }).tap();
      const menu = page.getByRole("button", { name: "List actions: To do", exact: true });
      await menu.tap();
      await expect(page.getByRole("button", { name: "Delete list", exact: true })).toBeInViewport();
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(page.locator('[data-rfd-droppable-id="done"]')).toBeInViewport({ ratio: 1 });
      const card = page.locator('[data-rfd-drag-handle-draggable-id="landing"]');
      await card.press("Space");
      await expect.poll(async () => (await getDocFromServer(board)).data().draggingCards?.length).toBe(1);
      await page.keyboard.press("ArrowRight");
      await expect(page.locator('[data-rfd-droppable-id="active"]')).toHaveCSS("outline-style", "dashed");
      // Reject only the transaction commit. Marker cleanup must still reach the emulator.
      await page.route("http://127.0.0.1:8088/**/documents:commit*", route => route.fulfill({
        status: 403, headers: {
          "access-control-allow-origin": new URL(page.url()).origin,
          "access-control-allow-credentials": "true",
        },
        json: { error: { code: 403, status: "PERMISSION_DENIED", message: "Test rejected move" } },
      }), { times: 1 });
      await page.keyboard.press("Space");
      const alert = page.getByRole("dialog", { name: "Could not save the move" });
      await expect(alert).toContainText("The last synced order has been restored.");
      await alert.getByRole("button", { name: "OK" }).click();
      const checkOrder = async () => {
        for (const list of lists) {
          const cards = page.locator(`[data-rfd-droppable-id="${list.id}"] [data-rfd-draggable-id]`);
          await expect.poll(() => cards.evaluateAll(nodes => nodes.map(n => n.dataset.rfdDraggableId)))
            .toEqual(list.cards.map(({ id }) => id));
        }
      };
      await checkOrder();
      await expect.poll(async () => (await getDocFromServer(board)).data().draggingCards).toEqual([]);
      await expect(card).toBeFocused();
      await page.reload();
      await checkOrder();
    });
  });
});

test("style changes preserve a filtered scrolled board and draft without new Firestore operations", async ({ page }) => {
  await withLaunchBoard(page, async ({ board, lists }) => {
    const column = lists[1];
    column.cards.push(...Array.from({ length: 10 }, (_, i) => ({ id: "draft" + i, title: "Draft review " + i })));
    await updateDoc(board, { lists });
    await page.setViewportSize({ width: 390, height: 740 });
    await page.getByRole("button", { name: "Visual style" }).click();
    await page.getByRole("radio", { name: "Dark", exact: true }).check();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Filter Criteria" }).click();
    const keyword = page.getByText("Key word", { exact: true }).locator("..").locator("input");
    await keyword.fill("draft review");
    await keyword.press("Escape");
    const card = page.locator('[data-rfd-draggable-id="draft6"]');
    await expect(page.locator('[data-rfd-draggable-id="landing"]')).toHaveCount(0);
    await expect(card).toBeVisible();
    await card.evaluate(el => el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
    const offset = () => card.evaluate(el => {
      const offsets = [];
      for (let node = el; node; node = node.parentElement) {
        if (node.scrollLeft || node.scrollTop) offsets.push([node.scrollLeft, node.scrollTop]);
      }
      return offsets;
    });
    await card.click();
    await page.getByRole("button", { name: "Edit description" }).click();
    const draft = page.getByLabel("Description", { exact: true });
    await draft.fill("Local only");
    const position = await offset();
    expect(position.some(([x]) => x > 0)).toBe(true);
    expect(position.some(([, y]) => y > 0)).toBe(true);
    const operations = [];
    const monitor = request => {
      const url = new URL(request.url());
      // Ignore the existing listener's long-poll and acknowledgement traffic.
      if (url.port !== "8088" || request.method() !== "POST") return;
      const body = request.postData() || "";
      if (!url.pathname.endsWith("/channel") || /addTarget|removeTarget|writes/.test(body)) {
        operations.push(url.pathname);
      }
    };
    page.on("request", monitor);
    const trigger = page.locator("#overlays").getByRole("button", { name: "Visual style" });
    for (const name of ["Soft", "Classic", "Pixel"]) {
      await trigger.click();
      await page.locator("#overlays").getByRole("radio", { name }).check();
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
      await expect(draft).toHaveValue("Local only");
      await expect(page.locator("html")).toHaveAttribute("data-style", name.toLowerCase());
      await expect(page.locator('[data-rfd-draggable-id="landing"]')).toHaveCount(0);
      expect(await offset()).toEqual(position);
    }
    page.off("request", monitor);
    expect(operations).toEqual([]);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-style", "pixel");
    // 重新整理仍在卡片網址，從卡片內的外觀面板檢查明暗偏好。
    await trigger.click();
    await expect(page.locator("#overlays").getByRole("radio", { name: "Dark", exact: true })).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(card).toBeVisible();
  });
});
