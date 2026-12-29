// ─── PAINEL ADMIN (html/admin.html) – entrada: login, abas e carga dos dados ──────
// Fluxo: login (Firebase Auth) → confere se existe admins/<uid> → mostra o painel.
// Quem NÃO é admin até consegue entrar, mas as regras do Firestore bloqueiam qualquer
// escrita; a checagem aqui serve só para mostrar uma mensagem clara.
//
// Cada aba tem seu módulo em assets/js/admin/:
//   produtos.js · categorias.js · home.js · loja.js · conta.js · admins.js (e ui.js, o que é comum)

import { auth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "./firebase-admin.js";
import { collection, db, doc, getDoc, getDocs } from "./firebase-config.js";
import { byOrdem } from "./utils.js";
import { aceitarConvite } from "./admin/acesso.js";
import { carregarAdmins } from "./admin/admins.js";
import { carregarInicio } from "./admin/home.js";
import { renderizarCategorias } from "./admin/categorias.js";
import { renderizarConta } from "./admin/conta.js";
import { carregarLoja } from "./admin/loja.js";
import { renderizarProdutos } from "./admin/produtos.js";
import { $, ctx, friendly, say } from "./admin/ui.js";

const ui = {
    loginBox: $("login-box"), loginError: $("login-error"), panel: $("panel"),
    userEmail: $("user-email"), notAdmin: $("not-admin"), notAdminMsg: $("not-admin-msg"), reenviar: $("reenviar-verificacao"),
    uid: $("uid"), area: $("admin-area")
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
    if (!Object.hasOwn(ABAS, nome)) return;   // só abre abas que existem (o nome vem de um atributo do HTML)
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
    if (ctx.cadastrando) return;       // o "Primeiro acesso" loga sozinho por um instante: não é um login de verdade
    ui.loginBox.hidden = !!user;
    ui.panel.hidden = !user;
    $("senha-input").value = "";
    ctx.state.uid = user?.uid ?? null;
    ctx.state.email = user?.email ?? null;
    if (!user) return;

    ui.userEmail.textContent = user.email;
    ui.uid.textContent = user.uid;
    try {
        let isAdmin = (await getDoc(doc(db, "admins", user.uid))).exists();
        // ainda não é admin: se existe um convite para o e-mail dela (e o e-mail está confirmado), aceita agora
        if (!isAdmin && await aceitarConvite(user)) {
            isAdmin = true;
            say("Convite aceito: você agora é administrador.", "ok");
        }
        if (!isAdmin) {
            ui.notAdminMsg.textContent = user.emailVerified
                ? "Seu e-mail está confirmado, mas não há convite válido para ele. Peça a um administrador para te convidar (aba Administradores) e depois entre de novo."
                : "Falta confirmar seu e-mail. Abra a mensagem que enviamos e clique no link; depois saia e entre de novo.";
            ui.reenviar.hidden = !!user.emailVerified;
        }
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