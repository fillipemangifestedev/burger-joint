// ─── FIREBASE AUTH – só para a página de administração (html/admin.html) ──────────

import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut }
    from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { app } from "./firebase-config.js";

export const auth = getAuth(app);
export { onAuthStateChanged, signInWithEmailAndPassword, signOut };
// ──────────────────────────────────────────────────────────────────────────────────