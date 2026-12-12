// ─── ADMIN › CONTA: trocar o próprio e-mail e a própria senha ────────────────────

import {
    EmailAuthProvider, auth, reauthenticateWithCredential, updatePassword, verifyBeforeUpdateEmail
} from "../firebase-admin.js";
import { $, friendly as friendlyGeral, say } from "./ui.js";

const ui = {
    emailAtual: $("conta-email-atual"),
    emailForm: $("conta-email-form"), emailSenha: $("conta-email-senha"), emailNovo: $("conta-email-novo"), emailBtn: $("conta-email-btn"),
    senhaForm: $("conta-senha-form"), senhaAtual: $("conta-senha-atual"), senhaNova: $("conta-senha-nova"),
    senhaConfirma: $("conta-senha-confirma"), senhaBtn: $("conta-senha-btn")
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const SENHA_MINIMA = 12;

export function renderizarConta() {
    ui.emailAtual.textContent = auth.currentUser?.email ?? "";
}


const friendly = (err) =>
    err.code === "auth/invalid-credential" || err.code === "auth/wrong-password"
        ? "Senha atual incorreta."
        : friendlyGeral(err);


async function confirmarIdentidade(senhaAtual) {
    const user = auth.currentUser;
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, senhaAtual));
    return user;
}

ui.emailForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const novo = ui.emailNovo.value.trim().toLowerCase();
    if (!ui.emailSenha.value) return say("Digite sua senha atual para confirmar.", "err");
    if (!EMAIL.test(novo)) return say("Informe um e-mail válido.", "err");
    if (novo === auth.currentUser.email.toLowerCase()) return say("Esse já é o seu e-mail atual.", "err");

    ui.emailBtn.disabled = true;
    try {
        const user = await confirmarIdentidade(ui.emailSenha.value);
        await verifyBeforeUpdateEmail(user, novo);   // o e-mail só muda depois que a pessoa clicar no link enviado
        ui.emailForm.reset();
        say(`Enviamos um link de confirmação para ${novo}. O e-mail só muda depois que você clicar nele.`, "ok");
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.emailBtn.disabled = false;
    }
});

ui.senhaForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const atual = ui.senhaAtual.value, nova = ui.senhaNova.value, confirma = ui.senhaConfirma.value;
    if (!atual) return say("Digite sua senha atual para confirmar.", "err");
    if (nova.length < SENHA_MINIMA) return say(`A nova senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`, "err");
    if (nova !== confirma) return say("A confirmação da senha não confere.", "err");
    if (nova === atual) return say("A nova senha precisa ser diferente da atual.", "err");

    ui.senhaBtn.disabled = true;
    try {
        const user = await confirmarIdentidade(atual);
        await updatePassword(user, nova);
        ui.senhaForm.reset();
        say("Senha alterada com sucesso.", "ok");
    } catch (err) {
        console.error(err);
        say(friendly(err), "err");
    } finally {
        ui.senhaBtn.disabled = false;
    }
});