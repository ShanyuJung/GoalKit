const assert = require("node:assert/strict");
const { test } = require("node:test");

// 限用虛構專案，所有讀寫由測試替身處理。
process.env.GCLOUD_PROJECT = "demo-goalkit-offline";
process.env.FIREBASE_CONFIG = JSON.stringify({
  projectId: process.env.GCLOUD_PROJECT,
  databaseURL: "https://demo-goalkit-offline.firebaseio.com",
});
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8088";
const { getFirestore } = require("firebase-admin/firestore");
const { onUserStatusChanged } = require("./index.js");

test("保留第一代 RTDB 狀態更新觸發器", () => {
  const trigger = onUserStatusChanged.__trigger.eventTrigger;
  assert.equal(trigger.resource, "projects/_/instances/demo-goalkit-offline/refs/status/{uid}");
  assert.equal(trigger.eventType, "providers/google.firebase.database/eventTypes/ref.update");
});

function runUpdate(t, latest) {
  const set = t.mock.fn(async () => "saved");
  const doc = t.mock.method(getFirestore(), "doc", () => ({ set }));
  const after = {
    val: () => ({ state: "online", last_changed: 1000 }),
    ref: {
      once: async event => {
        assert.equal(event, "value");
        return { val: () => ({ last_changed: latest }) };
      },
    },
  };
  const result = onUserStatusChanged.run({ after }, { params: { uid: "member" } });
  return { doc, set, result };
}

test("相同時間的狀態以日期合併至指定使用者，不覆蓋其他欄位", async t => {
  const { doc, set, result } = runUpdate(t, 1000);
  assert.equal(await result, "saved");
  assert.equal(doc.mock.callCount(), 1);
  assert.deepEqual(doc.mock.calls[0].arguments, ["users/member"]);
  assert.equal(set.mock.callCount(), 1);
  assert.deepEqual(set.mock.calls[0].arguments, [
    { state: "online", last_changed: new Date(1000) },
    { merge: true },
  ]);
});

test("資料庫已有較新狀態時不寫回舊事件", async t => {
  const { set, result } = runUpdate(t, 1001);
  assert.equal(await result, null);
  assert.equal(set.mock.callCount(), 0);
});
