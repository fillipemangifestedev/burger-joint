// ─── PÁGINA INICIAL (index.html): troca o conteúdo fixo pelo que está no banco ─────

import { collection, db, doc, getDoc, getDocs } from "./firebase-config.js";
import { el, imagemSrc } from "./utils.js";

const porOrdem = (a, b) => (a.ordem ?? 999) - (b.ordem ?? 999);

function repetirAte(lista, minimo) {
    const saida = [];
    while (saida.length < minimo) saida.push(...lista);
    return saida;
}

const doisGrupos = (classe, itens) => [false, true].map((oculto) =>
    el("div", { class: classe, "aria-hidden": oculto ? "true" : false }, ...itens())
);

function montarSlides(slides) {
    const trilha = document.querySelector(".slide-img-track");
    if (!trilha || slides.length === 0) return;
    const itens = repetirAte(slides, 6);
    trilha.replaceChildren(...doisGrupos("slide-group", () => itens.map((s) =>
        el("div", { class: "slide" }, el("img", { src: imagemSrc(s.imagem), alt: "", width: "500", height: "700", decoding: "async" }))
    )));
}

function montarDestaques(destaques) {
    const secao = document.querySelector(".example");
    if (!secao || destaques.length === 0) return;

    const ativos = destaques.filter((d) => d.ativo !== false);
    secao.hidden = ativos.length === 0;
    secao.replaceChildren(...ativos.map((d) => el("div", { class: "example-product" },
        el("img", { src: imagemSrc(d.imagem), alt: d.titulo, width: "640", height: "731", loading: "lazy", decoding: "async" }),
        el("div", { class: "example-text-badge" },
            el("h3", {}, d.titulo),
            el("h4", {}, d.descricao),

            el("a", { href: `./html/menu.html${d.produtoId ? `?add=${encodeURIComponent(d.produtoId)}` : ""}` }, "pedir online"))
    )));
}

function montarCarrossel(frases) {
    const trilha = document.querySelector(".carousel-text-track");
    if (!trilha || !Array.isArray(frases) || frases.length === 0) return;
    const itens = repetirAte(frases.filter((f) => typeof f === "string"), 3);
    trilha.replaceChildren(...doisGrupos("carousel-text-group", () => itens.map((f) => el("h2", {}, f))));
}

async function iniciar() {
    const [slides, destaques, home] = await Promise.allSettled([
        getDocs(collection(db, "slides")),
        getDocs(collection(db, "destaques")),
        getDoc(doc(db, "configuracoes", "home"))
    ]);

    if (slides.status === "fulfilled") montarSlides(slides.value.docs.map((d) => d.data()).sort(porOrdem));
    if (destaques.status === "fulfilled") montarDestaques(destaques.value.docs.map((d) => d.data()).sort(porOrdem));
    if (home.status === "fulfilled" && home.value.exists()) montarCarrossel(home.value.data().carrossel);
    for (const r of [slides, destaques, home]) if (r.status === "rejected") console.error("Home: falha ao ler o banco:", r.reason);
}


iniciar().finally(() => document.body.classList.remove("home-loading"));