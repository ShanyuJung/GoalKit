const { spawnSync } = require("node:child_process");
const { setTimeout: delay } = require("node:timers/promises");

// Node fetch can report either a reset or a closed socket during JVM shutdown.
const socketClosed = error => ["ECONNRESET", "UND_ERR_SOCKET"].includes(error.cause?.code);

async function stopFirestore(host) {
  const url = `http://${host}`;
  try {
    const response = await fetch(`${url}/shutdown`, {
      method: "POST",
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) throw new Error(`Firestore emulator shutdown returned HTTP ${response.status}.`);
    await response.text();
  } catch (error) {
    // Still require a refused connection below before reporting success.
    if (!socketClosed(error)) throw error;
  }

  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      await fetch(url, { signal: AbortSignal.timeout(250) });
    } catch (error) {
      if (error.cause?.code === "ECONNREFUSED") return;
      if (error.name !== "TimeoutError" && !socketClosed(error)) throw error;
    }
    await delay(100);
  }
  throw new Error("Firestore emulator did not stop after its shutdown request.");
}

async function main() {
  const { FIRESTORE_EMULATOR_HOST: host, GCLOUD_PROJECT: project } = process.env;
  if (host !== "127.0.0.1:8088" || !["demo-goalkit-security", "demo-goalkit-browser"].includes(project)) {
    throw new Error("Run this command with GoalKit's local Firebase emulator test scripts.");
  }
  const test = spawnSync(process.execPath, process.argv.slice(2), { stdio: "inherit" });
  await stopFirestore(host);
  if (test.error) throw test.error;
  process.exitCode = test.status ?? 1;
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
