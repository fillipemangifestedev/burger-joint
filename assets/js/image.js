// ─── FOTOS: corta na proporção certa, reduz e comprime no navegador ───────────────
// A foto vira um texto (data URL) guardado dentro do próprio documento no Firestore.
// Assim não precisa de Firebase Storage (que exige plano pago). Para caber com folga
// no limite de 1 MiB por documento, cada foto fica com no máximo 150 mil caracteres.

export const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"];
export const MAX_ARQUIVO_MB = 15;       // tamanho máximo da foto original
export const MAX_CARACTERES = 150_000;  // limite do texto da foto já comprimida (~110 KB)

// Tamanhos de saída por uso (largura × altura em pixels). A proporção é a do espaço na tela.
export const FORMATOS = {
    produto: { largura: 640, altura: 640 },    // card do cardápio (quadrado)
    slide: { largura: 500, altura: 700 },      // faixa de slides da página inicial (5:7)
    destaque: { largura: 640, altura: 731 },   // cards de destaque da página inicial (7:8)
    local: { largura: 1340, altura: 503 }      // foto panorâmica da seção "local" da página inicial
};

// Tentativas, da melhor para a mais leve, até caber no limite: [escala, qualidade].
const TENTATIVAS = [[1, 0.82], [1, 0.70], [0.875, 0.62], [0.75, 0.55], [0.625, 0.50]];

/** WebP quando o navegador sabe gerar; senão JPEG. */
function codificar(canvas, qualidade) {
    const webp = canvas.toDataURL("image/webp", qualidade);
    return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", qualidade);
}

/**
 * Recebe o File do <input type="file"> e devolve { dataUrl, largura, altura, lado, kb, formato }.
 * Corta o centro da foto na proporção pedida (padrão: quadrado 640×640).
 * Lança Error com mensagem em português se a foto não servir.
 */
export async function processarImagem(file, { largura = 640, altura = 640 } = {}) {
    if (!TIPOS_ACEITOS.includes(file.type)) throw new Error("Formato não aceito. Use JPG, PNG ou WebP.");
    if (file.size > MAX_ARQUIVO_MB * 1024 * 1024) throw new Error(`A foto tem mais de ${MAX_ARQUIVO_MB} MB. Escolha uma menor.`);

    let bitmap;
    try {
        bitmap = await createImageBitmap(file);   // respeita a rotação gravada pela câmera
    } catch {
        throw new Error("Não consegui abrir essa foto. O arquivo pode estar corrompido.");
    }

    try {
        const proporcao = largura / altura;
        // região central da foto com a proporção pedida
        let cw = bitmap.width, ch = bitmap.height;
        if (cw / ch > proporcao) cw = ch * proporcao; else ch = cw / proporcao;
        const sx = (bitmap.width - cw) / 2, sy = (bitmap.height - ch) / 2;

        for (const [escala, qualidade] of TENTATIVAS) {
            // nunca aumenta a foto (não adianta ampliar uma imagem pequena)
            const w = Math.max(1, Math.round(Math.min(largura * escala, cw)));
            const h = Math.max(1, Math.round(w / proporcao));
            const canvas = document.createElement("canvas");
            canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.imageSmoothingQuality = "high";
            ctx.drawImage(bitmap, sx, sy, cw, ch, 0, 0, w, h);

            const dataUrl = codificar(canvas, qualidade);
            if (dataUrl.length <= MAX_CARACTERES) {
                return {
                    dataUrl, largura: w, altura: h, lado: w,
                    kb: Math.round((dataUrl.length * 3) / 4 / 1024),
                    formato: dataUrl.startsWith("data:image/webp") ? "WebP" : "JPEG"
                };
            }
        }
    } finally {
        bitmap.close();
    }
    throw new Error("Essa foto ficou pesada demais mesmo comprimida. Tente outra, com menos detalhes.");
}