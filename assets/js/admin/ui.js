// ─── ADMIN: peças compartilhadas pelos módulos do painel ──────────────────────────
import { el } from "../utils.js";

export const $ = (id) => document.getElementById(id);

/** Estado do painel. Os módulos leem daqui; admin.js preenche. */
export const ctx = {
    state: { categorias: [], produtos: [], uid: null, email: null },
    cadastrando: false,           // true durante o "Primeiro acesso": o painel ignora o login automático do cadastro
    recarregar: async () => { }   // admin.js troca por quem busca categorias e produtos
};

/** Mensagem no rodapé do painel. tipo: "ok" | "err" | "info". */
export function say(msg, tipo = "info") {
    $("log").replaceChildren(el("p", { class: tipo }, msg));
}

const ERROS = {
    "permission-denied": "Sem permissão. Seu usuário precisa estar em admins/<UID> e as regras publicadas.",
    "auth/invalid-credential": "E-mail ou senha inválidos.",
    "auth/wrong-password": "Senha atual incorreta.",
    "auth/invalid-email": "E-mail inválido.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
    "auth/network-request-failed": "Sem conexão com a internet.",
    "auth/requires-recent-login": "Por segurança, saia do painel, entre de novo e repita a operação.",
    "auth/email-already-in-use": "Esse e-mail já tem uma conta.",
    "auth/weak-password": "Senha fraca demais. Use pelo menos 12 caracteres.",
    "auth/user-not-found": "Não existe conta com esse e-mail.",
    "auth/operation-not-allowed": "Essa operação não está ativada no Firebase (Authentication → Método de login).",
    "auth/admin-restricted-operation":
        "O cadastro de contas novas está desligado no Firebase. Peça a quem administra o site para ligar a criação de contas " +
        "(Authentication → Configurações → Ações do usuário) enquanto você faz o primeiro acesso."
};

export const friendly = (e) => ERROS[e.code] || `Erro inesperado: ${e.code || e.message}`;

/** Botões de ação de uma linha de tabela, agrupados para ficarem alinhados. */
export const botaoMini = (texto, acao, id, extra = "") =>
    el("button", { type: "button", class: `mini ${extra}`.trim(), "data-acao": acao, "data-id": id }, texto);