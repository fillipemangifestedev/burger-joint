// ─── FIREBASE – configuração compartilhada (menu.js e admin.js) ───────────────────
// Carrega o SDK modular direto do CDN oficial do Google (sem npm, bundler ou dotenv).
// Versão do SDK: 13.4.0, escrita nos 3 imports deste arquivo e no de firebase-admin.js.
// Para atualizar, troque o número nesses 4 lugares.
//
// Firestore LITE: leitura e escrita simples (getDocs, setDoc...), bem menor que o SDK
// completo. Só não tem listeners em tempo real (onSnapshot), que este site não usa.

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js";

// COLE AQUI a config do seu app Web (Console do Firebase → Configurações do projeto →
// Seus apps → Config). Ela é pública por natureza: vai para o navegador de qualquer
// visitante. A segurança NÃO está em escondê-la e sim nas regras (firestore.rules).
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

// Funções do Firestore reexportadas daqui: a versão do SDK fica em um lugar só.
export {
    Timestamp, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js";
// ──────────────────────────────────────────────────────────────────────────────────