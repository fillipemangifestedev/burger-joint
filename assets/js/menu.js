// ─── MENU PÚBLICO (html/menu.html) – lê categorias e produtos do Firestore ────────
import { db, collection, doc, getDoc, getDocs, query, where } from "./firebase-config.js";
import { PAGAMENTOS_PADRAO, criarCarrinho } from "./carrinho.js";
import { iniciarCarrinhoUI } from "./carrinho-ui.js";
import { brl, byOrdem, el, imagemSrc } from "./utils.js";

const barEl = document.getElementById("menu-bar");
const itemsEl = document.getElementById("menu-items");

const state = { categorias: [], produtos: [], ativa: "todos" };
const carrinho = criarCarrinho();

/* ---------- renderização ---------- */
function showStatus(message) {
    itemsEl.replaceChildren(el("p", { class: "menu-status" }, message));
}

function renderBar() {
    const tabs = [{ id: "todos", nome: "Todos" }, ...state.categorias];

    barEl.replaceChildren(...tabs.map(({ id, nome }) =>
        el("h4", {
            role: "button",
            tabindex: "0",
            "data-categoria": id,
            "aria-pressed": String(id === state.ativa),
            class: id === state.ativa && "active"
        }, nome)
    ));
}

function renderCard(p) {
    return el("div", { class: "menu-grid" },
        el("img", { src: imagemSrc(p.imagem), alt: p.nome, width: "640", height: "640", loading: "lazy", decoding: "async" }),
        el("div", { class: "menu-text" },
            el("div", { class: "menu-price" },
                el("h3", {}, p.nome),
                el("span", {}, brl.format(p.precoCentavos / 100))
            ),
            el("div", { class: "menu-desc" }, el("h5", { title: p.descricao }, p.descricao)),
            el("div", { class: "menu-button" },
                el("button", { type: "button", "data-produto": p.id }, "Adicionar ao Carrinho")
            )
        )
    );
}

function renderItems() {
    const lista = state.ativa === "todos"
        ? state.produtos
        : state.produtos.filter((p) => p.categorias.includes(state.ativa));

    if (lista.length === 0) {
        showStatus("Em breve por aqui.");
        return;
    }
    itemsEl.replaceChildren(...lista.map(renderCard));
}

function selectCategory(id) {
    state.ativa = id;
    renderBar();
    renderItems();
    barEl.querySelector(`[data-categoria="${id}"]`)?.focus({ preventScroll: true });
}

/* ---------- eventos (delegação: 1 listener para a barra toda) ---------- */
barEl.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-categoria]");
    if (tab) selectCategory(tab.dataset.categoria);
});

barEl.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const tab = e.target.closest("[data-categoria]");
    if (!tab) return;
    e.preventDefault();
    selectCategory(tab.dataset.categoria);
});

/* ---------- botão "Adicionar ao Carrinho" ---------- */
itemsEl.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-produto]");
    if (!botao) return;
    const adicionou = carrinho.adicionar(botao.dataset.produto);
    botao.textContent = adicionou ? "Adicionado!" : "Limite atingido";
    botao.classList.add("added");
    clearTimeout(botao._timer);
    botao._timer = setTimeout(() => {
        botao.textContent = "Adicionar ao Carrinho";
        botao.classList.remove("added");
    }, 1200);
});

/* ---------- configurações da loja (WhatsApp, formas de pagamento) ---------- */

async function carregarLoja() {
    let cfg = {};
    try {
        const snap = await getDoc(doc(db, "configuracoes", "loja"));
        if (snap.exists()) cfg = snap.data();
    } catch (error) {
        console.error("Não foi possível ler as configurações da loja:", error);
    }
    const pagamentos = Array.isArray(cfg.pagamentos)
        ? cfg.pagamentos.filter((p) => typeof p === "string" && p.trim()).slice(0, 8)
        : [];
    return {
        whatsapp: /^[0-9]{10,15}$/.test(cfg.whatsapp ?? "") ? cfg.whatsapp : "",
        pagamentos: pagamentos.length ? pagamentos : PAGAMENTOS_PADRAO,
        linkPagamento: typeof cfg.linkPagamento === "string" ? cfg.linkPagamento : ""
    };
}

/* ---------- links vindos de fora (ex.: "pedir online" da página inicial) ----------*/

function abrirPorLink(painel) {
    const params = new URLSearchParams(location.search);
    if (!params.has("add") && !params.has("carrinho")) return;
    const id = params.get("add");
    if (id && state.produtos.some((p) => p.id === id)) {
        carrinho.adicionar(id);
        painel.abrir();
    } else if (params.get("carrinho") === "1") {
        painel.abrir();
    }
    history.replaceState(null, "", location.pathname);
}

/* ---------- carga dos dados ---------- */
async function loadMenu() {
    showStatus("Carregando o menu...");
    try {

        const [catSnap, prodSnap, loja] = await Promise.all([
            getDocs(collection(db, "categorias")),
            getDocs(query(collection(db, "produtos"), where("ativo", "==", true))),
            carregarLoja()
        ]);

        state.categorias = catSnap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((c) => c.ativo !== false)
            .sort(byOrdem);
        state.produtos = prodSnap.docs
            .map((d) => ({ id: d.id, categorias: [], ...d.data() }))
            .sort(byOrdem);

        renderBar();
        renderItems();

        carrinho.sincronizar(new Set(state.produtos.map((p) => p.id)));
        const painel = iniciarCarrinhoUI({ carrinho, produtos: state.produtos, loja });
        abrirPorLink(painel);
    } catch (error) {
        console.error("Erro ao carregar o menu do Firestore:", error);
        showStatus("Não foi possível carregar o menu agora. Tente novamente em instantes.");
    }
}

loadMenu();