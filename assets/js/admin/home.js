// ─── ADMIN › PÁGINA INICIAL: slides, frases do carrossel e cards de destaque ──────
// Os dados ficam em: slides/{id}, destaques/{id} e configuracoes/home (frases do carrossel).
// Enquanto nada for cadastrado aqui, o index.html continua mostrando o conteúdo fixo dele.
import { collection, db, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from "../firebase-config.js";
import { FORMATOS, processarImagem } from "../image.js";
import { carrosselInicial, destaquesIniciais, slidesIniciais, textosIniciais } from "../seed-data.js";
import { el, imagemSrc } from "../utils.js";
import { $, botaoMini, ctx, friendly, say } from "./ui.js";

const MAX_SLIDES = 12;
const MAX_FRASES = 6;
const ordenar = (a, b) => (a.ordem ?? 999) - (b.ordem ?? 999);
const novoId = (prefixo) => `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const ui = {
    importBox: $("home-import-box"), importBtn: $("home-import-btn"),
    slidesLista: $("slides-lista"), slidesContador: $("slides-contador"), slideFile: $("slide-file"), slideTrocar: $("slide-trocar-file"),
    carrosselForm: $("carrossel-form"), frasesLista: $("carrossel-frases"), fraseNova: $("carrossel-novo"), fraseAdd: $("carrossel-add"), carrosselSalvar: $("carrossel-save-btn"),
    dForm: $("destaque-form"), dTitulo: $("destaque-form-title"), dNome: $("destaque-titulo"), dDesc: $("destaque-descricao"),
    dFile: $("destaque-file"), dPreview: $("destaque-preview"), dInfo: $("destaque-info"), dProduto: $("destaque-produto"),
    dOrdem: $("destaque-ordem"), dAtivo: $("destaque-ativo"), dSalvar: $("destaque-save-btn"), dCancelar: $("destaque-cancel-btn"),
    dBody: $("destaques-body"),
    tForm: $("textos-form"), tAbertura: $("texto-abertura"), tCtaTitulo: $("texto-cta-titulo"), tCtaTexto: $("texto-cta-texto"),
    tPedido: $("texto-pedido"), tSalvar: $("textos-save-btn"), tRestaurar: $("textos-reset-btn"),
    lForm: $("local-form"), lPreview: $("local-preview"), lFile: $("local-file"), lInfo: $("local-info"), lAlt: $("local-alt"),
    lSalvar: $("local-save-btn"), lRemover: $("local-remove-btn")
};

let slides = [], destaques = [], frases = [];
let carregada = false;
let trocandoSlideId = null;
const form = { editandoId: null, imagem: null };
const local = { imagem: null, existe: false };
const DICA_DESTAQUE = "JPG, PNG ou WebP. A foto é cortada em retrato (7:8) e reduzida automaticamente.";

/* ---------- carga ---------- */
async function lerListas() {
    const [s, d] = await Promise.all([getDocs(collection(db, "slides")), getDocs(collection(db, "destaques"))]);
    slides = s.docs.map((x) => ({ id: x.id, ...x.data() })).sort(ordenar);
    destaques = d.docs.map((x) => ({ id: x.id, ...x.data() })).sort(ordenar);
}

async function lerFrases() {
    const snap = await getDoc(doc(db, "configuracoes", "home"));
    frases = snap.exists() && Array.isArray(snap.data().carrossel) ? [...snap.data().carrossel] : [];
}

async function lerTextos() {
    const snap = await getDoc(doc(db, "configuracoes", "textos"));
    preencherTextos(snap.exists() ? snap.data() : textosIniciais);
}

async function lerLocal() {
    const snap = await getDoc(doc(db, "configuracoes", "local"));
    local.existe = snap.exists();
    local.imagem = snap.exists() ? snap.data().imagem : null;
    ui.lAlt.value = snap.exists() ? snap.data().alt ?? "" : "";
    mostrarLocal(local.imagem, local.existe
        ? "Foto atual do site. Escolha outro arquivo só se quiser trocar."
        : "Nenhuma foto cadastrada: o site usa a foto fixa do index.html. JPG, PNG ou WebP, cortada em panorâmica.");
}

/** Lê tudo do banco na primeira vez que a aba abre (depois só as listas, para não apagar o que está sendo digitado). */
export async function carregarInicio() {
    try {
        await lerListas();
        if (!carregada) { await lerFrases(); await lerTextos(); await lerLocal(); }
        carregada = true;
        renderizar();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
}

/* ---------- desenho ---------- */
function renderizar() {
    ui.importBox.hidden = slides.length + destaques.length + frases.length > 0;

    ui.slidesContador.textContent = `${slides.length} de ${MAX_SLIDES}`;
    ui.slidesLista.replaceChildren(...slides.map((s, i) =>
        el("li", { class: "thumb-card" },
            el("img", { src: imagemSrc(s.imagem), alt: `Slide ${i + 1}`, width: "100", height: "140" }),
            el("div", { class: "acoes" },
                el("button", { type: "button", class: "mini", "data-acao": "esquerda", "data-id": s.id, disabled: i === 0, "aria-label": `Mover slide ${i + 1} para a esquerda` }, "◀"),
                el("button", { type: "button", class: "mini", "data-acao": "direita", "data-id": s.id, disabled: i === slides.length - 1, "aria-label": `Mover slide ${i + 1} para a direita` }, "▶")),
            el("div", { class: "acoes" },
                botaoMini("Trocar", "trocar", s.id),
                botaoMini("Remover", "remover", s.id, "perigo")))
    ));

    ui.frasesLista.replaceChildren(...frases.map((f, i) =>
        el("li", { class: "chip" }, el("span", {}, f),
            el("button", { type: "button", class: "chip-x", "data-indice": String(i), "aria-label": `Remover a frase ${f}` }, "×"))
    ));

    // produtos para ligar ao link "pedir online"
    const escolhido = ui.dProduto.value;
    ui.dProduto.replaceChildren(
        el("option", { value: "" }, "Só abrir o cardápio"),
        ...ctx.state.produtos.map((p) => el("option", { value: p.id }, `Adicionar "${p.nome}" ao carrinho${p.ativo ? "" : " (inativo)"}`))
    );
    ui.dProduto.value = escolhido;

    const nomeProduto = (id) => ctx.state.produtos.find((p) => p.id === id)?.nome;
    ui.dBody.replaceChildren(...(destaques.length === 0
        ? [el("tr", {}, el("td", { colspan: "4" }, "Nenhum card cadastrado ainda."))]
        : destaques.map((d) =>
            el("tr", { class: d.ativo === false ? "inativo" : false },
                el("td", {}, el("div", { class: "nome-cel" },
                    el("img", { class: "thumb", src: imagemSrc(d.imagem), alt: "", width: "40", height: "40" }), d.titulo)),
                el("td", {}, d.produtoId ? `Carrinho: ${nomeProduto(d.produtoId) ?? "(produto removido)"}` : "Abre o cardápio"),
                el("td", { class: "col-status" }, botaoMini(d.ativo === false ? "Inativo" : "Ativo", "alternar", d.id)),
                el("td", { class: "col-acoes" }, el("div", { class: "acoes" },
                    botaoMini("Editar", "editar", d.id), botaoMini("Excluir", "excluir", d.id, "perigo")))
            ))));
}

/* ---------- importar o conteúdo que já estava no index.html ---------- */
ui.importBtn.addEventListener("click", async () => {
    ui.importBtn.disabled = true;
    try {
        for (const [i, imagem] of slidesIniciais.entries()) {
            await setDoc(doc(db, "slides", novoId("slide")), { imagem, ordem: i, criadoEm: serverTimestamp() });
        }
        for (const [i, d] of destaquesIniciais.entries()) {
            await setDoc(doc(db, "destaques", novoId("destaque")), { ...d, ordem: i, ativo: true, criadoEm: serverTimestamp() });
        }
        await setDoc(doc(db, "configuracoes", "home"), { carrossel: carrosselInicial, atualizadoEm: serverTimestamp() });
        await lerListas(); await lerFrases(); renderizar();
        say(`Conteúdo importado: ${slidesIniciais.length} slides, ${destaquesIniciais.length} cards e a frase do carrossel. ` +
            "Outros 2 slides do site têm nome de arquivo com caractere especial e não puderam ser importados: renomeie e envie pelo painel.", "ok");
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.importBtn.disabled = false;
    }
});

/* ---------- slides ---------- */
ui.slideFile.addEventListener("change", async () => {
    const arquivos = [...ui.slideFile.files];
    ui.slideFile.value = "";
    if (arquivos.length === 0) return;
    ui.slideFile.disabled = true;
    let enviados = 0;
    try {
        for (const arquivo of arquivos) {
            if (slides.length >= MAX_SLIDES) { say(`Limite de ${MAX_SLIDES} slides atingido. Remova algum para adicionar outro.`, "err"); break; }
            const r = await processarImagem(arquivo, FORMATOS.slide);
            const ordem = Math.max(-1, ...slides.map((s) => s.ordem ?? 0)) + 1;
            await setDoc(doc(db, "slides", novoId("slide")), { imagem: r.dataUrl, ordem, criadoEm: serverTimestamp() });
            await lerListas(); enviados++;
        }
        if (enviados) say(`${enviados} slide(s) adicionado(s).`, "ok");
        renderizar();
    } catch (err) {
        console.error(err);
        say(err.code ? friendly(err) : err.message, "err");
        renderizar();
    } finally {
        ui.slideFile.disabled = false;
    }
});

ui.slideTrocar.addEventListener("change", async () => {
    const arquivo = ui.slideTrocar.files[0];
    ui.slideTrocar.value = "";
    if (!arquivo || !trocandoSlideId) return;
    try {
        const r = await processarImagem(arquivo, FORMATOS.slide);
        await setDoc(doc(db, "slides", trocandoSlideId), { imagem: r.dataUrl, atualizadoEm: serverTimestamp() }, { merge: true });
        await lerListas(); renderizar();
        say("Foto do slide trocada.", "ok");
    } catch (err) {
        console.error(err);
        say(err.code ? friendly(err) : err.message, "err");
    } finally {
        trocandoSlideId = null;
    }
});

ui.slidesLista.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const i = slides.findIndex((s) => s.id === btn.dataset.id);
    if (i < 0) return;
    try {
        if (btn.dataset.acao === "trocar") {
            trocandoSlideId = slides[i].id;
            ui.slideTrocar.click();
        } else if (btn.dataset.acao === "remover") {
            if (!confirm("Remover este slide?")) return;
            await deleteDoc(doc(db, "slides", slides[i].id));
            await lerListas(); renderizar();
            say("Slide removido.", "ok");
        } else {
            const j = btn.dataset.acao === "esquerda" ? i - 1 : i + 1;
            if (j < 0 || j >= slides.length) return;
            // troca a posição dos dois vizinhos (reescreve as ordens como 0, 1, 2... para nunca empatar)
            const nova = slides.map((s) => s.id);
            [nova[i], nova[j]] = [nova[j], nova[i]];
            for (const [ordem, id] of nova.entries()) {
                if (slides.find((s) => s.id === id).ordem !== ordem) {
                    await setDoc(doc(db, "slides", id), { ordem, atualizadoEm: serverTimestamp() }, { merge: true });
                }
            }
            await lerListas(); renderizar();
        }
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});

/* ---------- frases do carrossel ---------- */
function adicionarFrase() {
    const frase = ui.fraseNova.value.replace(/\s+/g, " ").trim();
    if (!frase) return;
    if (frase.length > 80) return say("Cada frase pode ter até 80 caracteres.", "err");
    if (frases.length >= MAX_FRASES) return say(`No máximo ${MAX_FRASES} frases.`, "err");
    if (frases.some((f) => f.toLowerCase() === frase.toLowerCase())) return say("Essa frase já está na lista.", "err");
    frases.push(frase);
    ui.fraseNova.value = "";
    renderizar();
    ui.fraseNova.focus();
}

ui.fraseAdd.addEventListener("click", adicionarFrase);
ui.fraseNova.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); adicionarFrase(); } });
ui.frasesLista.addEventListener("click", (e) => {
    const x = e.target.closest("[data-indice]");
    if (!x) return;
    frases.splice(Number(x.dataset.indice), 1);
    renderizar();
});

ui.carrosselForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (frases.length === 0) return say("Deixe pelo menos uma frase no carrossel.", "err");
    ui.carrosselSalvar.disabled = true;
    try {
        await setDoc(doc(db, "configuracoes", "home"), { carrossel: frases, atualizadoEm: serverTimestamp() });
        say("Frases do carrossel salvas.", "ok");
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.carrosselSalvar.disabled = false;
    }
});

/* ---------- cards de destaque ---------- */
function mostrarPreview(valor, info = DICA_DESTAQUE) {
    ui.dPreview.hidden = !valor;
    if (valor) ui.dPreview.src = imagemSrc(valor);
    ui.dInfo.textContent = info;
}

function limparDestaque() {
    ui.dForm.reset();
    form.editandoId = null;
    form.imagem = null;
    ui.dTitulo.textContent = "Novo card";
    ui.dCancelar.hidden = true;
    mostrarPreview(null);
}

ui.dCancelar.addEventListener("click", limparDestaque);

ui.dFile.addEventListener("change", async () => {
    const arquivo = ui.dFile.files[0];
    if (!arquivo) return;
    ui.dSalvar.disabled = true;
    try {
        const r = await processarImagem(arquivo, FORMATOS.destaque);
        form.imagem = r.dataUrl;
        mostrarPreview(r.dataUrl, `Prévia: ${r.largura}×${r.altura} px, ${r.kb} KB, ${r.formato}.`);
    } catch (err) {
        ui.dFile.value = "";
        say(err.message, "err");
    } finally {
        ui.dSalvar.disabled = false;
    }
});

ui.dBody.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const d = destaques.find((x) => x.id === btn.dataset.id);
    if (!d) return;
    try {
        if (btn.dataset.acao === "editar") {
            form.editandoId = d.id; form.imagem = d.imagem;
            ui.dTitulo.textContent = `Editando: ${d.titulo}`;
            ui.dNome.value = d.titulo; ui.dDesc.value = d.descricao; ui.dOrdem.value = d.ordem;
            ui.dAtivo.checked = d.ativo !== false; ui.dProduto.value = d.produtoId ?? "";
            ui.dFile.value = "";
            mostrarPreview(d.imagem, "Foto atual. Escolha outro arquivo só se quiser trocar.");
            ui.dCancelar.hidden = false;
            ui.dForm.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (btn.dataset.acao === "alternar") {
            await setDoc(doc(db, "destaques", d.id), { ativo: d.ativo === false, atualizadoEm: serverTimestamp() }, { merge: true });
            await lerListas(); renderizar();
        } else if (btn.dataset.acao === "excluir") {
            if (!confirm(`Excluir o card "${d.titulo}"?`)) return;
            await deleteDoc(doc(db, "destaques", d.id));
            if (form.editandoId === d.id) limparDestaque();
            await lerListas(); renderizar();
            say(`Card "${d.titulo}" excluído.`, "ok");
        }
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});

ui.dForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const titulo = ui.dNome.value.trim(), descricao = ui.dDesc.value.trim();
    const ordem = Number.parseInt(ui.dOrdem.value, 10);
    if (!titulo || titulo.length > 40) return say("Informe o título do card (até 40 caracteres).", "err");
    if (!descricao || descricao.length > 120) return say("Informe a descrição do card (até 120 caracteres).", "err");
    if (!form.imagem) return say("Escolha a foto do card.", "err");
    if (!Number.isInteger(ordem) || ordem < 0) return say("A ordem deve ser um número inteiro (0 ou mais).", "err");

    const dados = { titulo, descricao, imagem: form.imagem, ordem, ativo: ui.dAtivo.checked, ...(ui.dProduto.value ? { produtoId: ui.dProduto.value } : {}) };
    ui.dSalvar.disabled = true;
    try {
        if (form.editandoId) {
            // sem merge: se o produto ligado foi desmarcado, o campo produtoId some do documento
            const atual = destaques.find((x) => x.id === form.editandoId);
            await setDoc(doc(db, "destaques", form.editandoId), { ...dados, criadoEm: atual.criadoEm ?? serverTimestamp(), atualizadoEm: serverTimestamp() });
            say(`Card "${titulo}" atualizado.`, "ok");
        } else {
            await setDoc(doc(db, "destaques", novoId("destaque")), { ...dados, criadoEm: serverTimestamp() });
            say(`Card "${titulo}" criado.`, "ok");
        }
        limparDestaque();
        await lerListas(); renderizar();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.dSalvar.disabled = false;
    }
});

/* ---------- textos das seções ---------- */
function preencherTextos(x) {
    ui.tAbertura.value = x.abertura;
    ui.tCtaTitulo.value = x.ctaTitulo.join("\n");
    ui.tCtaTexto.value = x.ctaTexto;
    ui.tPedido.value = x.pedidoTitulo;
}

ui.tRestaurar.addEventListener("click", () => {
    preencherTextos(textosIniciais);
    say("Campos preenchidos com os textos originais. Clique em Salvar textos para aplicar.", "info");
});

ui.tForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const abertura = ui.tAbertura.value.replace(/\s+/g, " ").trim();
    const ctaTitulo = ui.tCtaTitulo.value.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
    const ctaTexto = ui.tCtaTexto.value.replace(/\s+/g, " ").trim();
    const pedidoTitulo = ui.tPedido.value.replace(/\s+/g, " ").trim();

    if (!abertura || abertura.length > 120) return say("O título principal precisa ter de 1 a 120 caracteres.", "err");
    if (ctaTitulo.length === 0 || ctaTitulo.length > 4) return say("O título da chamada precisa ter de 1 a 4 linhas.", "err");
    if (ctaTitulo.some((l) => l.length > 20)) return say("Cada linha do título da chamada pode ter até 20 caracteres.", "err");
    if (!ctaTexto || ctaTexto.length > 500) return say("O parágrafo da chamada precisa ter de 1 a 500 caracteres.", "err");
    if (!pedidoTitulo || pedidoTitulo.length > 80) return say("O título de \"peça online\" precisa ter de 1 a 80 caracteres.", "err");

    ui.tSalvar.disabled = true;
    try {
        await setDoc(doc(db, "configuracoes", "textos"), { abertura, ctaTitulo, ctaTexto, pedidoTitulo, atualizadoEm: serverTimestamp() });
        say("Textos salvos. A página inicial já usa os novos textos.", "ok");
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.tSalvar.disabled = false;
    }
});

/* ---------- foto do local ---------- */
function mostrarLocal(valor, info) {
    ui.lPreview.hidden = !valor;
    if (valor) ui.lPreview.src = imagemSrc(valor);
    ui.lInfo.textContent = info;
    ui.lRemover.hidden = !local.existe;
}

ui.lFile.addEventListener("change", async () => {
    const arquivo = ui.lFile.files[0];
    if (!arquivo) return;
    ui.lSalvar.disabled = true;
    try {
        const r = await processarImagem(arquivo, FORMATOS.local);
        local.imagem = r.dataUrl;
        mostrarLocal(r.dataUrl, `Prévia: ${r.largura}×${r.altura} px, ${r.kb} KB, ${r.formato}. Clique em Salvar foto para aplicar.`);
    } catch (err) {
        ui.lFile.value = "";
        say(err.message, "err");
    } finally {
        ui.lSalvar.disabled = false;
    }
});

ui.lForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const alt = ui.lAlt.value.trim();
    if (!local.imagem) return say("Escolha a foto do local.", "err");
    if (alt.length > 120) return say("A descrição da foto pode ter até 120 caracteres.", "err");
    ui.lSalvar.disabled = true;
    try {
        await setDoc(doc(db, "configuracoes", "local"), { imagem: local.imagem, ...(alt ? { alt } : {}), atualizadoEm: serverTimestamp() });
        local.existe = true;
        ui.lFile.value = "";
        mostrarLocal(local.imagem, "Foto salva. A página inicial já usa essa foto.");
        say("Foto do local salva.", "ok");
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.lSalvar.disabled = false;
    }
});

ui.lRemover.addEventListener("click", async () => {
    if (!confirm("Voltar para a foto original do index.html?")) return;
    try {
        await deleteDoc(doc(db, "configuracoes", "local"));
        local.existe = false; local.imagem = null; ui.lAlt.value = ""; ui.lFile.value = "";
        mostrarLocal(null, "Nenhuma foto cadastrada: o site usa a foto fixa do index.html.");
        say("O site voltou a usar a foto original.", "ok");
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});