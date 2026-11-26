import { supabase } from "@/integrations/supabase/client";
import { compressBlob, PERFIL_PLANTA } from "@/lib/compressImage";

/**
 * Recomprime as imagens JÁ enviadas ao bucket property-images.
 *
 * Cada arquivo grande é baixado, convertido para WebP no navegador e
 * regravado NO MESMO CAMINHO (upsert). Como o caminho não muda, as URLs
 * gravadas nos imóveis continuam válidas — nada no banco precisa ser
 * alterado. O navegador identifica o formato pelo Content-Type, não pela
 * extensão do nome, então "foto.png" com conteúdo WebP abre normalmente.
 *
 * Idempotente: arquivos que já estão pequenos são pulados.
 */

const BUCKET = "property-images";
const PASTAS = ["main", "gallery", "floorplan"] as const;
const MINIMO_BYTES = 300 * 1024;
/** Arquivos com nome único: o navegador/CDN pode guardar por 1 ano. */
export const CACHE_LONGO = "31536000";

export type CompressionResult = {
  success: boolean;
  analisadas: number;
  comprimidas: number;
  antesBytes: number;
  depoisBytes: number;
  falhas: number;
  error?: string;
};

export async function recompressStorageImages(
  onProgress?: (done: number, total: number) => void,
): Promise<CompressionResult> {
  const r: CompressionResult = {
    success: true,
    analisadas: 0,
    comprimidas: 0,
    antesBytes: 0,
    depoisBytes: 0,
    falhas: 0,
  };
  try {
    const alvos: Array<{ path: string; size: number; pasta: string }> = [];
    for (const pasta of PASTAS) {
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await supabase.storage
          .from(BUCKET)
          .list(pasta, { limit: 1000, offset });
        if (error) throw error;
        for (const f of data ?? []) {
          const size = Number((f.metadata as { size?: number } | null)?.size ?? 0);
          if (f.id && size > MINIMO_BYTES) alvos.push({ path: `${pasta}/${f.name}`, size, pasta });
        }
        if ((data ?? []).length < 1000) break;
      }
    }

    r.analisadas = alvos.length;
    for (let i = 0; i < alvos.length; i++) {
      onProgress?.(i, alvos.length);
      const alvo = alvos[i];
      try {
        const { data: original, error: dErr } = await supabase.storage
          .from(BUCKET)
          .download(alvo.path);
        if (dErr || !original) throw dErr ?? new Error("download vazio");

        const comprimido = await compressBlob(
          original,
          alvo.pasta === "floorplan" ? PERFIL_PLANTA : {},
        );
        if (comprimido === original || comprimido.size >= original.size) continue;

        const { error: uErr } = await supabase.storage.from(BUCKET).upload(alvo.path, comprimido, {
          upsert: true,
          contentType: comprimido.type,
          cacheControl: CACHE_LONGO,
        });
        if (uErr) throw uErr;

        r.comprimidas++;
        r.antesBytes += original.size;
        r.depoisBytes += comprimido.size;
      } catch (e) {
        console.error("Falha ao recomprimir", alvo.path, e);
        r.falhas++;
      }
    }
    onProgress?.(alvos.length, alvos.length);
    return r;
  } catch (e) {
    return { ...r, success: false, error: e instanceof Error ? e.message : String(e) };
  }
}
