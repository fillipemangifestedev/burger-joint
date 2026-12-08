// ─── FIREBASE – configuração compartilhada (menu.js e admin.js) ───────────────────

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js";

export const firebaseConfig = {
    apiKey: "AIzaSyAsttzGDrxSsLS9SKYjp5kZ2vmVQh7vQsA",
    authDomain: "burgur-8e1b3.firebaseapp.com",
    projectId: "burgur-8e1b3",
    storageBucket: "burgur-8e1b3.firebasestorage.app",
    messagingSenderId: "733621207051",
    appId: "1:733621207051:web:fc76ac327fd5367a9e470e"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export {
    collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js";
// ──────────────────────────────────────────────────────────────────────────────────