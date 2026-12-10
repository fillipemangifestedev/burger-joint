// ─── ADMIN PANEL (html/admin.html) – login + cadastro de produtos ────────────────

import { auth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "./firebase-admin.js";
import {
    db, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc
} from "./firebase-config.js";
import { categorias as seedCategorias, produtos as seedProdutos } from "./seed-data.js";
import { processarImagem } from "./image.js";
import { brl, byOrdem, centavosParaTexto, el, imagemSrc, parsePreco, slugify } from "./utils.js";

const $ = (id) => document.getElementById(id);

const ui = {
    loginBox: $("login-box"), loginError: $("login-error"), panel: $("panel"),
    userEmail: $("user-email"), notAdmin: $("not-admin"), uid: $("uid"), area: $("admin-area"),
    seedBox: $("seed-box"), form: $("produto-form"), formTitle: $("form-title"),
    catBox: $("cat-checkboxes"), tbody: $("produtos-body"), log: $("log"),
    saveBtn: $("save-btn"), cancelBtn: $("cancel-btn"),
    imgFile: $("imagem-file"), imgPreview: $("img-preview"), imgInfo: $("img-info")
};

const DICA_IMAGEM = "JPG, PNG ou WebP. A foto é cortada em quadrado e reduzida automaticamente.";

const state = { categorias: [], produtos: [], editandoId: null, imagem: null };

/* ---------- messages ---------- */
function say(msg, tipo = "info") {
    ui.log.replaceChildren(el("p", { class: tipo }, msg));
}

const ERROS = {
    "permission-denied": "Sem permissão. Seu usuário precisa estar em admins/<UID> e as regras publicadas.",
    "auth/invalid-credential": "E-mail ou senha inválidos.",
    "auth/invalid-email": "E-mail inválido.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
    "auth/network-request-failed": "Sem conexão com a internet."
};
const friendly = (e) => ERROS[e.code] || `Erro inesperado: ${e.code || e.message}`;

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
    if (!user) return;

    ui.userEmail.textContent = user.email;
    ui.uid.textContent = user.uid;
    try {
        const isAdmin = (await getDoc(doc(db, "admins", user.uid))).exists();
        ui.notAdmin.hidden = isAdmin;
        ui.area.hidden = !isAdmin;
        if (isAdmin) await carregar();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});

/* ---------- data ---------- */
async function carregar() {
    const [cats, prods] = await Promise.all([
        getDocs(collection(db, "categorias")),
        getDocs(collection(db, "produtos"))
    ]);
    state.categorias = cats.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byOrdem);
    state.produtos = prods.docs.map((d) => ({ id: d.id, categorias: [], ...d.data() })).sort(byOrdem);
    ui.seedBox.hidden = state.produtos.length > 0 || state.categorias.length > 0;
    renderCategorias();
    renderTabela();
}

/* ---------- import main menu (só se o banco estiver vazio) ---------- */
$("seed-btn").addEventListener("click", async () => {
    $("seed-btn").disabled = true;
    try {
        for (const c of seedCategorias) {
            const { id, ...dados } = c;
            await setDoc(doc(db, "categorias", id), { ...dados, ativo: true, criadoEm: serverTimestamp() });
        }
        for (const p of seedProdutos) {
            const { id, ...dados } = p;
            await setDoc(doc(db, "produtos", id), { ...dados, ativo: true, criadoEm: serverTimestamp() });
        }
        say(`Menu inicial importado: ${seedCategorias.length} categorias e ${seedProdutos.length} produtos.`, "ok");
        await carregar();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        $("seed-btn").disabled = false;
    }
});

/* ---------- rendering ---------- */
function renderCategorias() {
    ui.catBox.replaceChildren(...state.categorias.map((c) =>
        el("label", { class: "check" },
            el("input", { type: "checkbox", name: "categorias", value: c.id }),
            c.nome)
    ));
}

function renderTabela() {
    if (state.produtos.length === 0) {
        ui.tbody.replaceChildren(el("tr", {}, el("td", { colspan: "5" }, "Nenhum produto cadastrado ainda.")));
        return;
    }
    const nomeCat = (id) => state.categorias.find((c) => c.id === id)?.nome ?? id;

    ui.tbody.replaceChildren(...state.produtos.map((p) =>
        el("tr", { class: p.ativo ? false : "inativo" },
            el("td", {}, el("div", { class: "nome-cel" },
                el("img", { class: "thumb", src: imagemSrc(p.imagem), alt: "", width: "40", height: "40" }),
                p.nome)),
            el("td", {}, brl.format(p.precoCentavos / 100)),
            el("td", {}, p.categorias.map(nomeCat).join(", ")),
            el("td", {}, el("button", { type: "button", class: "mini", "data-acao": "alternar", "data-id": p.id },
                p.ativo ? "Ativo" : "Inativo")),
            el("td", { class: "acoes" },
                el("button", { type: "button", class: "mini", "data-acao": "editar", "data-id": p.id }, "Editar"),
                el("button", { type: "button", class: "mini perigo", "data-acao": "excluir", "data-id": p.id }, "Excluir"))
        )
    ));
}

