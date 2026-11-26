/**
 * Compressão de imagens no navegador antes do upload para o Supabase Storage.
 *
 * Motivo: fotos enviadas em PNG de 5–7 MB eram servidas a cada visita do site,
 * gerando ~8 GB/mês de tráfego — acima dos 5 GB do plano gratuito do Supabase.
 * Convertendo para WebP (qualidade 0,82) e limitando a largura, cada foto cai
 * para ~150–400 KB sem perda visível na tela.
 *
 * - Mantém transparência (WebP suporta canal alfa).
 * - Ignora SVG/GIF (vetor/animação) e arquivos que já são pequenos.
 * - Se a compressão não reduzir o tamanho, devolve o arquivo original.
 */

export type CompressOptions = {
  /** Maior lado da imagem, em pixels. */
  maxSize?: number;
  /** Qualidade WebP (0–1). */
  quality?: number;
  /** Abaixo deste tamanho (bytes) o arquivo é mantido como está. */
  skipBelowBytes?: number;
};

const PADRAO: Required<CompressOptions> = {
  maxSize: 1920,
  quality: 0.82,
  skipBelowBytes: 300 * 1024,
};

/** Perfil para plantas baixas: mais resolução para manter textos legíveis. */
export const PERFIL_PLANTA: CompressOptions = { maxSize: 2560, quality: 0.88 };

function podeComprimir(type: string): boolean {
  return /^image\/(png|jpe?g|webp|bmp)$/i.test(type);
}

async function carregar(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob);
    } catch {
      // cai para <img> abaixo (Safari antigo)
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Comprime um Blob de imagem para WebP. Devolve o blob comprimido, ou o
 * original quando não compensa (ou quando o navegador não consegue).
 */
export async function compressBlob(blob: Blob, options: CompressOptions = {}): Promise<Blob> {
  const opt = { ...PADRAO, ...options };
  if (!podeComprimir(blob.type) || blob.size <= opt.skipBelowBytes) return blob;

  try {
    const img = await carregar(blob);
    const w = "naturalWidth" in img ? img.naturalWidth : img.width;
    const h = "naturalHeight" in img ? img.naturalHeight : img.height;
    if (!w || !h) return blob;

    const escala = Math.min(1, opt.maxSize / Math.max(w, h));
    const largura = Math.round(w * escala);
    const altura = Math.round(h * escala);

    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d");
    if (!ctx) return blob;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, largura, altura);
    if ("close" in img && typeof img.close === "function") img.close();

    const saida = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", opt.quality),
    );
    // Navegador sem suporte a WebP devolve PNG: nesse caso não compensa.
    if (!saida || saida.type !== "image/webp" || saida.size >= blob.size) return blob;
    return saida;
  } catch (e) {
    console.warn("Compressão de imagem falhou; enviando o original.", e);
    return blob;
  }
}

/** Como {@link compressBlob}, mas para File (ajusta nome/extensão). */
export async function compressImageFile(file: File, options: CompressOptions = {}): Promise<File> {
  const blob = await compressBlob(file, options);
  if (blob === file) return file;
  const base = file.name.replace(/\.[^.]+$/, "") || "imagem";
  return new File([blob], `${base}.webp`, { type: "image/webp", lastModified: Date.now() });
}
