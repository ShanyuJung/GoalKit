const { test, expect } = require("@playwright/test");
const { checkThemes } = require("./appearance.cjs");
const {
  collection, connectFirestoreEmulator, doc, getDocsFromServer, getFirestore, limit, query, setDoc, updateDoc, writeBatch,
} = require("firebase/firestore");
const { randomUUID } = require("node:crypto");
const { writeFile } = require("node:fs/promises");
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
    ["Classic", 1280, 850, "light"], ["Classic", 320, 740, "dark"], ["Classic", 740, 360, "light"],
    ["Pixel", 1280, 850, "light"], ["Pixel", 320, 740, "dark"], ["Pixel", 740, 360, "light"],
    ["Soft", 1280, 850, "light"], ["Soft", 320, 740, "dark"], ["Soft", 740, 360, "dark"],
  ]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme });
    await page.getByRole("button", { name: "Visual style" }).click();
    await page.getByRole("radio", { name: style }).check();
    await page.keyboard.press("Escape");
    await checkThemes(page, width, name === "boards" ? {
      search: page.getByRole("searchbox"),
      active: page.getByRole("radiogroup", { name: "Board list" }).locator("label").first(),
      inactive: page.getByRole("radiogroup", { name: "Board list" }).locator("label").last(),
      workspace: page.getByRole("heading", { name: /Design studio/ }),
      board: page.getByText("Website launch", { exact: true }),
    } : {});
    if (name === "cover") {
      await expect(page.getByRole("button", { name: "Change cover" })).toBeInViewport({ ratio: 1 });
    }
    if (name === "boards" && width === 740) {
      await expect(page.getByRole("button", { name: "Show tasks" })).toBeInViewport({ ratio: 1 });
    }
    if (name === "boards" && width === 320) {
      const sizes = await page.getByRole("searchbox").evaluate(el => {
        const style = getComputedStyle(el);
        const hint = getComputedStyle(el, "::placeholder");
        const context = document.createElement("canvas").getContext("2d");
        context.font = hint.fontWeight + " " + hint.fontSize + " " + hint.fontFamily;
        const available = el.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
          - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
        return { text: context.measureText(el.placeholder).width, available };
      });
      expect(sizes.text, style).toBeLessThanOrEqual(sizes.available);
    }
    if (name === "tasks") {
      const filters = page.getByRole("group", { name: "Task filters" }).getByRole("button");
      expect(await filters.evaluateAll(buttons => buttons.every(el => el.scrollWidth <= el.clientWidth))).toBe(true);
    }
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
  for (const name of ["Pixel", "Soft", "Classic"]) {
    await page.getByRole("button", { name: "Visual style" }).click();
    await page.getByRole("radio", { name }).check();
    await page.keyboard.press("Escape");
    await checkThemes(page, 1280, { error: page.getByText(/Could not log in/) });
  }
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

async function login(page, account) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await page.waitForURL("**/dashboard");
}

