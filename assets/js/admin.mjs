import { auth, onAuthStateChanged, signInWithEmailAndPassword } from "../assets/js/firebase-admin.js";

import { db, doc, getDoc, setDoc, serverTimestamp } from "../assets/js/firebase-config.js";

const categorias = [
    { id: "classicos", nome: "Clássicos", ordem: 1 },
    { id: "organicos", nome: "Orgânicos", ordem: 2 },
    { id: "vegetarianos", nome: "Vegetarianos", ordem: 3 },
    { id: "veganos", nome: "Veganos", ordem: 4 },
    { id: "combos", nome: "Combos", ordem: 5 },
    { id: "bebidas", nome: "Bebidas", ordem: 6 },
    { id: "sobremesas", nome: "Sobremesas", ordem: 7 },
];

const produtos = [
    {
        id: "smoky-rings", nome: "Smoky Rings", precoCentavos: 4290, categorias: ["classicos"], ordem: 1, destaque: true,
        imagem: "assets/img/burguer/normal/BBQ_burger_with_fries_8e6aea2c.jpg",
        descricao: "Pão brioche, hambúrguer de carne bovina, cheddar, anéis de cebola empanados e molho barbecue. Acompanha batata frita temperada."
    },
    {
        id: "grain-house", nome: "Grain House", precoCentavos: 3690, categorias: ["classicos"], ordem: 2, destaque: false,
        imagem: "assets/img/burguer/normal/Beef_burger_on_whole_grain_a4bc2b55.jpg",
        descricao: "Pão integral com aveia e sementes, hambúrguer de carne bovina grelhado, tomate vermelho e amarelo, alface e molho da casa."
    },
    {
        id: "classic-cheese", nome: "Classic Cheese", precoCentavos: 3490, categorias: ["classicos"], ordem: 3, destaque: false,
        imagem: "assets/img/burguer/normal/Cheeseburger_cut_in_half_with_ba9fade0.jpg",
        descricao: "Pão brioche com gergelim, hambúrguer de carne bovina, cheddar derretido, alface, tomate e picles. Acompanha batata frita ondulada e ketchup."
    },
    {
        id: "crispy-heat", nome: "Crispy Heat", precoCentavos: 3890, categorias: ["classicos"], ordem: 4, destaque: false,
        imagem: "assets/img/burguer/normal/Spicy_fried_chicken_burger_eating_2a7c8333.jpg",
        descricao: "Pão brioche, frango empanado crocante com glaze agridoce picante, coleslaw, picles e cebolinha."
    },
    {
        id: "triple-stack", nome: "Triple Stack", precoCentavos: 5490, categorias: ["classicos"], ordem: 5, destaque: true,
        imagem: "assets/img/burguer/normal/Cheeseburger_with_bacon_and_fries_130d1c3f.jpg",
        descricao: "Pão brioche com gergelim, 3 hambúrgueres de carne bovina, queijo derretido, bacon crocante e cebola caramelizada. Acompanha batata frita."
    },
];

const $ = (id) => document.getElementById(id);

const log = $("log"), btn = $("btn"), loginBox = $("login-box"), loginError = $("login-error");

const addLog = (msg, tipo = "ok") => {
    const span = document.createElement("span");
    span.className = tipo;
    span.textContent = msg;
    log.append(span, document.createElement("br"));
    log.scrollTop = log.scrollHeight;
};

$("login-btn").addEventListener("click", async () => {
    loginError.style.display = "none";
    try {
        await signInWithEmailAndPassword(auth, $("email-input").value.trim(), $("senha-input").value);
    } catch (e) {
        console.error(e);
        loginError.style.display = "block";
    }
});

onAuthStateChanged(auth, (user) => {
    if (user) {
        loginBox.style.display = "none";
        btn.disabled = false;
        log.replaceChildren();
        addLog(`Logado como ${user.email}.`, "ok");
        addLog(`Seu UID: ${user.uid}`, "info");
        addLog("Para poder escrever, o Console do Firebase precisa ter o documento admins/<UID> (veja as regras).", "info");
    } else {
        loginBox.style.display = "flex";
        btn.disabled = true;
    }
});

async function enviar(colecao, item, rotulo, contadores) {
    const { id, ...dados } = item;
    try {
        const ref = doc(db, colecao, id);
        if ((await getDoc(ref)).exists()) {
            addLog(`↷ ${rotulo} já existe, pulado`, "skip");
            contadores.pulados++;
            return;
        }
        await setDoc(ref, { ...dados, ativo: true, criadoEm: serverTimestamp() });
        addLog(`✔ ${rotulo}`, "ok");
        contadores.ok++;
    } catch (e) {
        console.error(e);
        addLog(`✘ ${rotulo} — ${e.code || e.message}`, "err");
        if (e.code === "permission-denied" && !contadores.avisou) {
            contadores.avisou = true;
            addLog("Sem permissão: crie o documento admins/<seu UID> no Console e publique as regras.", "err");
        }
        contadores.erros++;
    }
}

btn.addEventListener("click", async () => {
    btn.disabled = true;
    log.replaceChildren();
    addLog("Iniciando envio...", "info");
    const c = { ok: 0, pulados: 0, erros: 0, avisou: false };

    for (const cat of categorias) await enviar("categorias", cat, `Categoria: ${cat.nome}`, c);
    for (const p of produtos) await enviar("produtos", p, `Produto: ${p.nome}`, c);

    addLog(`CONCLUÍDO: ${c.ok} enviados, ${c.pulados} pulados, ${c.erros} erros`, c.erros ? "err" : "info");
    btn.disabled = false;
});