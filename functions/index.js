const functions = require("firebase-functions/v1");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

initializeApp();
const firestore = getFirestore();

exports.onUserStatusChanged = functions.database
  .ref("/status/{uid}")
  .onUpdate(async (change, context) => {
    const eventStatus = change.after.val();
    const userStatusFirestoreRef = firestore.doc(`users/${context.params.uid}`);
    const statusSnapshot = await change.after.ref.once("value");
    const status = statusSnapshot.val();
    if (status.last_changed > eventStatus.last_changed) {
      return null;
    }
    eventStatus.last_changed = new Date(eventStatus.last_changed);
    return userStatusFirestoreRef.set(eventStatus, { merge: true });
  });