test("profile supports editing and copying a member ID", async ({ page }, testInfo) => {
  const owner = await localAccount("Alex Chen");
  await deleteApp(owner.app);
  await login(page, owner);
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await inspectPage(page, testInfo, "profile");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
    value: { writeText: async text => { window.copiedID = text; } },
  }));
  await page.getByRole("button", { name: "Copy ID" }).click();
  await expect(page.getByText("Member ID copied.")).toBeVisible();
  expect(await page.evaluate(() => window.copiedID)).toBe(owner.uid);
  await page.getByRole("button", { name: "Edit Profile" }).click();
  const field = page.getByLabel("Name", { exact: true });
  await expect(field).toBeFocused();
  await field.fill("Alex Lin");
  await field.press("Enter");
  await expect(page.getByRole("heading", { name: "Alex Lin" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit Profile" })).toBeFocused();
});

function localDB(app) {
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", 8088);
  return db;
}

test("workspace owner can invite, retry and remove, members cannot manage access", async ({ page, browser, baseURL }, testInfo) => {
  const owner = await localAccount("Alex Chen");
  const member = await localAccount("Casey Lin");
  const guest = await browser.newPage({ baseURL });
  try {
    const id = randomUUID();
    const workspace = doc(localDB(owner.app), "workspaces", id);
    await setDoc(workspace, { id, title: "Design studio", owner: owner.uid, members: [owner.uid], projects: [] });
    await Promise.all([login(page, owner), login(guest, member)]);
    await page.goto(`/workspace/${id}`);
    await page.getByRole("button", { name: "Members" }).click();
    const field = page.getByLabel("Member ID", { exact: true });
    await expect(field).toBeEditable();
    await field.fill(owner.uid);
    await field.press("Enter");
    await expect(field).toHaveAccessibleDescription(/already a member/);
    await field.fill(member.uid);
    await field.press("Enter");
    const remove = page.getByRole("button", { name: "Remove Casey Lin" });
    await expect(remove).toBeVisible();
    await expect(field).toBeFocused();
    await inspectPage(page, testInfo, "members");
    await guest.goto(`/workspace/${id}`);
    await guest.getByRole("button", { name: "Members" }).click();
    await expect(guest.getByText(owner.uid)).toBeVisible();
    await expect(guest.getByRole("button", { name: /Add member|Remove Casey/ })).toHaveCount(0);
    await expect(guest.getByText(owner.email)).toHaveCount(0);
    await remove.press("Enter");
    await page.getByRole("button", { name: "Remove member", exact: true }).click();
    await expect(page.getByText("Casey Lin was removed.")).toBeVisible();
    await expect(field).toBeEditable();
    await expect(remove).toHaveCount(0);
  } finally {
    await Promise.all([guest.close(), deleteApp(owner.app), deleteApp(member.app)]);
  }
});

test("chat handles empty rooms, sending, keyboard close and revoked access", async ({ page, browser, baseURL }, testInfo) => {
  const owner = await localAccount("Alex Chen");
  const member = await localAccount("Casey Lin");
  const guest = await browser.newPage({ baseURL });
  try {
    const id = randomUUID();
    const workspace = doc(localDB(owner.app), "workspaces", id);
    await setDoc(workspace, { id, title: "Design studio", owner: owner.uid, members: [owner.uid], projects: [] });
    await updateDoc(workspace, { members: [owner.uid, member.uid] });
    await Promise.all([login(page, owner), login(guest, member)]);
    await Promise.all([page, guest].map(async client => {
      await client.goto(`/workspace/${id}`);
      await client.getByRole("button", { name: "Chat Room" }).click();
      await expect(client.getByText("No messages yet")).toBeVisible();
      await expect(client.getByRole("textbox", { name: "Message" })).toBeFocused();
    }));
    const field = page.getByRole("textbox", { name: "Message" });
    const trigger = page.getByRole("button", { name: "Chat Room" });
    await field.press("Escape");
    await expect(trigger).toBeFocused();
    await trigger.click();
    await field.fill("   ");
    await field.press("Enter");
    await expect(field).toHaveAccessibleDescription("Enter a message first.");
    const other = guest.getByRole("textbox", { name: "Message" });
    await other.fill("The mobile preview is ready.");
    await other.press("Enter");
    const log = page.getByRole("log");
    await expect(log).toContainText("Casey Lin");
    await field.fill("Thanks! I’ll check the signup flow.");
    await field.press("Enter");
    await expect(field).toHaveValue("");
    await expect(log.locator("time")).toHaveCount(2);
    await expect(guest.getByRole("log")).toContainText("signup flow");
    await inspectPage(page, testInfo, "chat");
    await page.getByRole("button", { name: "Close chat" }).click();
    await expect(trigger).toBeFocused();
    await updateDoc(workspace, { members: [owner.uid] });
    // Record idle behavior separately from the guaranteed cleanup on permission denial.
    const denied = guest.getByRole("heading", { name: "Workspace access denied" });
    const idle = await denied.waitFor({ timeout: 2000 })
      .then(() => true, error => {
        if (error.name !== "TimeoutError") throw error;
        return false;
      });
    const stillVisible = await guest.getByText("The mobile preview is ready.", { exact: true }).isVisible();
    const observation = JSON.stringify({ deniedWithinTwoSeconds: idle, oldMessageVisible: stillVisible });
    await writeFile(testInfo.outputPath("revocation.json"), observation);
    if (await other.isVisible()) {
      await other.fill("This write must not reach the workspace.");
      await other.press("Enter");
    }
    await expect(denied).toBeFocused();
    await expect(guest.getByRole("log")).toHaveCount(0);
    await expect(other).toHaveCount(0);
    const messages = collection(workspace.firestore, "chatRooms", id, "messages");
    expect((await getDocsFromServer(query(messages, limit(50)))).size).toBe(2);
  } finally {
    await Promise.all([guest.close(), deleteApp(owner.app), deleteApp(member.app)]);
  }
});

test("recent visits link to verified boards and disappear when membership is revoked", async ({ page }, testInfo) => {
  const owner = await localAccount("Alex Chen");
  const member = await localAccount("Casey Lin");
  try {
    const id = randomUUID();
    const db = localDB(owner.app);
    const space = doc(db, "workspaces", id);
    const projects = ["Website launch", "Brand guidelines", "Mobile checkout"].map(title => ({ id: randomUUID(), title }));
    await setDoc(space, { id, title: "Design studio", owner: owner.uid, members: [owner.uid], projects: [] });
    for (const project of projects) {
      await setDoc(doc(db, "projects", project.id), { ...project, workspaceID: id, lists: [] });
    }
    await updateDoc(space, { members: [owner.uid, member.uid], projects });
    await login(page, member);
    const recent = page.getByRole("region", { name: "Recently viewed" });
    await page.getByRole("link", { name: "Design studio", exact: true }).click();
    await expect(page.getByText("Mobile checkout", { exact: true })).toBeVisible();
    await page.goto("/dashboard");
    await expect(recent.getByRole("link", { name: "Workspace Design studio" })).toBeVisible();
    await recent.getByRole("link").click();
    for (const project of projects) {
      await page.goto(`/workspace/${id}/project/${project.id}`);
      await expect(page.getByRole("heading", { name: project.title })).toBeVisible();
    }
    await page.goto("/dashboard");
    await expect(recent.getByRole("link")).toHaveCount(3);
    await expect(recent.getByRole("link").first()).toContainText("Mobile checkout");
    await inspectPage(page, testInfo, "recent");
    await recent.getByRole("link").first().press("Enter");
    await expect(page.getByRole("heading", { name: "Mobile checkout" })).toBeVisible();
    await page.goto("/dashboard");
    await recent.getByRole("button", { name: "Clear recently viewed" }).press("Enter");
    await expect(recent).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
    await page.reload();
    await expect(page.getByRole("link", { name: "Design studio", exact: true })).toBeVisible();
    await expect(recent).toHaveCount(0);
    await page.getByRole("link", { name: "Website launch", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Website launch" })).toBeVisible();
    await page.goto("/dashboard");
    await expect(recent.getByRole("link")).toHaveCount(1);
    await updateDoc(space, { members: [owner.uid] });
    // A cache-only snapshot also hides links. Wait for the confirmed empty workspace list.
    await expect(page.getByText("Create your first workspace, then add a board for your team.")).toBeVisible();
    await expect(recent).toHaveCount(0);
    await expect(page.getByText("Design studio", { exact: true })).toHaveCount(0);
    expect(await page.evaluate(uid => localStorage.getItem("goalkit.recent." + uid), member.uid)).toBeNull();
  } finally {
    await Promise.all([deleteApp(owner.app), deleteApp(member.app)]);
  }
});

test("personal tasks picker keeps selections across workspace searches", async ({ page }, testInfo) => {
  const owner = await localAccount("Alex Chen");
  const member = await localAccount("Casey Lin");
  try {
    const db = localDB(owner.app);
    const rooms = [
      ["Design studio", "Website launch", "Brand guidelines", "Research", "Typography", "Photography",
        "Illustrations", "Design system", "Motion", "Icons", "Templates", "Testing", "Summer launch"],
      ["Product team", "Roadmap", "Mobile checkout"], ["Marketing", "Campaigns", "Newsletter"],
      ["Personal lab", "Sketches", "Reading list"], ["Customer research", "Interviews", "Insights"],
      ["Editorial", "Stories", "Archive"], ["Engineering", "Backlog", "Releases"],
      ["Photography", "Locations"], ["Events", "Workshops"], ["Hiring", "Interviews"], ["Travel", "Ideas"],
      ["Community", "Summer launch"], ["Brand studio", "Assets"], ["Operations", "Planning"],
      ["Partnerships".repeat(3), "Collaborations".repeat(2)],
    ];
    const refs = rooms.map((_, i) => doc(db, "workspaces", owner.uid + "-" + String(i).padStart(2, "0")));
    await Promise.all(rooms.map(async ([title, ...names], i) => {
      const ref = refs[i];
      const projects = names.map(title => ({ title, id: randomUUID() }));
      await setDoc(ref, { id: ref.id, title, owner: owner.uid, members: [owner.uid], projects: [] });
      await Promise.all(projects.map(project => setDoc(doc(db, "projects", project.id),
        { ...project, workspaceID: ref.id, lists: [] })));
      await updateDoc(ref, { projects, members: [owner.uid, member.uid] });
    }));
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await login(page, member);
    await page.getByRole("button", { name: "My tasks", exact: true }).click();
    await expect(page.getByRole("checkbox")).toHaveCount(32);
    const search = page.getByRole("searchbox", { name: "Search workspaces and boards" });
    const show = page.getByRole("button", { name: "Show tasks" });
    const selected = page.getByRole("radio", { name: /Selected/ });
    const all = page.getByRole("radio", { name: /All boards/ });
    const studio = page.getByRole("group", { name: "Design studio", exact: true });
    const community = page.getByRole("group", { name: "Community", exact: true });
    const launch = studio.getByRole("checkbox", { name: "Summer launch" });
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.mouse.move(1, 1);
      await expect(show).toBeInViewport({ ratio: 1 });
      await expect(studio.getByRole("checkbox")).toHaveCount(12);
      await page.screenshot({ path: testInfo.outputPath(`picker-${width}.png`) });
    }
    await launch.focus();
    await expect(studio.getByRole("heading")).toBeInViewport({ ratio: 1 });
    await launch.press("Space");
    await search.fill("community");
    await community.getByRole("checkbox").check();
    await search.fill(" SUMMER ");
    await expect(page.getByText("2 selected · 2 shown")).toBeVisible();
    await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(2);
    await page.screenshot({ path: testInfo.outputPath("search-390.png") });
    await search.fill("unknown");
    await search.press("Enter");
    await expect(page.getByText("2 selected · 0 shown")).toBeVisible();
    await search.press("Escape");
    await all.press("ArrowRight");
    await expect(selected).toBeChecked();
    await expect(page.getByRole("checkbox")).toHaveCount(2);
    await page.screenshot({ path: testInfo.outputPath("selected-390.png") });
    await show.click();
    await expect(page.getByText("2 of 2 boards loaded")).toBeVisible();
    const edit = page.getByRole("button", { name: "Edit boards" });
    await edit.click();
    await page.keyboard.press("Tab");
    await expect(search).toBeFocused();
    await search.fill("partnerships");
    const longName = page.getByRole("checkbox", { name: /Collaborations/ });
    await longName.check();
    await page.setViewportSize({ width: 320, height: 740 });
    await expect(show).toBeInViewport({ ratio: 1 });
    expect(await page.getByRole("main").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("2 of 2 boards loaded")).toBeVisible();
    await edit.click();
    await expect(longName).not.toBeChecked();
    await selected.check();
    await expect(page.getByRole("checkbox")).toHaveCount(2);
    await updateDoc(refs[11], { members: [owner.uid] });
    await expect(page.getByText("1 selected")).toBeVisible();
    await expect(community).toHaveCount(0);
    await expect(launch).toBeChecked();
    await launch.press("Space");
    await expect(selected).toBeFocused();
    await expect(show).toBeDisabled();
    await expect(page.getByText(/No boards selected/)).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("1 of 1 board loaded")).toBeVisible();
  } finally {
    await Promise.all([deleteApp(owner.app), deleteApp(member.app)]);
  }
});

test("personal tasks combine selected legacy and upgraded boards and remove revoked results", async ({ page }, testInfo) => {
  const owner = await localAccount("Alex Chen");
  const member = await localAccount("Casey Lin");
  try {
    const db = localDB(owner.app);
    const createBoard = async (workspace, title) => {
      const id = randomUUID();
      const room = doc(db, "workspaces", id);
      const board = doc(db, "projects", randomUUID());
      await setDoc(room, { id, title: workspace, owner: owner.uid, members: [owner.uid], projects: [] });
      await setDoc(board, { id: board.id, workspaceID: id, title, lists: [] });
      await updateDoc(room, { members: [owner.uid, member.uid], projects: [{ id: board.id, title }] });
      return { room, board };
    };
    const launch = await createBoard("Design studio", "Website launch");
    const mobile = await createBoard("Product team", "Mobile checkout");
    const today = await page.evaluate(() => new Date().setHours(23, 59, 59, 999));
    const time = { start: today - 86400000, deadline: today };
    const mine = { owner: [member.uid] };
    const hidden = { id: "hidden", title: "Other member only", owner: [owner.uid] };
    const legacy = [
      { id: "copy", title: "Write the launch email", ...mine, time },
      { id: "plan", title: "Plan the release meeting", ...mine },
      hidden,
    ];
    await updateDoc(launch.board, { lists: [{ id: "done", title: "Done", cards: legacy }] });
    const cards = [
      { id: "copy", title: "Review mobile checkout screens", time, owner: [owner.uid, member.uid] },
      { id: "test", title: "Check keyboard navigation", time, complete: true, ...mine },
      { id: "design", title: "Share the final mockups", ...mine, time: { start: today - 2 * 86400000, deadline: today - 86400000 } },
      hidden,
    ];
    const batch = writeBatch(db);
    batch.update(mobile.board, { boardLists: ["todo:To do"], cardIds: cards.map(card => card.id) });
    cards.forEach((card, position) => batch.set(doc(mobile.board, "cards", card.id), { ...card, position, listId: "todo" }));
    await batch.commit();

    await login(page, member);
    await page.getByRole("button", { name: "My tasks", exact: true }).click();
    const show = page.getByRole("button", { name: "Show tasks" });
    await expect(show).toBeDisabled();
    const website = page.getByRole("checkbox", { name: /Website launch/ });
    await website.press("Space");
    await page.getByRole("checkbox", { name: /Mobile checkout/ }).check();
    await inspectPage(page, testInfo, "boards");
    await show.click();
    const results = page.getByRole("list", { name: "Task results" });
    const all = page.getByRole("button", { name: /Assigned to me/ });
    const todayFilter = page.getByRole("button", { name: /Due today/ });
    const completed = page.getByRole("button", { name: /Completed/ });
    await expect(all).toContainText("5");
    await expect(todayFilter).toContainText("2");
    await expect(completed).toContainText("1");
    await expect(results.getByRole("link")).toHaveCount(5);
    await expect(results).not.toContainText(hidden.title);
    await expect(results.getByRole("link").first()).toContainText("Overdue");
    await inspectPage(page, testInfo, "tasks");
    await todayFilter.press("Enter");
    await expect(results.getByRole("link")).toHaveCount(2);
    await completed.click();
    await expect(results.getByRole("link")).toHaveCount(1);
    await expect(results).toContainText("Check keyboard navigation");
    await all.click();
    await updateDoc(doc(mobile.board, "cards", "copy"), { complete: true });
    await page.getByRole("button", { name: "Refresh" }).click();
    await expect(completed).toContainText("2");
    await expect(todayFilter).toContainText("1");
    await updateDoc(launch.room, { members: [owner.uid] });
    await expect(all).toContainText("3");
    await expect(results).not.toContainText("Website launch");
    await page.getByRole("button", { name: "Edit boards" }).click();
    await expect(website).toHaveCount(0);
    await page.getByRole("button", { name: "Cancel" }).click();
    await results.getByRole("link", { name: /Review mobile checkout/ }).click();
    await expect(page.getByLabel("Card title", { exact: true })).toHaveValue("Review mobile checkout screens");
  } finally {
    await Promise.all([deleteApp(owner.app), deleteApp(member.app)]);
  }
});

test("board terminology follows a newly created board from its workspace to search and My tasks", async ({ page }, testInfo) => {
  const owner = await localAccount("Alex Chen");
  try {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.setViewportSize({ width: 1366, height: 768 });
    const capture = async name => {
      await page.mouse.move(1, 1);
      await page.screenshot({ path: testInfo.outputPath(name + ".png") });
    };
    await login(page, owner);
    await expect(page.getByText("Create your first workspace, then add a board for your team.")).toBeVisible();
    await capture("welcome");
    await page.getByRole("button", { name: "Create New Workspace" }).click();
    await page.getByLabel("New workspace", { exact: true }).fill("Design studio");
    await page.getByRole("button", { name: "Add new workspace" }).click();
    await expect(page.getByText("1 workspace · 0 boards")).toBeVisible();
    await page.getByRole("link", { name: "Design studio", exact: true }).click();
    await expect(page.getByRole("button", { name: "Boards", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByText(/Choose New board/)).toBeVisible();
    await capture("workspace");
    await page.getByRole("button", { name: "New board" }).press("Enter");
    const name = page.getByRole("textbox", { name: "Board name" });
    await name.fill("Website launch");
    await page.getByRole("button", { name: "Create board" }).click();
    await expect(page.getByText("Board created", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "OK", exact: true }).click();
    const link = page.getByRole("list", { name: "Boards" }).getByRole("link", { name: "Website launch" });
    await expect(link).toHaveAttribute("href", /^\/workspace\/[^/]+\/project\/[^/]+$/);
    const path = await link.getAttribute("href");
    await page.getByRole("banner").getByRole("link", { name: "Dashboard" }).click();
    await expect(page.getByRole("link", { name: "Website launch", exact: true })).toHaveAttribute("href", path);
    await expect(page.getByText("1 workspace · 1 board")).toBeVisible();
    await expect(page.getByText("1 board · 1 member")).toBeVisible();
    await capture("dashboard");
    await page.getByRole("searchbox", { name: "Search workspaces and boards" }).fill("launch");
    const result = page.getByRole("link", { name: /Website launch.*Board.*Design studio/ });
    await expect(result).toHaveAttribute("href", path);
    await expect(result.getByText("Board · Design studio · My workspaces")).toBeVisible();
    await capture("search");
    await result.press("Enter");
    await expect(page.getByRole("heading", { name: "Website launch" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Board", exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Progress Chart" }).click();
    await expect(page.getByRole("main", { name: "Board progress" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to board" })).toHaveAttribute("href", path);
    await page.getByRole("banner").getByRole("link", { name: "Dashboard" }).click();
    const recent = page.getByRole("region", { name: "Recently viewed" });
    await expect(recent.getByRole("link", { name: /Board · Design studio.*Website launch/ })).toHaveAttribute("href", path);
    await capture("recent");
    await page.getByRole("button", { name: "My tasks", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Choose boards" })).toBeVisible();
    await page.getByRole("checkbox", { name: /Website launch/ }).check();
    await capture("picker");
    await page.getByRole("button", { name: "Show tasks" }).click();
    await expect(page.getByText("1 of 1 board loaded")).toBeVisible();
    await expect(page.getByText("No tasks assigned to you on these boards.")).toBeVisible();
  } finally {
    await deleteApp(owner.app);
  }
});

test("workspace board directory keeps titles and creation within reach", async ({ page }, testInfo) => {
  const owner = await localAccount("Alex Chen");
  const member = await localAccount("Jamie Lin");
  try {
    const db = localDB(owner.app);
    const id = randomUUID();
    const workspace = doc(db, "workspaces", id);
    const titles = ["Website redesign", "Brand guidelines", "Research", "Typography", "Photography",
      "Illustrations", "Design system", "Motion", "Icons", "Templates", "Testing", "Summer launch"];
    const projects = titles.map((title, i) => ({ title, id: id + "-" + i }));
    await setDoc(workspace, { id, title: "Design studio", owner: owner.uid, members: [owner.uid], projects: [] });
    await Promise.all(projects.map(project => setDoc(doc(db, "projects", project.id),
      { ...project, workspaceID: id, lists: [] })));
    await updateDoc(workspace, { projects, members: [owner.uid, member.uid] });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await login(page, owner);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("link", { name: /View all boards/ }).click();
    const cover = page.getByRole("button", { name: "Change cover" });
    const create = page.getByRole("button", { name: "New board", exact: true });
    const list = page.getByRole("list", { name: "Boards" });
    const links = list.getByRole("link");
    await expect(links).toHaveCount(12);
    await expect(links.first()).toHaveAccessibleName(titles[0]);
    await expect(links.first()).toHaveAttribute("href", `/workspace/${id}/project/${projects[0].id}`);
    const visible = () => links.evaluateAll(items => items.filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.top >= 70 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth;
    }).length);
    const counts = {};
    const capture = async name => {
      await page.mouse.move(1, 1);
      await expect(cover).toBeInViewport({ ratio: 1 });
      await expect(create).toBeInViewport({ ratio: 1 });
      await expect.poll(visible, { message: name }).toBeGreaterThanOrEqual(3);
      counts[name] = await visible();
      await page.screenshot({ path: testInfo.outputPath(name + ".png") });
    };
    await capture("default");
    await cover.press("Enter");
    await page.getByRole("radio", { name: "Alpine lake" }).check();
    await page.getByRole("button", { name: "Save cover" }).click();
    await expect(page.locator("[data-cover]")).toHaveAttribute("data-cover", "alpine");
    for (const style of ["Classic", "Pixel", "Soft"]) {
      await page.getByRole("button", { name: "Visual style" }).click();
      await page.getByRole("radio", { name: style }).check();
      await page.keyboard.press("Escape");
      for (const [width, height] of [[390, 844], [1366, 768], [740, 360], [320, 740]]) {
        await page.setViewportSize({ width, height });
        await checkThemes(page, width, {
          title: page.getByRole("heading", { name: "Design studio" }),
          mark: list.getByText("WR", { exact: true }), board: links.first(), create,
        }, async () => {
          await expect(create).toBeInViewport({ ratio: 1 });
          await expect(cover).toBeInViewport({ ratio: 1 });
          await expect(links.first()).toBeInViewport({ ratio: 1 });
          expect(await list.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
          if (width === 390) expect(await visible()).toBeGreaterThanOrEqual(3);
        });
        if (width === 390 || width === 1366) await capture(style + "-" + width);
      }
    }
    await writeFile(testInfo.outputPath("visible-boards.json"), JSON.stringify(counts));
    await page.setViewportSize({ width: 390, height: 844 });
    await create.press("Enter");
    const dialog = page.getByRole("dialog", { name: "New board" });
    const input = dialog.getByRole("textbox", { name: "Board name" });
    await expect(input).toBeFocused();
    for (const name of ["   ", "x".repeat(31)]) {
      await input.fill(name);
      await input.press("Enter");
      await expect(dialog.getByRole("alert")).toBeVisible();
      await expect(input).toBeFocused();
    }
    await input.press("Escape");
    await expect(create).toBeFocused();
    await expect(links).toHaveCount(12);
    await page.keyboard.press("Tab");
    await expect(links.first()).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: titles[0] })).toBeVisible();
    await page.goBack();
    await create.click();
    await expect(input).toHaveValue("");
    await input.fill("  Design review  ");
    await page.screenshot({ path: testInfo.outputPath("create.png") });
    await input.press("Enter");
    await page.getByRole("button", { name: "OK", exact: true }).click();
    await expect(links).toHaveCount(13);
    await expect(links.last()).toHaveAccessibleName("Design review");
    await page.reload();
    await expect(links).toHaveCount(13);
    await page.setViewportSize({ width: 1280, height: 850 });
    const longID = randomUUID();
    const longWorkspace = doc(db, "workspaces", longID);
    const longTitle = "WorkspaceNavigationExperiments";
    const shared = [longTitle, "產品開發進度", "Research", "👩‍💻 設計交付", "Photography", "Illustrations"]
      .map((title, index) => ({ id: longID + "-" + index, title }));
    await setDoc(longWorkspace, { id: longID, title: "International design & research studio",
      owner: owner.uid, members: [owner.uid], projects: [] });
    await Promise.all(shared.map(project => setDoc(doc(db, "projects", project.id),
      { ...project, workspaceID: longID, lists: [] })));
    await updateDoc(longWorkspace, { members: [owner.uid, member.uid], projects: shared });
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Logout" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Logout" }).click();
    await page.waitForURL("**/login");
    await login(page, member);
    await page.goto("/workspace/" + longID);
    await page.setViewportSize({ width: 320, height: 740 });
    await expect(page.locator("[data-cover]")).toHaveAttribute("data-cover", "default");
    await expect(create).toHaveCount(0);
    await expect(links.first()).toHaveAccessibleName(longTitle);
    await expect(links.nth(1)).toHaveAccessibleName("產品開發進度");
    await expect(links.nth(3)).toHaveAccessibleName("👩‍💻 設計交付");
    await expect(links.nth(2)).toBeInViewport({ ratio: 1 });
    for (const target of [links.first(), page.getByRole("heading", { level: 1 })]) {
      expect(await target.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
    }
    await page.screenshot({ path: testInfo.outputPath("long.png") });
    await links.first().click();
    await expect(page.getByRole("heading", { name: longTitle })).toBeVisible();
  } finally {
    await Promise.all([deleteApp(owner.app), deleteApp(member.app)]);
  }
});

test("workspace covers support keyboard preview, local persistence and reset", async ({ page }, testInfo) => {
  const owner = await localAccount("Alex Chen");
  const member = await localAccount("Jamie Lin");
  try {
    const db = localDB(owner.app);
    const id = randomUUID();
    const workspace = doc(db, "workspaces", id);
    await setDoc(workspace, { id, title: "Design studio", owner: owner.uid, members: [owner.uid], projects: [] });
    await updateDoc(workspace, { members: [owner.uid, member.uid] });
    const other = randomUUID();
    await setDoc(doc(db, "workspaces", other), {
      id: other, title: "Product team", owner: owner.uid, members: [owner.uid], projects: [],
    });
    await login(page, owner);
    const studio = page.getByRole("link", { name: "Design studio", exact: true });
    await studio.click();
    const edit = page.getByRole("button", { name: "Change cover" });
    const dialog = page.getByRole("dialog", { name: "Workspace cover" });
    const choice = name => dialog.getByRole("radio", { name });
    const save = dialog.getByRole("button", { name: "Save cover" });
    const banner = page.locator("[data-cover]");
    await edit.click();
    await expect(choice("Theme default")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(choice("Alpine lake")).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(edit).toBeFocused();
    await expect(banner).toHaveAttribute("data-cover", "default");
    await edit.click();
    await expect(choice("Theme default")).toBeChecked();
    await choice("Alpine lake").check();
    await page.screenshot({ path: testInfo.outputPath("cover-picker.png") });
    await save.click();
    await expect(banner).toHaveAttribute("data-cover", "alpine");
    await page.reload();
    await expect(banner).toHaveAttribute("data-cover", "alpine");
    await inspectPage(page, testInfo, "cover");
    await page.setViewportSize({ width: 320, height: 740 });
    await edit.click();
    await expect(choice("Alpine lake")).toBeFocused();
    await choice("Lighthouse").check();
    await expect(save).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath("cover-picker-mobile.png") });
    await save.click();
    await expect(banner).toHaveAttribute("data-cover", "lighthouse");
    await page.screenshot({ path: testInfo.outputPath("cover-lighthouse.png") });
    await page.setViewportSize({ width: 740, height: 360 });
    await edit.click();
    await choice("Orbit").check();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(banner).toHaveAttribute("data-cover", "lighthouse");
    await page.setViewportSize({ width: 1280, height: 850 });
    await edit.click();
    await choice("Orbit").check();
    await save.click();
    await page.goto("/dashboard");
    await expect(studio.locator("[data-cover]")).toHaveAttribute("data-cover", "orbit");
    await expect(page.getByRole("link", { name: "Product team" }).locator("[data-cover]")).toHaveCount(0);
    await page.screenshot({ path: testInfo.outputPath("cover-dashboard.png") });
    const switchAccount = async account => {
      await page.getByRole("button", { name: "Logout" }).click();
      await page.getByRole("dialog").getByRole("button", { name: "Logout" }).click();
      await page.waitForURL("**/login");
      await login(page, account);
    };
    await switchAccount(member);
    await studio.click();
    await expect(banner).toHaveAttribute("data-cover", "default");
    await edit.click();
    await choice("Alpine lake").check();
    await save.click();
    await page.goto("/dashboard");
    await expect(studio.locator("[data-cover]")).toHaveAttribute("data-cover", "alpine");
    await switchAccount(owner);
    await expect(studio.locator("[data-cover]")).toHaveAttribute("data-cover", "orbit");
    await studio.click();
    await edit.click();
    await choice("Theme default").check();
    await save.click();
    await page.reload();
    await expect(banner).toHaveAttribute("data-cover", "default");
    await page.goto("/dashboard");
    await expect(studio).toBeVisible();
    await expect(banner).toHaveCount(0);
  } finally {
    await Promise.all([deleteApp(owner.app), deleteApp(member.app)]);
  }
});
