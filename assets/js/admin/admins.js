// ─── ADMIN › ADMINISTRADORES: convidar, listar, editar o e-mail e remover ─────────
// Quem é admin é quem tem um documento em admins/<UID>. O admin NÃO cria conta nem digita UID:
// ele só CONVIDA um e-mail (convites/<e-mail>). A pessoa convidada se cadastra sozinha (ou entra,
// se já tem conta), confirma o e-mail e o convite vira admins/<UID> (veja admin/acesso.js).
import { auth, sendPasswordResetEmail } from "../firebase-admin.js";
import { Timestamp, collection, db, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from "../firebase-config.js";
import { el } from "../utils.js";
import { $, botaoMini, ctx, friendly, say } from "./ui.js";

const ui = {
    tbody: $("admins-body"), conviteBody: $("convites-body"), form: $("admin-form"), email: $("admin-email"),
    salvar: $("admin-save-btn"), editForm: $("admin-edit-form"), editTitulo: $("admin-edit-title"),
    editEmail: $("admin-edit-email"), editSalvar: $("admin-edit-save-btn"), editCancelar: $("admin-edit-cancel-btn")
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALIDADE_DIAS = 7;
let admins = [], convites = [];
let editandoId = null;

const expirou = (c) => c.expiraEm.toMillis() <= Date.now();
const dataCurta = (ts) => new Date(ts.toMillis()).toLocaleDateString("pt-BR");

export async function carregarAdmins() {
    try {
        const [a, c] = await Promise.all([getDocs(collection(db, "admins")), getDocs(collection(db, "convites"))]);
        admins = a.docs.map((d) => ({ id: d.id, ...d.data() })).sort((x, y) => (x.email ?? "").localeCompare(y.email ?? ""));
        convites = c.docs.map((d) => ({ id: d.id, ...d.data() })).sort((x, y) => x.expiraEm.toMillis() - y.expiraEm.toMillis());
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

    ui.conviteBody.replaceChildren(...(convites.length === 0
        ? [el("tr", {}, el("td", { colspan: "3" }, "Nenhum convite pendente."))]
        : convites.map((c) => el("tr", { class: expirou(c) ? "inativo" : false },
            el("td", {}, c.email),
            el("td", {}, expirou(c) ? `Venceu em ${dataCurta(c.expiraEm)}` : `Vale até ${dataCurta(c.expiraEm)}`),
            el("td", { class: "col-acoes" }, el("div", { class: "acoes" },
                expirou(c) ? false : botaoMini("Copiar instruções", "copiar", c.id),
                botaoMini("Cancelar convite", "cancelar", c.id, "perigo")))
        ))));
}

/* ---------- convidar ---------- */
function instrucoes(email) {
    const painel = new URL("./admin.html", location.href).href;
    return `Você foi convidado(a) para administrar o site BURGUR.\n\n` +
        `1. Abra ${painel}\n` +
        `2. Se ainda não tem conta, toque em "Primeiro acesso" e cadastre-se com ESTE e-mail (${email}) e uma senha de 12+ caracteres.\n` +
        `3. Abra o e-mail de confirmação que o Firebase vai enviar e clique no link.\n` +
        `4. Volte ao painel e entre com o e-mail e a senha.\n\n` +
        `O convite vale por ${VALIDADE_DIAS} dias.`;
}

ui.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = ui.email.value.trim().toLowerCase();
    if (!EMAIL.test(email)) return say("Informe um e-mail válido.", "err");
    if (admins.some((a) => (a.email ?? "").toLowerCase() === email)) return say("Esse e-mail já é administrador.", "err");

    ui.salvar.disabled = true;
    try {
        const ref = doc(db, "convites", email);
        const existente = await getDoc(ref);
        if (existente.exists()) {
            if (!expirou(existente.data())) return say("Já existe um convite pendente para esse e-mail.", "err");
            await deleteDoc(ref);       // convite vencido: apaga e cria outro
        }
        await setDoc(ref, {
            email, criadoPor: ctx.state.uid, criadoEm: serverTimestamp(),
            expiraEm: Timestamp.fromMillis(Date.now() + VALIDADE_DIAS * 24 * 3600 * 1000)
        });
        ui.form.reset();
        say(`Convite criado para ${email} (vale por ${VALIDADE_DIAS} dias). Use "Copiar instruções" e envie para a pessoa.`, "ok");
        await carregarAdmins();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.salvar.disabled = false;
    }
});

ui.conviteBody.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const convite = convites.find((c) => c.id === btn.dataset.id);
    if (!convite) return;
    try {
        if (btn.dataset.acao === "copiar") {
            await navigator.clipboard.writeText(instrucoes(convite.email));
            say("Instruções copiadas. Cole numa conversa ou e-mail para a pessoa convidada.", "ok");
        } else if (btn.dataset.acao === "cancelar") {
            await deleteDoc(doc(db, "convites", convite.id));
            say(`Convite de ${convite.email} cancelado.`, "ok");
            await carregarAdmins();
        }
    } catch (err) {
        console.error(err);
        say(err.code ? friendly(err) : "Não consegui copiar automaticamente. Selecione e copie o texto manualmente.", "err");
    }
});

/* ---------- editar o e-mail (rótulo) de um admin, enviar link de senha, remover ---------- */
function limparEdicao() {
    ui.editForm.reset();
    editandoId = null;
    ui.editForm.hidden = true;
}
ui.editCancelar.addEventListener("click", limparEdicao);

ui.tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const alvo = admins.find((a) => a.id === btn.dataset.id);
    if (!alvo) return;
    try {
        if (btn.dataset.acao === "editar") {
            editandoId = alvo.id;
            ui.editTitulo.textContent = `Editando: ${alvo.email}`;
            ui.editEmail.value = alvo.email ?? "";
            ui.editForm.hidden = false;
            ui.editForm.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (btn.dataset.acao === "senha") {
            if (!alvo.email) return say("Esse admin não tem e-mail cadastrado.", "err");
            await sendPasswordResetEmail(auth, alvo.email);
            say(`Enviamos para ${alvo.email} um link para definir uma nova senha.`, "ok");
        } else if (btn.dataset.acao === "remover") {
            if (!confirm(`Remover o acesso de administrador de ${alvo.email}? A conta continua existindo, mas sem poderes.`)) return;
            await deleteDoc(doc(db, "admins", alvo.id));
            if (editandoId === alvo.id) limparEdicao();
            say(`${alvo.email} não é mais administrador.`, "ok");
            await carregarAdmins();
        }
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});

ui.editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = ui.editEmail.value.trim().toLowerCase();
    if (!EMAIL.test(email)) return say("Informe um e-mail válido.", "err");
    ui.editSalvar.disabled = true;
    try {
        await setDoc(doc(db, "admins", editandoId), { email, atualizadoEm: serverTimestamp() }, { merge: true });
        say(`Administrador atualizado: ${email}.`, "ok");
        limparEdicao();
        await carregarAdmins();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.editSalvar.disabled = false;
    }
});