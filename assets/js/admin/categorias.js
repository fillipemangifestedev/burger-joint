// ─── ADMIN › CATEGORIAS: criar, renomear, reordenar, ativar/desativar e excluir ───
import { db, deleteDoc, doc, getDoc, serverTimestamp, setDoc } from "../firebase-config.js";
import { el, slugify } from "../utils.js";
import { $, botaoMini, ctx, friendly, say } from "./ui.js";

const ui = {
    form: $("categoria-form"), titulo: $("categoria-form-title"), nome: $("categoria-nome"), ordem: $("categoria-ordem"),
    salvar: $("categoria-save-btn"), cancelar: $("categoria-cancel-btn"), tbody: $("categorias-body")
};
let editandoId = null;

const usos = (id) => ctx.state.produtos.filter((p) => p.categorias.includes(id)).length;

export function renderizarCategorias() {
    const { categorias } = ctx.state;
    if (categorias.length === 0) {
        ui.tbody.replaceChildren(el("tr", {}, el("td", { colspan: "5" }, "Nenhuma categoria cadastrada ainda.")));
        return;
    }
    ui.tbody.replaceChildren(...categorias.map((c) =>
        el("tr", { class: c.ativo === false ? "inativo" : false },
            el("td", {}, c.nome),
            el("td", {}, String(c.ordem ?? "")),
            el("td", {}, String(usos(c.id))),
            el("td", { class: "col-status" }, botaoMini(c.ativo === false ? "Inativa" : "Ativa", "alternar", c.id)),
            el("td", { class: "col-acoes" }, el("div", { class: "acoes" },
                botaoMini("Editar", "editar", c.id),
                botaoMini("Excluir", "excluir", c.id, "perigo")))
        )
    ));
}

function limpar() {
    ui.form.reset();
    editandoId = null;
    ui.titulo.textContent = "Nova categoria";
    ui.cancelar.hidden = true;
}

ui.cancelar.addEventListener("click", limpar);

ui.tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-acao]");
    if (!btn) return;
    const cat = ctx.state.categorias.find((c) => c.id === btn.dataset.id);
    if (!cat) return;

    try {
        if (btn.dataset.acao === "editar") {
            editandoId = cat.id;
            ui.titulo.textContent = `Editando: ${cat.nome}`;
            ui.nome.value = cat.nome;
            ui.ordem.value = cat.ordem ?? 0;
            ui.cancelar.hidden = false;
            ui.form.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (btn.dataset.acao === "alternar") {
            const ativa = cat.ativo !== false;
            await setDoc(doc(db, "categorias", cat.id), { ativo: !ativa, atualizadoEm: serverTimestamp() }, { merge: true });
            say(`A categoria "${cat.nome}" agora está ${ativa ? "inativa (some do cardápio)" : "ativa"}.`, "ok");
            await ctx.recarregar();
        } else if (btn.dataset.acao === "excluir") {
            const n = usos(cat.id);
            if (n > 0) return say(`"${cat.nome}" ainda é usada por ${n} produto(s). Troque a categoria deles antes de excluir.`, "err");
            if (!confirm(`Excluir a categoria "${cat.nome}"? Não dá para desfazer.`)) return;
            await deleteDoc(doc(db, "categorias", cat.id));
            if (editandoId === cat.id) limpar();
            say(`Categoria "${cat.nome}" excluída.`, "ok");
            await ctx.recarregar();
        }
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    }
});

ui.form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = ui.nome.value.trim();
    const ordem = Number.parseInt(ui.ordem.value, 10);
    if (!nome || nome.length > 40) return say("Informe o nome da categoria (até 40 caracteres).", "err");
    if (!Number.isInteger(ordem) || ordem < 0) return say("A ordem deve ser um número inteiro (0 ou mais).", "err");

    ui.salvar.disabled = true;
    try {
        if (editandoId) {
            await setDoc(doc(db, "categorias", editandoId), { nome, ordem, atualizadoEm: serverTimestamp() }, { merge: true });
            say(`Categoria "${nome}" atualizada.`, "ok");
        } else {
            const id = slugify(nome);
            if (!id) return say("O nome precisa ter letras ou números.", "err");
            const ref = doc(db, "categorias", id);
            if ((await getDoc(ref)).exists()) return say(`Já existe uma categoria com o nome "${nome}".`, "err");
            await setDoc(ref, { nome, ordem, ativo: true, criadoEm: serverTimestamp() });
            say(`Categoria "${nome}" criada.`, "ok");
        }
        limpar();
        await ctx.recarregar();
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.salvar.disabled = false;
    }
});