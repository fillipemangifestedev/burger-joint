// ─── Shared utilities (menu.js e admin.js) ──────────────────────────────

export const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) {
        if (value === false || value == null) continue;
        node.setAttribute(name, value === true ? "" : value);
    }
    node.append(...children);
    return node;
}

export const byOrdem = (a, b) =>
    (a.ordem ?? 999) - (b.ordem ?? 999) || a.nome.localeCompare(b.nome, "pt-BR");

export const slugify = (texto) =>
    texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 60);

export function parsePreco(texto) {
    let t = String(texto).replace(/R\$|\s/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
    const centavos = Math.round(Number(t) * 100);
    return centavos > 0 && centavos <= 1_000_000 ? centavos : null;
}

export const centavosParaTexto = (centavos) => (centavos / 100).toFixed(2).replace(".", ",");

export const IMAGEM_PATH = /^assets\/img\/[A-Za-z0-9_./-]+$/;
export const IMAGEM_DATA = /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
const TRANSPARENTE = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export function imagemSrc(valor) {
    if (typeof valor !== "string") return TRANSPARENTE;
    if (IMAGEM_DATA.test(valor) && valor.length <= 200_000) return valor;
    if (IMAGEM_PATH.test(valor) && !valor.includes("..")) return new URL(`../../${valor}`, import.meta.url).href;
    return TRANSPARENTE;
}