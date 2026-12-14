// ─── FIREBASE AUTH – só para a página de administração (html/admin.html) ──────────

import {
    EmailAuthProvider, getAuth, onAuthStateChanged, reauthenticateWithCredential,
    sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updatePassword,
    verifyBeforeUpdateEmail
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { app } from "./firebase-config.js";

export const auth = getAuth(app);
export {
    EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail,
    signInWithEmailAndPassword, signOut, updatePassword, verifyBeforeUpdateEmail
};
// ──────────────────────────────────────────────────────────────────────────────────