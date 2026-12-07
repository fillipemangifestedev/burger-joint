
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js";

const firebaseConfig = {
    apiKey: process.env.API_Key,
    authDomain: process.env.AUTH_DOMAIN,
    projectId: process.env.PROJECT_ID,
    storageBucket: process.env.STORAGE_BUCKET,
    messagingSenderId: process.env.MESSAGING_SEMDER_ID,
    appId: process.env.APP_ID,
    measurementId: process.env.MEASUREMENT_ID
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export {
    collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js";