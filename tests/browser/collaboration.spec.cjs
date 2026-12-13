const { test, expect } = require("@playwright/test");
const { initializeApp, deleteApp } = require("firebase/app");
const { connectAuthEmulator, createUserWithEmailAndPassword, getAuth, updateProfile } = require("firebase/auth");
const { connectFirestoreEmulator, doc, getDocFromServer, getFirestore, setDoc, updateDoc } = require("firebase/firestore");
const { randomUUID } = require("node:crypto");

const projectId = "demo-goalkit-browser";
const password = "local-only-password";

test("an unknown URL redirects to the home page", async ({ page }) => {
  await page.goto("/unknown-route");
  await page.waitForURL("/");
  await expect(page).toHaveTitle("GoalKit");
});

async function createAccount(app, name, suffix) {
  const auth = getAuth(app);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  const email = `${name.toLowerCase()}-${suffix}@example.test`;
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(user, { displayName: name });
  return { email, uid: user.uid };
}

async function login(page, email, boardPath) {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await page.waitForURL("**/dashboard");
  await page.goto(boardPath);
  await expect(page.getByText("Original card", { exact: true })).toBeVisible();
}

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
      { id: "todo", title: "To do", cards: [{ id: "moving", title: "Original card", ...(upgraded && { todo: checklist }) }] },
      { id: "done", title: "Done", cards: [{ id: "keep", title: "Existing card" }] },
    ] });

    const editorPage = await editorContext.newPage();
    const moverPage = await moverContext.newPage();
    await Promise.all([login(editorPage, owner.email, boardPath), login(moverPage, mover.email, boardPath)]);
    if (upgraded) {
      await expect(moverPage.getByRole("button", { name: "Upgrade card storage" })).toHaveCount(0);
      const upgrade = editorPage.getByRole("button", { name: "Upgrade card storage" });
      await upgrade.click();
      await expect(upgrade).toHaveCount(0);
      await expect.poll(async () => (await getDocFromServer(board)).data().cardIds).toEqual(["moving", "keep"]);
      await expect(moverPage.getByText("Original card", { exact: true })).toBeVisible();
    }
    const storedCard = async id => (await getDocFromServer(doc(board, "cards", id))).data();
    await editorPage.getByText("Original card", { exact: true }).click();
    await editorPage.getByRole("button", { name: "Delete Card" }).click();
    const deleteDialog = editorPage.getByRole("dialog", { name: "Confirm to delete selected card" });
    await expect(deleteDialog).toBeVisible();
    await deleteDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(deleteDialog).toBeHidden();
    const title = editorPage.locator('input[value="Original card"]');
    await expect(title).toBeVisible();
    if (upgraded) await expect(editorPage.getByText(checklist[0].title, { exact: true })).toBeVisible();

    const handle = moverPage.locator('[data-rbd-drag-handle-draggable-id="moving"]');
    await handle.press("Space");
    await expect.poll(async () => (await getDocFromServer(board)).data().draggingCards).toEqual([
      { cardID: "moving", displayName: "Mover" },
    ]);
    const cardIndicator = page => page.locator('[data-rbd-draggable-id="moving"] > div')
      .evaluate(card => getComputedStyle(card, "::before").content);
    await expect.poll(() => cardIndicator(editorPage)).toBe('"Mover"');

    await title.fill("Edited while dragging");
    await editorPage.keyboard.press("Tab");
    await expect.poll(async () => upgraded
      ? (await storedCard("moving"))?.title
      : (await getDocFromServer(board)).data().lists[0].cards[0]?.title)
      .toBe("Edited while dragging");

    await moverPage.keyboard.press("ArrowRight");
    await moverPage.keyboard.press("Space");
    if (upgraded) {
      await expect.poll(async () => (await storedCard("moving"))?.listId).toBe("done");
      await expect.poll(async () => (await getDocFromServer(board)).data().draggingCards).toEqual([]);
    } else {
      await expect.poll(async () => {
        const { lists, draggingCards } = (await getDocFromServer(board)).data();
        return { source: lists[0].cards, target: lists[1].cards.find(card => card.id === "moving"), draggingCards };
      }).toEqual({ source: [], target: { id: "moving", title: "Edited while dragging" }, draggingCards: [] });
    }

    await Promise.all([editorPage.goto(boardPath), moverPage.reload()]);
    for (const page of [editorPage, moverPage]) {
      const done = page.locator('[data-rbd-droppable-id="done"]');
      await expect(done.getByText("Edited while dragging", { exact: true })).toBeVisible();
      await expect(done.getByText("Existing card", { exact: true })).toBeVisible();
      expect(await cardIndicator(page)).not.toBe('"Mover"');
    }

    await editorPage.getByText("Filter Criteria", { exact: true }).click();
    const keyword = editorPage.getByText("Key word", { exact: true }).locator("..").locator("input");
    await keyword.fill("^edited");
    await expect(editorPage.getByText("Edited while dragging", { exact: true })).toBeVisible();
    await expect(editorPage.getByText("Existing card", { exact: true })).toHaveCount(0);
    await keyword.fill("[");
    await expect(editorPage.getByText("Edited while dragging", { exact: true })).toHaveCount(0);
    await keyword.clear();
    await expect(editorPage.getByText("Existing card", { exact: true })).toBeVisible();

    await editorPage.getByText("Existing card", { exact: true }).click();
    await editorPage.getByRole("button", { name: "Delete Card" }).click();
    await editorPage.getByRole("dialog", { name: "Confirm to delete selected card" })
      .getByRole("button", { name: "Yes, delete it!" }).click();
    await expect(moverPage.getByText("Existing card", { exact: true })).toHaveCount(0);
    await expect(moverPage.getByText("Edited while dragging", { exact: true })).toBeVisible();

    const done = moverPage.locator('[data-rbd-droppable-id="done"]');
    await done.getByPlaceholder("+ Add new card").fill("Generated ID card");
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

    await moverPage.goto(`${boardPath}/chart/progress`);
    await expect(moverPage.getByText("Task Distribution", { exact: true })).toBeVisible();
    await expect(moverPage.locator(".recharts-pie-sector").first()).toBeVisible();
  } finally {
    await Promise.all([editorContext.close(), moverContext.close(), deleteApp(ownerApp), deleteApp(moverApp)]);
  }
});
