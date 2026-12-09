// ─── FIREBASE – shared setting (menu.js / admin.js) ───────────────────

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js";

export const firebaseConfig = {
    apiKey: "AIzaSyB3-O8Np0rNnEw1PK4WrnS4jDL10ovKGv0",
    authDomain: "fir-burgur.firebaseapp.com",
    projectId: "fir-burgur",
    storageBucket: "fir-burgur.firebasestorage.app",
    messagingSenderId: "947381284635",
    appId: "1:947381284635:web:c2f1a6abc2ed0df3d7edbe"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export {
    collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js";
// ──────────────────────────────────────────────────────────────────────────────────