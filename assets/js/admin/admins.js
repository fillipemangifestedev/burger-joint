// ─── ADMIN › ADMINISTRADORES: promover, editar o e-mail, enviar link de senha e remover ──

import { auth, sendPasswordResetEmail } from "../firebase-admin.js";
import { collection, db, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from "../firebase-config.js";
import { el } from "../utils.js";
import { $, botaoMini, ctx, friendly, say } from "./ui.js";

const ui = {
    tbody: $("admins-body"), form: $("admin-form"), titulo: $("admin-form-title"), email: $("admin-email"),
    uid: $("admin-uid"), salvar: $("admin-save-btn"), cancelar: $("admin-cancel-btn")
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UID = /^[A-Za-z0-9_-]{6,128}$/;
let admins = [];
let editandoId = null;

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
                botaoMini("Editar", "editar", a.id),
                botaoMini("Enviar link de senha", "senha", a.id),
                el("button", {
                    type: "button", class: "mini perigo", "data-acao": "remover", "data-id": a.id,
                    disabled: eu, title: eu ? "Você não pode remover a si mesmo" : false
                }, "Remover")))
        );
    }));
}

function limpar() {
    ui.form.reset();
    editandoId = null;
    ui.titulo.textContent = "Novo administrador";
    ui.salvar.textContent = "Adicionar administrador";
    ui.uid.disabled = false;
    ui.cancelar.hidden = true;
}

ui.cancelar.addEventListener("click", limpar);

ui.tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const alvo = admins.find((a) => a.id === btn.dataset.id);
    if (!alvo) return;
    try {
        if (btn.dataset.acao === "editar") {
            editandoId = alvo.id;
            ui.titulo.textContent = `Editando: ${alvo.email}`;
            ui.salvar.textContent = "Salvar alteração";
            ui.email.value = alvo.email ?? "";
            ui.uid.value = alvo.id;
            ui.uid.disabled = true;
            ui.cancelar.hidden = false;
            ui.form.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (btn.dataset.acao === "senha") {
            if (!alvo.email) return say("Esse admin não tem e-mail cadastrado.", "err");
            await sendPasswordResetEmail(auth, alvo.email);
            say(`Enviamos para ${alvo.email} um link para definir uma nova senha.`, "ok");
        } else if (btn.dataset.acao === "remover") {
            if (!confirm(`Remover o acesso de administrador de ${alvo.email}? A conta continua existindo, mas sem poderes.`)) return;
            await deleteDoc(doc(db, "admins", alvo.id));
            if (editandoId === alvo.id) limpar();
            say(`${alvo.email} não é mais administrador.`, "ok");
            await carregarAdmins();
        }
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});

ui.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = ui.email.value.trim().toLowerCase();
    if (!EMAIL.test(email)) return say("Informe um e-mail válido.", "err");

    ui.salvar.disabled = true;
    try {
        if (editandoId) {
            await setDoc(doc(db, "admins", editandoId), { email, atualizadoEm: serverTimestamp() }, { merge: true });
            say(`Administrador atualizado: ${email}.`, "ok");
        } else {
            const uid = ui.uid.value.trim();
            if (!UID.test(uid)) return say("UID inválido. Copie o código inteiro (Console → Authentication → Usuários, ou a tela do novo admin).", "err");
            if (admins.some((a) => (a.email ?? "").toLowerCase() === email)) return say("Esse e-mail já é administrador.", "err");
            const ref = doc(db, "admins", uid);
            if ((await getDoc(ref)).exists()) return say("Esse UID já é administrador.", "err");
            await setDoc(ref, { email, criadoEm: serverTimestamp(), criadoPor: ctx.state.uid });
            say(`${email} agora é administrador.`, "ok");
        }
        limpar();
        await carregarAdmins();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.salvar.disabled = false;
    }
});