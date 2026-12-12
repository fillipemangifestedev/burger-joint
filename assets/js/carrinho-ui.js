// ─── CARRINHO: tela (painel lateral, lista de itens, formulário e links) ─────────
// A lógica fica em carrinho.js. Aqui só desenhamos e ligamos os botões.

import { MAX_QTD, linkPagamento, linkWhatsApp, montarMensagem, resumir, validarCliente } from "./carrinho.js";
import { brl, el, imagemSrc } from "./utils.js";

const $ = (id) => document.getElementById(id);
const reais = (centavos) => brl.format(centavos / 100);
const CAMPOS = ["nome", "telefone", "endereco", "pagamento"];

/**
 * @param carrinho  
 * @param produtos  
 * @param loja      
 */
export function iniciarCarrinhoUI({ carrinho, produtos, loja }) {
    const ui = {
        abrir: $("cart-open"), contador: $("cart-count"), miniTotal: $("cart-mini-total"),
        painel: $("cart"), overlay: $("cart-overlay"), fechar: $("cart-close"),
        itens: $("cart-items"), vazio: $("cart-empty"), totalLinha: $("cart-total-row"), total: $("cart-total"),
        limpar: $("cart-clear"), form: $("cart-form"), aviso: $("cart-aviso"),
        whatsapp: $("cart-whatsapp"), pagar: $("cart-pagar"),
        campo: { nome: $("cliente-nome"), telefone: $("cliente-telefone"), endereco: $("cliente-endereco"), pagamento: $("cliente-pagamento") },
        erro: { nome: $("erro-nome"), telefone: $("erro-telefone"), endereco: $("erro-endereco"), pagamento: $("erro-pagamento") }
    };
    let mostrarErros = false;
    let ultimoFoco = null;

    /* ---------- formas de pagamento ---------- */
    ui.campo.pagamento.replaceChildren(
        el("option", { value: "" }, "Selecione..."),
        ...loja.pagamentos.map((p) => el("option", { value: p }, p))
    );

    const lerCliente = () => Object.fromEntries(CAMPOS.map((c) => [c, ui.campo[c].value]));

    /* ---------- desenho ---------- */
    function renderItens(resumo) {
        ui.itens.replaceChildren(...resumo.itens.map(({ produto: p, qtd, subtotalCentavos }) =>
            el("li", { class: "cart-item" },
                el("img", { src: imagemSrc(p.imagem), alt: "", width: "72", height: "72" }),
                el("div", { class: "cart-item-info" },
                    el("span", { class: "cart-item-name" }, p.nome),
                    el("span", {}, `${reais(p.precoCentavos)} cada`),
                    el("div", { class: "cart-item-line" },
                        el("div", { class: "cart-qty", role: "group", "aria-label": `Quantidade de ${p.nome}` },
                            el("button", { type: "button", "data-acao": "menos", "data-id": p.id, "aria-label": `Diminuir ${p.nome}` }, "−"),
                            el("span", { "aria-live": "polite" }, String(qtd)),
                            el("button", { type: "button", "data-acao": "mais", "data-id": p.id, "aria-label": `Aumentar ${p.nome}`, disabled: qtd >= MAX_QTD }, "+")),
                        el("span", { class: "cart-item-subtotal" }, reais(subtotalCentavos))),
                    el("button", { type: "button", class: "cart-remove", "data-acao": "remover", "data-id": p.id, "aria-label": `Remover ${p.nome} do carrinho` }, "Remover"))
            )
        ));
    }

    function mostrarErro(campo, mensagem) {
        ui.erro[campo].textContent = mensagem ?? "";
        ui.campo[campo].classList.toggle("invalid", Boolean(mensagem));
        ui.campo[campo].setAttribute("aria-invalid", mensagem ? "true" : "false");
    }

    function atualizar() {
        const resumo = resumir(carrinho.linhas(), produtos);
        const vazio = resumo.itens.length === 0;

        ui.abrir.hidden = vazio && !ui.painel.classList.contains("open");
        ui.contador.textContent = String(resumo.quantidade);
        ui.miniTotal.textContent = reais(resumo.totalCentavos);
        ui.total.textContent = reais(resumo.totalCentavos);
        ui.vazio.hidden = !vazio;
        ui.totalLinha.hidden = ui.limpar.hidden = ui.form.hidden = vazio;
        renderItens(resumo);

        // ----- links de envio -----
        const { ok, erros, dados } = validarCliente(lerCliente(), loja.pagamentos);
        CAMPOS.forEach((c) => mostrarErro(c, mostrarErros ? erros[c] : ""));

        const semWhats = !loja.whatsapp;
        const bloqueado = vazio || semWhats;
        ui.whatsapp.setAttribute("aria-disabled", String(bloqueado));
        ui.whatsapp.href = !bloqueado && ok ? linkWhatsApp(loja.whatsapp, montarMensagem(resumo, dados)) : "#";

        const pagamentoUrl = vazio ? null : linkPagamento(loja.linkPagamento, resumo.totalCentavos);
        ui.pagar.hidden = !pagamentoUrl;
        if (pagamentoUrl) ui.pagar.href = pagamentoUrl;

        ui.aviso.textContent = vazio ? ""
            : semWhats ? "A loja ainda não configurou o WhatsApp para receber pedidos."
                : pagamentoUrl ? "Pague online e depois envie o pedido pelo WhatsApp (ou envie e pague na entrega)."
                    : "";
    }

    /* ---------- abrir e fechar ---------- */
    function abrir() {
        ultimoFoco = document.activeElement;
        ui.painel.classList.add("open");
        ui.overlay.classList.add("open");
        document.body.classList.add("no-scroll");
        ui.fechar.focus();
        atualizar();
    }

    function fechar() {
        ui.painel.classList.remove("open");
        ui.overlay.classList.remove("open");
        document.body.classList.remove("no-scroll");
        atualizar();
        (ui.abrir.hidden ? ultimoFoco : ui.abrir)?.focus?.();
    }

    ui.abrir.addEventListener("click", abrir);
    ui.fechar.addEventListener("click", fechar);
    ui.overlay.addEventListener("click", fechar);

    document.addEventListener("keydown", (e) => {
        if (!ui.painel.classList.contains("open")) return;
        if (e.key === "Escape") return fechar();
        if (e.key !== "Tab") return;

        const foco = [...ui.painel.querySelectorAll("a[href], button:not(:disabled), input, select, textarea")].filter((n) => !n.hidden && n.offsetParent !== null);
        if (foco.length === 0) return;
        const primeiro = foco[0], ultimo = foco[foco.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    });

    /* ---------- itens ---------- */
    ui.itens.addEventListener("click", (e) => {
        const botao = e.target.closest("[data-acao]");
        if (!botao) return;
        const { acao, id } = botao.dataset;
        if (acao === "mais") carrinho.alterar(id, +1);
        if (acao === "menos") carrinho.alterar(id, -1);
        if (acao === "remover") carrinho.remover(id);
    });

    ui.limpar.addEventListener("click", () => {
        if (confirm("Esvaziar o carrinho?")) carrinho.limpar();
    });

    /* ---------- formulário e envio ---------- */
    ui.form.addEventListener("input", atualizar);
    ui.form.addEventListener("change", atualizar);
    ui.form.addEventListener("submit", (e) => e.preventDefault());

    ui.whatsapp.addEventListener("click", (e) => {
        const resumo = resumir(carrinho.linhas(), produtos);
        if (resumo.itens.length === 0 || !loja.whatsapp) return e.preventDefault();
        const { ok, erros } = validarCliente(lerCliente(), loja.pagamentos);
        if (ok) return;
        e.preventDefault();
        mostrarErros = true;
        atualizar();
        ui.campo[CAMPOS.find((c) => erros[c])].focus();
    });

    carrinho.aoMudar(atualizar);
    atualizar();
    return { abrir, fechar };
}