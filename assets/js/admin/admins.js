// ─── ADMIN › ADMINISTRADORES: listar, adicionar, enviar link de senha e remover ───

import { criarUsuarioSemTrocarSessao, auth, sendPasswordResetEmail } from "../firebase-admin.js";
import { collection, db, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from "../firebase-config.js";
import { el } from "../utils.js";
import { $, botaoMini, ctx, friendly, say } from "./ui.js";

const ui = {
    tbody: $("admins-body"), form: $("admin-form"), email: $("admin-email"), uid: $("admin-uid"),
    uidBox: $("admin-uid-box"), salvar: $("admin-save-btn"), dica: $("admin-dica")
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UID = /^[A-Za-z0-9_-]{6,128}$/;
let admins = [];

const modo = () => document.querySelector("input[name=admin-modo]:checked").value;


function senhaAleatoria() {
    const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
    const bytes = crypto.getRandomValues(new Uint32Array(24));
    return Array.from(bytes, (b) => alfabeto[b % alfabeto.length]).join("");
}

export async function carregarAdmins() {
    try {
        const snap = await getDocs(collection(db, "admins"));
        admins = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.email ?? "").localeCompare(b.email ?? ""));
        renderizar();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
}

function renderizar() {
    ui.tbody.replaceChildren(...admins.map((a) => {
        const eu = a.id === ctx.state.uid;
        return el("tr", {},
            el("td", {}, `${a.email ?? "(sem e-mail)"}${eu ? " (você)" : ""}`),
            el("td", {}, el("code", { title: a.id }, `${a.id.slice(0, 8)}…`)),
            el("td", { class: "col-acoes" }, el("div", { class: "acoes" },
                botaoMini("Enviar link de senha", "senha", a.id),
                el("button", {
                    type: "button", class: "mini perigo", "data-acao": "remover", "data-id": a.id,
                    disabled: eu, title: eu ? "Você não pode remover a si mesmo" : false
                }, "Remover")))
        );
    }));
}

ui.tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const alvo = admins.find((a) => a.id === btn.dataset.id);
    if (!alvo) return;
    try {
        if (btn.dataset.acao === "senha") {
            if (!alvo.email) return say("Esse admin não tem e-mail cadastrado.", "err");
            await sendPasswordResetEmail(auth, alvo.email);
            say(`Enviamos para ${alvo.email} um link para definir uma nova senha.`, "ok");
        } else if (btn.dataset.acao === "remover") {
            if (!confirm(`Remover o acesso de administrador de ${alvo.email}? A conta continua existindo, mas sem poderes.`)) return;
            await deleteDoc(doc(db, "admins", alvo.id));
            say(`${alvo.email} não é mais administrador.`, "ok");
            await carregarAdmins();
        }
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});

/* ---------- alternar entre "criar conta" e "conta já existe" ---------- */
function atualizarModo() {
    const existente = modo() === "existente";
    ui.uidBox.hidden = !existente;
    ui.uid.required = existente;
    ui.dica.textContent = existente
        ? "Use quando a conta já existe (criada no Console ou por outra pessoa). A pessoa entra uma vez no painel e te passa o UID que aparece na tela."
        : "Cria a conta com uma senha aleatória e envia um e-mail para a pessoa definir a própria senha. Exige a criação de contas ligada no Console (veja o README).";
}
document.querySelectorAll("input[name=admin-modo]").forEach((r) => r.addEventListener("change", atualizarModo));
atualizarModo();

/* ---------- adicionar ---------- */
ui.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = ui.email.value.trim().toLowerCase();
    if (!EMAIL.test(email)) return say("Informe um e-mail válido.", "err");
    if (admins.some((a) => (a.email ?? "").toLowerCase() === email)) return say("Esse e-mail já é administrador.", "err");

    ui.salvar.disabled = true;
    let uid = null;
    try {
        if (modo() === "criar") {
            uid = await criarUsuarioSemTrocarSessao(email, senhaAleatoria());
        } else {
            uid = ui.uid.value.trim();
            if (!UID.test(uid)) return say("UID inválido. Copie o código inteiro mostrado na tela do novo admin.", "err");
        }
        const ref = doc(db, "admins", uid);
        if ((await getDoc(ref)).exists()) return say("Esse UID já é administrador.", "err");
        await setDoc(ref, { email, criadoEm: serverTimestamp(), criadoPor: ctx.state.uid });

        let aviso = "";
        if (modo() === "criar") {
            try { await sendPasswordResetEmail(auth, email); aviso = ` Enviamos um e-mail para ${email} definir a senha.`; }
            catch { aviso = " Não consegui enviar o e-mail de senha: use \"Enviar link de senha\" na lista."; }
        }
        ui.form.reset();
        atualizarModo();
        say(`${email} agora é administrador.${aviso}`, "ok");
        await carregarAdmins();
    } catch (err) {
        console.error(err);

        const sobra = uid && modo() === "criar" ? ` (a conta foi criada, UID ${uid}: use "Conta já existe" para promovê-la)` : "";
        say(friendly(err) + sobra, "err");
    } finally {
        ui.salvar.disabled = false;
    }
});