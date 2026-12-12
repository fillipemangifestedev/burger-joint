// ─── ADMIN › LOJA: WhatsApp dos pedidos, formas de pagamento e link de pagamento ──

import { db, doc, getDoc, serverTimestamp, setDoc } from "../firebase-config.js";
import { PAGAMENTOS_PADRAO, formatarTelefone, linkPagamento, normalizarWhatsapp } from "../carrinho.js";
import { el } from "../utils.js";
import { $, friendly, say } from "./ui.js";

const ui = {
    form: $("loja-form"), whatsapp: $("loja-whatsapp"), novo: $("loja-pagamento-novo"),
    adicionar: $("loja-pagamento-add"), lista: $("loja-pagamentos"), link: $("loja-link"), salvar: $("loja-save-btn")
};
const MAX_PAGAMENTOS = 8;
let pagamentos = [...PAGAMENTOS_PADRAO];
let carregada = false;

function renderPagamentos() {
    ui.lista.replaceChildren(...pagamentos.map((p, i) =>
        el("li", { class: "chip" },
            el("span", {}, p),
            el("button", { type: "button", class: "chip-x", "data-indice": String(i), "aria-label": `Remover ${p}` }, "×"))
    ));
}

/** Mostra "(27) 99999-8888" a partir de "5527999998888". */
const whatsappParaTexto = (digitos) => {
    const local = digitos?.startsWith("55") ? digitos.slice(2) : digitos ?? "";
    return local.length === 10 || local.length === 11 ? formatarTelefone(local) : local;
};


export async function carregarLoja({ forcar = false } = {}) {
    if (carregada && !forcar) return;
    try {
        const snap = await getDoc(doc(db, "configuracoes", "loja"));
        const cfg = snap.exists() ? snap.data() : {};
        ui.whatsapp.value = whatsappParaTexto(cfg.whatsapp);
        pagamentos = Array.isArray(cfg.pagamentos) && cfg.pagamentos.length ? [...cfg.pagamentos] : [...PAGAMENTOS_PADRAO];
        ui.link.value = cfg.linkPagamento ?? "";
        renderPagamentos();
        carregada = true;
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
}

function adicionarPagamento() {
    const nome = ui.novo.value.replace(/\s+/g, " ").trim();
    if (!nome) return;
    if (nome.length > 30) return say("O nome da forma de pagamento pode ter até 30 caracteres.", "err");
    if (pagamentos.length >= MAX_PAGAMENTOS) return say(`No máximo ${MAX_PAGAMENTOS} formas de pagamento.`, "err");
    if (pagamentos.some((p) => p.toLowerCase() === nome.toLowerCase())) return say("Essa forma de pagamento já está na lista.", "err");
    pagamentos.push(nome);
    ui.novo.value = "";
    renderPagamentos();
    ui.novo.focus();
}

ui.adicionar.addEventListener("click", adicionarPagamento);
ui.novo.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); adicionarPagamento(); }
});

ui.lista.addEventListener("click", (e) => {
    const x = e.target.closest("[data-indice]");
    if (!x) return;
    pagamentos.splice(Number(x.dataset.indice), 1);
    renderPagamentos();
});

ui.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const whatsapp = normalizarWhatsapp(ui.whatsapp.value);
    const link = ui.link.value.trim();

    if (!whatsapp) return say("WhatsApp inválido. Use DDD + número, por exemplo (27) 99999-8888.", "err");
    if (pagamentos.length === 0) return say("Deixe pelo menos uma forma de pagamento.", "err");
    if (link && (link.length > 500 || !linkPagamento(link, 100))) {
        return say("O link de pagamento precisa começar com https:// e ter no máximo 500 caracteres.", "err");
    }

    ui.salvar.disabled = true;
    try {

        await setDoc(doc(db, "configuracoes", "loja"), {
            whatsapp, pagamentos, ...(link ? { linkPagamento: link } : {}), atualizadoEm: serverTimestamp()
        });
        say("Configurações da loja salvas. O cardápio já usa os novos dados.", "ok");
        await carregarLoja({ forcar: true });
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.salvar.disabled = false;
    }
});