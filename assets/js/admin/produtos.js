// ─── ADMIN › PRODUTOS: cadastro, edição, foto, ativar/desativar e excluir ─────────
import { db, deleteDoc, doc, getDoc, serverTimestamp, setDoc } from "../firebase-config.js";
import { processarImagem } from "../image.js";
import { brl, centavosParaTexto, el, imagemSrc, parsePreco, slugify } from "../utils.js";
import { $, botaoMini, ctx, friendly, say } from "./ui.js";
import { categorias as seedCategorias, produtos as seedProdutos } from "../seed-data.js";

const ui = {
    seedBox: $("seed-box"), form: $("produto-form"), formTitle: $("form-title"),
    catBox: $("cat-checkboxes"), tbody: $("produtos-body"),
    saveBtn: $("save-btn"), cancelBtn: $("cancel-btn"),
    imgFile: $("imagem-file"), imgPreview: $("img-preview"), imgInfo: $("img-info")
};

const DICA_IMAGEM = "JPG, PNG ou WebP. A foto é cortada em quadrado e reduzida automaticamente.";

const form = { editandoId: null, imagem: null };

/* ---------- importar menu inicial (só se o banco estiver vazio) ---------- */
$("seed-btn").addEventListener("click", async () => {
    $("seed-btn").disabled = true;
    try {
        for (const c of seedCategorias) {
            const { id, ...dados } = c;
            await setDoc(doc(db, "categorias", id), { ...dados, ativo: true, criadoEm: serverTimestamp() });
        }
        for (const p of seedProdutos) {
            const { id, ...dados } = p;
            await setDoc(doc(db, "produtos", id), { ...dados, ativo: true, criadoEm: serverTimestamp() });
        }
        say(`Menu inicial importado: ${seedCategorias.length} categorias e ${seedProdutos.length} produtos.`, "ok");
        await ctx.recarregar();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        $("seed-btn").disabled = false;
    }
});

/* ---------- renderização ---------- */
export function renderizarProdutos() {
    const { categorias, produtos } = ctx.state;
    ui.seedBox.hidden = produtos.length > 0 || categorias.length > 0;

    const marcadas = new Set([...ui.catBox.querySelectorAll("input:checked")].map((c) => c.value));
    ui.catBox.replaceChildren(...categorias.map((c) =>
        el("label", { class: "check" },
            el("input", { type: "checkbox", name: "categorias", value: c.id, checked: marcadas.has(c.id) }),
            c.nome)
    ));

    if (produtos.length === 0) {
        ui.tbody.replaceChildren(el("tr", {}, el("td", { colspan: "5" }, "Nenhum produto cadastrado ainda.")));
        return;
    }
    const nomeCat = (id) => categorias.find((c) => c.id === id)?.nome ?? id;

    ui.tbody.replaceChildren(...produtos.map((p) =>
        el("tr", { class: p.ativo ? false : "inativo" },
            el("td", {}, el("div", { class: "nome-cel" },
                el("img", { class: "thumb", src: imagemSrc(p.imagem), alt: "", width: "40", height: "40" }),
                p.nome)),
            el("td", {}, brl.format(p.precoCentavos / 100)),
            el("td", {}, p.categorias.map(nomeCat).join(", ")),
            el("td", { class: "col-status" }, botaoMini(p.ativo ? "Ativo" : "Inativo", "alternar", p.id)),
            el("td", { class: "col-acoes" }, el("div", { class: "acoes" },
                botaoMini("Editar", "editar", p.id),
                botaoMini("Excluir", "excluir", p.id, "perigo")))
        )
    ));
}

/* ---------- ações da tabela (delegação) ---------- */
ui.tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const produto = ctx.state.produtos.find((p) => p.id === btn.dataset.id);
    if (!produto) return;

    try {
        if (btn.dataset.acao === "editar") {
            preencherForm(produto);
        } else if (btn.dataset.acao === "alternar") {
            await setDoc(doc(db, "produtos", produto.id),
                { ativo: !produto.ativo, atualizadoEm: serverTimestamp() }, { merge: true });
            say(`"${produto.nome}" agora está ${produto.ativo ? "inativo (some do menu)" : "ativo"}.`, "ok");
            await ctx.recarregar();
        } else if (btn.dataset.acao === "excluir") {
            if (!confirm(`Excluir "${produto.nome}" de vez? Não dá para desfazer.`)) return;
            await deleteDoc(doc(db, "produtos", produto.id));
            if (form.editandoId === produto.id) limparForm();
            say(`"${produto.nome}" excluído.`, "ok");
            await ctx.recarregar();
        }
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});

