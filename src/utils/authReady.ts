import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";

// Route loaders run before AuthProvider mounts on a direct page visit.
export const authReady = () => new Promise<void>((resolve, reject) => {
  const unsubscribe = onAuthStateChanged(auth, () => {
    unsubscribe();
    resolve();
  }, reject);
});
