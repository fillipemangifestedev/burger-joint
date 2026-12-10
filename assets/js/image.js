// ─── PRODUCT PHOTO: corta em quadrado, reduz e comprime no navegador ────────────

export const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"];
export const MAX_ARQUIVO_MB = 15;
export const MAX_CARACTERES = 150_000;

const TENTATIVAS = [
    { lado: 640, qualidade: 0.82 },
    { lado: 640, qualidade: 0.70 },
    { lado: 560, qualidade: 0.62 },
    { lado: 480, qualidade: 0.55 },
    { lado: 400, qualidade: 0.50 }
];

function recortarQuadrado(bitmap, lado) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = lado;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    const corte = Math.min(bitmap.width, bitmap.height);
    ctx.drawImage(
        bitmap,
        (bitmap.width - corte) / 2, (bitmap.height - corte) / 2, corte, corte,
        0, 0, lado, lado
    );
    return canvas;
}

function codificar(canvas, qualidade) {
    const webp = canvas.toDataURL("image/webp", qualidade);
    return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", qualidade);
}

export async function processarImagem(file) {
    if (!TIPOS_ACEITOS.includes(file.type)) throw new Error("Formato não aceito. Use JPG, PNG ou WebP.");
    if (file.size > MAX_ARQUIVO_MB * 1024 * 1024) throw new Error(`A foto tem mais de ${MAX_ARQUIVO_MB} MB. Escolha uma menor.`);

    let bitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error("Não consegui abrir essa foto. O arquivo pode estar corrompido.");
    }

    try {
        for (const { lado, qualidade } of TENTATIVAS) {
            const ladoFinal = Math.min(lado, Math.min(bitmap.width, bitmap.height));
            const dataUrl = codificar(recortarQuadrado(bitmap, ladoFinal), qualidade);
            if (dataUrl.length <= MAX_CARACTERES) {
                return {
                    dataUrl,
                    lado: ladoFinal,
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