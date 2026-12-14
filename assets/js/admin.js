// ─── PAINEL ADMIN (html/admin.html) – entrada: login, abas e carga dos dados ──────

import { auth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "./firebase-admin.js";
import { collection, db, doc, getDoc, getDocs } from "./firebase-config.js";
import { byOrdem } from "./utils.js";
import { carregarAdmins } from "./admin/admins.js";
import { carregarInicio } from "./admin/home.js";
import { renderizarCategorias } from "./admin/categorias.js";
import { renderizarConta } from "./admin/conta.js";
import { carregarLoja } from "./admin/loja.js";
import { renderizarProdutos } from "./admin/produtos.js";
import { $, ctx, friendly, say } from "./admin/ui.js";

const ui = {
    loginBox: $("login-box"), loginError: $("login-error"), panel: $("panel"),
    userEmail: $("user-email"), notAdmin: $("not-admin"), uid: $("uid"), area: $("admin-area")
};

/* ---------- dados compartilhados (categorias e produtos) ---------- */
ctx.recarregar = async function recarregar() {
    const [cats, prods] = await Promise.all([
        getDocs(collection(db, "categorias")),
        getDocs(collection(db, "produtos"))
    ]);
    ctx.state.categorias = cats.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byOrdem);
    ctx.state.produtos = prods.docs.map((d) => ({ id: d.id, categorias: [], ...d.data() })).sort(byOrdem);
    renderizarProdutos();
    renderizarCategorias();
};

/* ---------- abas ---------- */
const ABAS = {
    produtos: () => { },
    categorias: () => { },
    inicio: () => carregarInicio(),
    loja: () => carregarLoja(),
    conta: () => renderizarConta(),
    admins: () => carregarAdmins()
};

function abrirAba(nome) {
    document.querySelectorAll("[role=tab]").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.aba === nome)));
    document.querySelectorAll("[role=tabpanel]").forEach((p) => { p.hidden = p.id !== `aba-${nome}`; });
    ABAS[nome]();
}

$("tabs").addEventListener("click", (e) => {
    const aba = e.target.closest("[role=tab]");
    if (aba) abrirAba(aba.dataset.aba);
});

/* ---------- login ---------- */
$("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    ui.loginError.hidden = true;
    try {
        await signInWithEmailAndPassword(auth, $("email-input").value.trim(), $("senha-input").value);
    } catch (err) {
        console.error(err);
        ui.loginError.textContent = friendly(err);
        ui.loginError.hidden = false;
    }
});

$("logout-btn").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async (user) => {
    ui.loginBox.hidden = !!user;
    ui.panel.hidden = !user;
    $("senha-input").value = "";
    ctx.state.uid = user?.uid ?? null;
    ctx.state.email = user?.email ?? null;
    if (!user) return;

    ui.userEmail.textContent = user.email;
    ui.uid.textContent = user.uid;
    try {
        const isAdmin = (await getDoc(doc(db, "admins", user.uid))).exists();
        ui.notAdmin.hidden = isAdmin;
        ui.area.hidden = !isAdmin;
        if (isAdmin) {
            abrirAba("produtos");
            await ctx.recarregar();
        }
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});