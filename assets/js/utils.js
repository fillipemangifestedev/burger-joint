// ─── UTILITÁRIOS compartilhados (menu.js e admin.js) ──────────────────────────────

export const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/**
 * Cria um elemento de forma segura. Os filhos entram como TEXTO (nunca como HTML),
 * então dado vindo do banco não consegue injetar código na página (XSS).
 * Atributos com valor false/null/undefined são ignorados; true vira atributo vazio.
 */
export function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) {
        if (value === false || value == null) continue;
        node.setAttribute(name, value === true ? "" : value);
    }
    node.append(...children);
    return node;
}

/** Ordena por "ordem" (menor primeiro) e, em empate, por nome. */
export const byOrdem = (a, b) =>
    (a.ordem ?? 999) - (b.ordem ?? 999) || a.nome.localeCompare(b.nome, "pt-BR");

/** "X-Burger Duplo!" → "x-burger-duplo" (usado como ID do documento). */
export const slugify = (texto) =>
    texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);

/**
 * "42,90", "R$ 42,90", "1.234,50" ou "42.90" → centavos inteiros (4290).
 * Devolve null se não for um número válido maior que zero e até R$ 10.000,00.
 */
export function parsePreco(texto) {
    if (String(texto).length > 24) return null;   // nenhum preço real tem isso: evita processar texto colado gigante
    let t = String(texto).replace(/R\$|\s/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
    const centavos = Math.round(Number(t) * 100);
    return centavos > 0 && centavos <= 1_000_000 ? centavos : null;
}

/** 4290 → "42,90" (para preencher o campo de preço ao editar). */
export const centavosParaTexto = (centavos) => (centavos / 100).toFixed(2).replace(".", ",");

/**
 * Valor do campo "imagem" → endereço usável em <img src>.
 *  - foto enviada pelo painel: data URL (webp/jpeg) gravada no próprio produto
 *  - foto da pasta do site: caminho "assets/img/..." (resolvido a partir da raiz)
 * Qualquer outra coisa vira um quadrado transparente (nunca carrega URL externa).
 */
export const IMAGEM_PATH = /^assets\/img\/[A-Za-z0-9_./-]+$/;
export const IMAGEM_DATA = /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
const TRANSPARENTE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export function imagemSrc(valor) {
    if (typeof valor !== "string") return TRANSPARENTE;
    if (IMAGEM_DATA.test(valor) && valor.length <= 200_000) return valor;
    if (IMAGEM_PATH.test(valor) && !valor.includes("..")) return new URL(`../../${valor}`, import.meta.url).href;
    return TRANSPARENTE;
}