import { supabase } from "@/integrations/supabase/client";
import { compressImageFile } from "@/lib/compressImage";

/** Depoimento de cliente exibido na página inicial (editado em Admin → Configurações). */
export interface Depoimento {
  id: string;
  foto: string;
  frase: string;
  nome: string;
  /** Ex.: "Modelo 01 · Setor Primavera" (opcional). */
  detalhe?: string;
  ativo: boolean;
}

export const CHAVE_DEPOIMENTOS = "depoimentos";
export const MAX_DEPOIMENTOS = 8;

/** Lê o JSON salvo, descartando itens inválidos. */
export function lerDepoimentos(bruto?: string | null): Depoimento[] {
  if (!bruto) return [];
  try {
    const lista = JSON.parse(bruto);
    if (!Array.isArray(lista)) return [];
    return lista
      .filter((d) => d && typeof d === "object" && typeof d.frase === "string")
      .map((d, i) => ({
        id: typeof d.id === "string" ? d.id : `d${i}`,
        foto: typeof d.foto === "string" && d.foto.startsWith("http") ? d.foto : "",
        frase: d.frase,
        nome: typeof d.nome === "string" ? d.nome : "",
        detalhe: typeof d.detalhe === "string" ? d.detalhe : "",
        ativo: d.ativo !== false,
      }));
  } catch {
    return [];
  }
}

/** Salva a lista (rascunho e publicado juntos: muda no site na hora). */
export async function salvarDepoimentos(lista: Depoimento[]): Promise<void> {
  const valor = JSON.stringify(
    lista.map((d) => ({
      id: d.id,
      foto: d.foto,
      frase: d.frase.trim(),
      nome: d.nome.trim(),
      detalhe: (d.detalhe || "").trim(),
      ativo: d.ativo,
    })),
  );
  const { error } = await supabase
    .from("app_settings")
    .upsert({ key: CHAVE_DEPOIMENTOS, value: valor, published_value: valor }, { onConflict: "key" });
  if (error) throw error;
}

/** Envia a foto já comprimida (WebP, até 1280 px) e devolve a URL pública. */
export async function enviarFotoDepoimento(original: File): Promise<string> {
  const file = await compressImageFile(original, { maxSize: 1280 });
  const ext = file.name.split(".").pop() || "webp";
  const nome = `depoimentos/dep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("hero-banners").upload(nome, file, {
    upsert: false,
    cacheControl: "31536000",
    contentType: file.type || undefined,
  });
  if (error) throw error;
  return supabase.storage.from("hero-banners").getPublicUrl(nome).data.publicUrl;
}

/** Apaga a foto do Storage (quando o depoimento é excluído ou a foto trocada). */
export async function apagarFotoDepoimento(url: string): Promise<void> {
  const marca = "/hero-banners/";
  const i = url.indexOf(marca);
  if (i < 0) return;
  const caminho = url.slice(i + marca.length);
  if (!caminho.startsWith("depoimentos/")) return;
  await supabase.storage.from("hero-banners").remove([caminho]);
}
