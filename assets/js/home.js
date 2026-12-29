// ─── PÁGINA INICIAL (index.html): troca o conteúdo fixo pelo que está no banco ─────
// O index.html já traz slides, cards e frases "de fábrica". Quando o admin cadastra algo
// no painel (aba Página inicial), este arquivo substitui o conteúdo fixo pelo do banco.
// Se o banco estiver vazio ou der erro, o conteúdo fixo continua valendo.
import { collection, db, doc, getDoc, getDocs } from "./firebase-config.js";
import { el, imagemSrc } from "./utils.js";

const porOrdem = (a, b) => (a.ordem ?? 999) - (b.ordem ?? 999);

/** Repete a lista até ter pelo menos `minimo` itens (a faixa precisa ser mais larga que a tela). */
function repetirAte(lista, minimo) {
    const saida = [];
    while (saida.length < minimo) saida.push(...lista);
    return saida;
}

/** Monta os dois grupos iguais que a animação usa para o loop contínuo. */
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
    if (!secao || destaques.length === 0) return;   // banco sem cards: mantém os fixos
    const ativos = destaques.filter((d) => d.ativo !== false);
    secao.hidden = ativos.length === 0;
    secao.replaceChildren(...ativos.map((d) => el("div", { class: "example-product" },
        el("img", { src: imagemSrc(d.imagem), alt: d.titulo, width: "640", height: "731", loading: "lazy", decoding: "async" }),
        el("div", { class: "example-text-badge" },
            el("h3", {}, d.titulo),
            el("h4", {}, d.descricao),
            // com produto ligado, o link já coloca o produto no carrinho e abre o carrinho (menu.js trata ?add=)
            el("a", { href: `./html/menu.html${d.produtoId ? `?add=${encodeURIComponent(d.produtoId)}` : ""}` }, "pedir online"))
    )));
}

function montarCarrossel(frases) {
    const trilha = document.querySelector(".carousel-text-track");
    if (!trilha || !Array.isArray(frases) || frases.length === 0) return;
    const itens = repetirAte(frases.filter((f) => typeof f === "string"), 3);
    trilha.replaceChildren(...doisGrupos("carousel-text-group", () => itens.map((f) => el("h2", {}, f))));
}

/** Troca os textos fixos pelos do painel. Cada campo é conferido: se faltar ou vier estranho, o texto fixo continua. */
function aplicarTextos(x) {
    const texto = (valor) => (typeof valor === "string" && valor.trim() ? valor : null);
    const troca = (seletor, valor) => {
        const alvo = document.querySelector(seletor);
        if (alvo && texto(valor)) alvo.textContent = valor;
    };
    troca(".opening-text h1", x.abertura);
    troca(".cta-secondary h5", x.ctaTexto);
    troca(".online-text h2", x.pedidoTitulo);

    const titulo = document.querySelector(".cta-main h2");
    const linhas = Array.isArray(x.ctaTitulo) ? x.ctaTitulo.filter((l) => texto(l)) : [];
    if (titulo && linhas.length) {
        // primeira e última linha em tamanho menor, as do meio maiores (o desenho do título original)
        titulo.replaceChildren(...linhas.map((l, i) =>
            el("span", { class: i === 0 || i === linhas.length - 1 ? "line-sm" : "line-lg" }, l)));
    }
}

function aplicarLocal(x) {
    const img = document.querySelector(".local-img img");
    if (!img || typeof x.imagem !== "string") return;
    const src = imagemSrc(x.imagem);
    if (src.startsWith("data:image/gif")) return;   // foto inválida no banco: mantém a foto fixa do index.html
    img.src = src;
    if (typeof x.alt === "string" && x.alt) img.alt = x.alt;
}

async function iniciar() {
    const [slides, destaques, home, textos, local] = await Promise.allSettled([
        getDocs(collection(db, "slides")),
        getDocs(collection(db, "destaques")),
        getDoc(doc(db, "configuracoes", "home")),
        getDoc(doc(db, "configuracoes", "textos")),
        getDoc(doc(db, "configuracoes", "local"))
    ]);
    // cada bloco é independente: se um falhar, os outros continuam funcionando
    if (slides.status === "fulfilled") montarSlides(slides.value.docs.map((d) => d.data()).sort(porOrdem));
    if (destaques.status === "fulfilled") montarDestaques(destaques.value.docs.map((d) => d.data()).sort(porOrdem));
    if (home.status === "fulfilled" && home.value.exists()) montarCarrossel(home.value.data().carrossel);
    if (textos.status === "fulfilled" && textos.value.exists()) aplicarTextos(textos.value.data());
    if (local.status === "fulfilled" && local.value.exists()) aplicarLocal(local.value.data());
    for (const r of [slides, destaques, home, textos, local]) if (r.status === "rejected") console.error("Home: falha ao ler o banco:", r.reason);
}

// "home-loading" esconde o conteúdo fixo até o banco responder (evita o "pisca" de trocar a imagem).
// Se algo travar, o próprio CSS revela a página depois de 3 segundos.
iniciar().finally(() => document.body.classList.remove("home-loading"));