/* ---------- table actions ---------- */
ui.tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const produto = state.produtos.find((p) => p.id === btn.dataset.id);
    if (!produto) return;

    try {
        if (btn.dataset.acao === "editar") {
            preencherForm(produto);
        } else if (btn.dataset.acao === "alternar") {
            await setDoc(doc(db, "produtos", produto.id),
                { ativo: !produto.ativo, atualizadoEm: serverTimestamp() }, { merge: true });
            say(`"${produto.nome}" agora está ${produto.ativo ? "inativo (some do menu)" : "ativo"}.`, "ok");
            await carregar();
        } else if (btn.dataset.acao === "excluir") {
            if (!confirm(`Excluir "${produto.nome}" de vez? Não dá para desfazer.`)) return;
            await deleteDoc(doc(db, "produtos", produto.id));
            if (state.editandoId === produto.id) limparForm();
            say(`"${produto.nome}" excluído.`, "ok");
            await carregar();
        }
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});

/* ---------- form ---------- */
function limparForm() {
    ui.form.reset();
    state.editandoId = null;
    ui.formTitle.textContent = "Novo produto";
    ui.cancelBtn.hidden = true;
    $("nome").disabled = false;
    state.imagem = null;
    mostrarPreview(null);
}

function preencherForm(p) {
    state.editandoId = p.id;
    ui.formTitle.textContent = `Editando: ${p.nome}`;
    $("nome").value = p.nome;
    $("nome").disabled = true;
    $("descricao").value = p.descricao;
    $("preco").value = centavosParaTexto(p.precoCentavos);
    state.imagem = p.imagem;
    ui.imgFile.value = "";
    mostrarPreview(p.imagem, "Foto atual. Escolha outro arquivo só se quiser trocar.");
    $("ordem").value = p.ordem;
    $("ativo").checked = !!p.ativo;
    $("destaque").checked = !!p.destaque;
    ui.form.querySelectorAll("[name=categorias]").forEach((c) => { c.checked = p.categorias.includes(c.value); });
    ui.cancelBtn.hidden = false;
    ui.form.scrollIntoView({ behavior: "smooth", block: "start" });
}

ui.cancelBtn.addEventListener("click", limparForm);

/* ---------- product photo ---------- */
function mostrarPreview(valor, info = DICA_IMAGEM) {
    ui.imgPreview.hidden = !valor;
    if (valor) ui.imgPreview.src = imagemSrc(valor);
    ui.imgInfo.textContent = info;
}

ui.imgFile.addEventListener("change", async () => {
    const file = ui.imgFile.files[0];
    if (!file) return;
    ui.saveBtn.disabled = true;
    try {
        const r = await processarImagem(file);
        state.imagem = r.dataUrl;
        mostrarPreview(r.dataUrl, `Prévia: ${r.lado}×${r.lado} px, ${r.kb} KB, ${r.formato}.`);
    } catch (err) {
        ui.imgFile.value = "";
        say(err.message, "err");
    } finally {
        ui.saveBtn.disabled = false;
    }
});

function lerForm() {
    const nome = $("nome").value.trim();
    const descricao = $("descricao").value.trim();
    const precoCentavos = parsePreco($("preco").value);
    const imagem = state.imagem;
    const ordem = Number.parseInt($("ordem").value, 10);
    const categorias = [...ui.form.querySelectorAll("[name=categorias]:checked")].map((c) => c.value);

    if (!nome || nome.length > 40) return { erro: "Informe o nome (até 40 caracteres)." };
    if (!descricao || descricao.length > 160) return { erro: "Informe a descrição (até 160 caracteres)." };
    if (precoCentavos === null) return { erro: "Preço inválido. Use o formato 42,90 (máximo R$ 10.000,00)." };
    if (categorias.length === 0) return { erro: "Marque pelo menos uma categoria." };
    if (!imagem) return { erro: "Escolha a foto do produto." };
    if (!Number.isInteger(ordem) || ordem < 0) return { erro: "A ordem deve ser um número inteiro (0 ou mais)." };

    return {
        dados: {
            nome, descricao, precoCentavos, categorias, imagem, ordem,
            ativo: $("ativo").checked, destaque: $("destaque").checked
        }
    };
}

ui.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { dados, erro } = lerForm();
    if (erro) return say(erro, "err");

    ui.saveBtn.disabled = true;
    try {
        if (state.editandoId) {
            await setDoc(doc(db, "produtos", state.editandoId),
                { ...dados, atualizadoEm: serverTimestamp() }, { merge: true });
            say(`"${dados.nome}" atualizado.`, "ok");
        } else {
            const id = slugify(dados.nome);
            if (!id) return say("O nome precisa ter letras ou números.", "err");
            const ref = doc(db, "produtos", id);
            if ((await getDoc(ref)).exists()) return say(`Já existe um produto com o nome "${dados.nome}".`, "err");
            await setDoc(ref, { ...dados, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() });
            say(`"${dados.nome}" cadastrado.`, "ok");
        }
        limparForm();
        await carregar();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.saveBtn.disabled = false;
    }
});