/* ---------- formulário ---------- */
function limparForm() {
    ui.form.reset();
    form.editandoId = null;
    ui.formTitle.textContent = "Novo produto";
    ui.cancelBtn.hidden = true;
    $("nome").disabled = false;
    form.imagem = null;
    mostrarPreview(null);
}

function preencherForm(p) {
    form.editandoId = p.id;
    ui.formTitle.textContent = `Editando: ${p.nome}`;
    $("nome").value = p.nome;
    $("nome").disabled = true;
    $("descricao").value = p.descricao;
    $("preco").value = centavosParaTexto(p.precoCentavos);
    form.imagem = p.imagem;
    ui.imgFile.value = "";
    mostrarPreview(p.imagem, "Foto atual. Escolha outro arquivo só se quiser trocar.");
    $("ordem").value = p.ordem;
    $("ativo").checked = !!p.ativo;
    $("destaque").checked = !!p.destaque;
    ui.form.querySelectorAll("[name=categorias]").forEach((c) => { c.checked = p.categorias.includes(c.value); });
    ui.cancelBtn.hidden = false;
    ui.form.scrollIntoView({ behavior: "smooth", block: "start" });
}

ui.cancelBtn.addEventListener("click", limparForm);

/* ---------- foto do produto ---------- */
function mostrarPreview(valor, info = DICA_IMAGEM) {
    ui.imgPreview.hidden = !valor;
    if (valor) ui.imgPreview.src = imagemSrc(valor);
    ui.imgInfo.textContent = info;
}

ui.imgFile.addEventListener("change", async () => {
    const file = ui.imgFile.files[0];
    if (!file) return;
    ui.saveBtn.disabled = true;
    try {
        const r = await processarImagem(file);
        form.imagem = r.dataUrl;
        mostrarPreview(r.dataUrl, `Prévia: ${r.largura}×${r.altura} px, ${r.kb} KB, ${r.formato}.`);
    } catch (err) {
        ui.imgFile.value = "";
        say(err.message, "err");
    } finally {
        ui.saveBtn.disabled = false;
    }
});

/** Lê e valida o formulário. Devolve { dados } ou { erro }. */
function lerForm() {
    const nome = $("nome").value.trim();
    const descricao = $("descricao").value.trim();
    const precoCentavos = parsePreco($("preco").value);
    const imagem = form.imagem;
    const ordem = Number.parseInt($("ordem").value, 10);
    const categorias = [...ui.form.querySelectorAll("[name=categorias]:checked")].map((c) => c.value);

    if (!nome || nome.length > 40) return { erro: "Informe o nome (até 40 caracteres)." };
    if (!descricao || descricao.length > 160) return { erro: "Informe a descrição (até 160 caracteres)." };
    if (precoCentavos === null) return { erro: "Preço inválido. Use o formato 42,90 (máximo R$ 10.000,00)." };
    if (categorias.length === 0) return { erro: "Marque pelo menos uma categoria." };
    if (!imagem) return { erro: "Escolha a foto do produto." };
    if (!Number.isInteger(ordem) || ordem < 0) return { erro: "A ordem deve ser um número inteiro (0 ou mais)." };

    return {
        dados: {
            nome, descricao, precoCentavos, categorias, imagem, ordem,
            ativo: $("ativo").checked, destaque: $("destaque").checked
        }
    };
}

ui.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { dados, erro } = lerForm();
    if (erro) return say(erro, "err");

    ui.saveBtn.disabled = true;
    try {
        if (form.editandoId) {
            await setDoc(doc(db, "produtos", form.editandoId),
                { ...dados, atualizadoEm: serverTimestamp() }, { merge: true });
            say(`"${dados.nome}" atualizado.`, "ok");
        } else {
            const id = slugify(dados.nome);
            if (!id) return say("O nome precisa ter letras ou números.", "err");
            const ref = doc(db, "produtos", id);
            if ((await getDoc(ref)).exists()) return say(`Já existe um produto com o nome "${dados.nome}".`, "err");
            await setDoc(ref, { ...dados, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() });
            say(`"${dados.nome}" cadastrado.`, "ok");
        }
        limparForm();
        await ctx.recarregar();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.saveBtn.disabled = false;
    }
});