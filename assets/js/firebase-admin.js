// ─── FIREBASE AUTH – só para a página de administração (html/admin.html) ──────────
// Fica separado do firebase-config.js para o menu público NÃO baixar o SDK de login.
//
// IMPORTANTE: o import do Auth vem ANTES do firebase-config.js de propósito, para o
// Auth já estar registrado quando o Firestore for criado (ordem dos módulos ES).
//
// Quem cria contas aqui é SÓ a própria pessoa convidada (tela "Primeiro acesso"), com o
// e-mail do convite. O painel do admin NUNCA cria conta de outra pessoa.

import {
    EmailAuthProvider, createUserWithEmailAndPassword, getAuth, onAuthStateChanged,
    reauthenticateWithCredential, sendEmailVerification, sendPasswordResetEmail,
    signInWithEmailAndPassword, signOut, updatePassword, verifyBeforeUpdateEmail
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { app } from "./firebase-config.js";

export const auth = getAuth(app);
export {
    EmailAuthProvider, createUserWithEmailAndPassword, onAuthStateChanged, reauthenticateWithCredential,
    sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updatePassword,
    verifyBeforeUpdateEmail
};
// ──────────────────────────────────────────────────────────────────────────────────