// ─── FIREBASE AUTH – só para a página de administração (html/admin.html) ──────────

import {
    EmailAuthProvider, createUserWithEmailAndPassword, getAuth, onAuthStateChanged,
    reauthenticateWithCredential, sendPasswordResetEmail, signInWithEmailAndPassword,
    signOut, updatePassword, verifyBeforeUpdateEmail
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getApps, initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { app, firebaseConfig } from "./firebase-config.js";

export const auth = getAuth(app);
export {
    EmailAuthProvider, onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail,
    signInWithEmailAndPassword, signOut, updatePassword, verifyBeforeUpdateEmail
};

export async function criarUsuarioSemTrocarSessao(email, senha) {
    const NOME = "criador-de-usuarios";
    const secundario = getApps().find((a) => a.name === NOME) ?? initializeApp(firebaseConfig, NOME);
    const auth2 = getAuth(secundario);
    const { user } = await createUserWithEmailAndPassword(auth2, email, senha);
    await signOut(auth2);
    return user.uid;
}
// ──────────────────────────────────────────────────────────────────────────────────