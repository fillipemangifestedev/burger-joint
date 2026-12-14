// ─── FOTOS: corta na proporção certa, reduz e comprime no navegador ───────────────

export const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"];
export const MAX_ARQUIVO_MB = 15;
export const MAX_CARACTERES = 150_000;


export const FORMATOS = {
    produto: { largura: 640, altura: 640 },
    slide: { largura: 500, altura: 700 },
    destaque: { largura: 640, altura: 731 }
};

const TENTATIVAS = [[1, 0.82], [1, 0.70], [0.875, 0.62], [0.75, 0.55], [0.625, 0.50]];

function codificar(canvas, qualidade) {
    const webp = canvas.toDataURL("image/webp", qualidade);
    return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", qualidade);
}

export async function processarImagem(file, { largura = 640, altura = 640 } = {}) {
    if (!TIPOS_ACEITOS.includes(file.type)) throw new Error("Formato não aceito. Use JPG, PNG ou WebP.");
    if (file.size > MAX_ARQUIVO_MB * 1024 * 1024) throw new Error(`A foto tem mais de ${MAX_ARQUIVO_MB} MB. Escolha uma menor.`);

    let bitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error("Não consegui abrir essa foto. O arquivo pode estar corrompido.");
    }

    try {
        const proporcao = largura / altura;

        let cw = bitmap.width, ch = bitmap.height;
        if (cw / ch > proporcao) cw = ch * proporcao; else ch = cw / proporcao;
        const sx = (bitmap.width - cw) / 2, sy = (bitmap.height - ch) / 2;

        for (const [escala, qualidade] of TENTATIVAS) {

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