// ─── CARRINHO: regras de negócio, sem nada de tela (por isso é fácil de testar) ───

import { brl } from "./utils.js";

export const MAX_QTD = 20;
export const MAX_PRODUTOS = 30;
export const PAGAMENTOS_PADRAO = ["PIX", "Cartão de crédito", "Cartão de débito", "Dinheiro"];
const CHAVE = "burgur:carrinho:v1";

/* ---------- estado do carrinho ---------- */
function lerSalvo(storage) {
    try {
        const lista = JSON.parse(storage?.getItem(CHAVE) ?? "[]");
        if (!Array.isArray(lista)) return [];
        const vistos = new Set();
        return lista
            .filter((l) => l && typeof l.id === "string" && Number.isInteger(l.qtd) && l.qtd > 0 && !vistos.has(l.id) && vistos.add(l.id))
            .slice(0, MAX_PRODUTOS)
            .map((l) => ({ id: l.id, qtd: Math.min(l.qtd, MAX_QTD) }));
    } catch {
        return [];
    }
}

export function criarCarrinho(storage = globalThis.localStorage) {
    let linhas = lerSalvo(storage);
    const ouvintes = new Set();

    const mudou = () => {
        try { storage?.setItem(CHAVE, JSON.stringify(linhas)); } catch { }
        ouvintes.forEach((fn) => fn(linhas));
    };

    return {
        linhas: () => linhas.map((l) => ({ ...l })),
        quantidade: () => linhas.reduce((soma, l) => soma + l.qtd, 0),
        aoMudar(fn) { ouvintes.add(fn); return () => ouvintes.delete(fn); },


        adicionar(id) {
            const linha = linhas.find((l) => l.id === id);
            if (linha) {
                if (linha.qtd >= MAX_QTD) return false;
                linha.qtd += 1;
            } else {
                if (linhas.length >= MAX_PRODUTOS) return false;
                linhas.push({ id, qtd: 1 });
            }
            mudou();
            return true;
        },

        alterar(id, delta) {
            const linha = linhas.find((l) => l.id === id);
            if (!linha) return;
            linha.qtd = Math.min(linha.qtd + delta, MAX_QTD);
            if (linha.qtd <= 0) linhas = linhas.filter((l) => l.id !== id);
            mudou();
        },
        remover(id) {
            if (!linhas.some((l) => l.id === id)) return;
            linhas = linhas.filter((l) => l.id !== id);
            mudou();
        },
        limpar() { linhas = []; mudou(); },

        sincronizar(idsValidos) {
            const antes = linhas.length;
            linhas = linhas.filter((l) => idsValidos.has(l.id));
            if (linhas.length !== antes) mudou();
        }
    };
}

/* ---------- totais ---------- */
export function resumir(linhas, produtos) {
    const porId = new Map(produtos.map((p) => [p.id, p]));
    const itens = linhas
        .filter((l) => porId.has(l.id))
        .map((l) => {
            const produto = porId.get(l.id);
            return { produto, qtd: l.qtd, subtotalCentavos: produto.precoCentavos * l.qtd };
        });
    return {
        itens,
        quantidade: itens.reduce((s, i) => s + i.qtd, 0),
        totalCentavos: itens.reduce((s, i) => s + i.subtotalCentavos, 0)
    };
}

/* ---------- textos digitados pelo cliente ---------- */
export const limparTexto = (texto, max) =>
    String(texto ?? "")
        .replace(/[\u0000-\u001f\u007f]+/g, " ")
        .replace(/[*_~`]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max);

/** "(27) 99999-8888", "+55 27 99999-8888", "2799999888" → "27999998888" (só DDD + número) ou null. */
export function normalizarTelefone(texto) {
    let d = String(texto ?? "").replace(/\D/g, "");
    if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
    if (!/^[1-9][0-9]/.test(d)) return null;
    if (d.length === 11 && d[2] === "9") return d;   // celular
    if (d.length === 10 && /[2-5]/.test(d[2])) return d;   // fixo
    return null;
}

export function formatarTelefone(digitos) {
    return digitos.length === 11
        ? `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`
        : `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
}

/** WhatsApp da loja: "(27) 99999-8888" → "5527999998888" (com o 55 do Brasil) ou null. */
export function normalizarWhatsapp(texto) {
    let d = String(texto ?? "").replace(/\D/g, "");
    if (d.length === 10 || d.length === 11) d = `55${d}`;
    return /^55[1-9][0-9][2-9][0-9]{7,8}$/.test(d) ? d : null;
}

export function validarCliente(cliente, pagamentosPermitidos) {
    const erros = {};
    const nome = limparTexto(cliente.nome, 60);
    const telefone = normalizarTelefone(cliente.telefone);
    const endereco = limparTexto(cliente.endereco, 200);
    const pagamento = pagamentosPermitidos.includes(cliente.pagamento) ? cliente.pagamento : "";

    if (nome.length < 2) erros.nome = "Informe seu nome.";
    if (!telefone) erros.telefone = "Informe um telefone com DDD, por exemplo (27) 99999-8888.";
    if (endereco.length < 8) erros.endereco = "Informe o endereço completo: rua, número e bairro.";
    if (!pagamento) erros.pagamento = "Escolha a forma de pagamento.";

    return {
        ok: Object.keys(erros).length === 0,
        erros,
        dados: { nome, telefone: telefone ? formatarTelefone(telefone) : "", endereco, pagamento }
    };
}

/* ---------- mensagem e links ---------- */
const reais = (centavos) => brl.format(centavos / 100).replace(/\u00a0/g, " ");

export function montarMensagem(resumo, cliente, nomeLoja = "BURGUR") {
    const itens = resumo.itens.map((i) => `${i.qtd}x ${limparTexto(i.produto.nome, 60)} - ${reais(i.subtotalCentavos)}`);
    return [
        `*Novo pedido - ${nomeLoja}*`,
        "",
        "*Itens*",
        ...itens,
        "",
        `*Total: ${reais(resumo.totalCentavos)}*`,
        "",
        "*Cliente*",
        `Nome: ${cliente.nome}`,
        `Telefone: ${cliente.telefone}`,
        `Endereço: ${cliente.endereco}`,
        `Pagamento: ${cliente.pagamento}`
    ].join("\n");
}

export const linkWhatsApp = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

export function linkPagamento(modelo, totalCentavos) {
    const texto = String(modelo ?? "").trim();
    if (!/^https:\/\/[^\s]+$/.test(texto)) return null;
    const url = texto
        .replaceAll("{total_centavos}", String(totalCentavos))
        .replaceAll("{total}", (totalCentavos / 100).toFixed(2));
    try { return new URL(url).href; } catch { return null; }
}