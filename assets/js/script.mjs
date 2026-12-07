console.log('Js carregando');

// variables - menu
import { db, collection, getDocs, query, where } from "./firebase-config.js";

const barEl = document.getElementById("menu-bar");
const itemsEl = document.getElementById("menu-items");

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const imageUrl = (path) => new URL(`../../${path}`, import.meta.url).href;

const state = { categorias: [], produtos: [], ativa: "todos" };

function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.append(...children);
    return node;
}

function showStatus(message) {
    itemsEl.replaceChildren(el("p", { class: "menu-status" }, message));
}

/* ---------- renderização ---------- */
function renderBar() {
    const tabs = [{ id: "todos", nome: "Todos" }, ...state.categorias];

    barEl.replaceChildren(...tabs.map(({ id, nome }) => {
        const tab = el("h4", {
            role: "button",
            tabindex: "0",
            "data-categoria": id,
            "aria-pressed": String(id === state.ativa),
            class: id === state.ativa ? "active" : ""
        }, nome);
        return tab;
    }));
}

function renderCard(p) {
    return el("div", { class: "menu-grid" },
        el("img", { src: imageUrl(p.imagem), alt: p.nome, loading: "lazy", decoding: "async" }),
        el("div", { class: "menu-text" },
            el("div", { class: "menu-price" },
                el("h3", {}, p.nome),
                el("span", {}, brl.format(p.precoCentavos / 100))
            ),
            el("div", {}, el("h5", {}, p.descricao)),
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
}

/* ---------- eventos ---------- */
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
    barEl.querySelector(`[data-categoria="${tab.dataset.categoria}"]`)?.focus();
});

/* ---------- carga dos dados ---------- */
const byOrdem = (a, b) => (a.ordem ?? 999) - (b.ordem ?? 999) || a.nome.localeCompare(b.nome, "pt-BR");

async function loadMenu() {
    showStatus("Carregando o menu...");
    try {

        const [catSnap, prodSnap] = await Promise.all([
            getDocs(collection(db, "categorias")),
            getDocs(query(collection(db, "produtos"), where("ativo", "==", true)))
        ]);

        state.categorias = catSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byOrdem);
        state.produtos = prodSnap.docs
            .map((d) => ({ id: d.id, categorias: [], ...d.data() }))
            .sort(byOrdem);

        renderBar();
        renderItems();
    } catch (error) {
        console.error("Erro ao carregar o menu do Firestore:", error);
        showStatus("Não foi possível carregar o menu agora. Tente novamente em instantes.");
    }
}

loadMenu();