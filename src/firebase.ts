import { connectFirestoreEmulator, getFirestore, initializeFirestore } from "firebase/firestore";
import { app, isBrowserEmulator } from "./firebaseAuth";
export { app, auth, firebaseConfig } from "./firebaseAuth";

export const db = isBrowserEmulator
  ? initializeFirestore(app, { experimentalForceLongPolling: true })
  : getFirestore(app);

if (isBrowserEmulator) {
  connectFirestoreEmulator(db, "127.0.0.1", 8088);
}

export default app;
