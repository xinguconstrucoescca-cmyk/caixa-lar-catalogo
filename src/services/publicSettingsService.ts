import { supabase } from "@/integrations/supabase/client";

/**
 * Configurações que os visitantes podem ver (banner, logo da construtora,
 * botão de simulação, WhatsApp). A tabela app_settings só é legível por admins;
 * a função get_public_settings devolve apenas estas chaves.
 */
export type ConfigsPublicas = Partial<
  Record<
    "hero_images" | "builder_logo_url" | "simulation_button_label" | "simulation_button_url" | "whatsapp_numero" | "depoimentos",
    string
  >
>;

let pedido: Promise<ConfigsPublicas> | null = null;

export function getConfigsPublicas(): Promise<ConfigsPublicas> {
  if (!pedido) {
    // A função ainda não está nos tipos gerados do Supabase.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pedido = (supabase as any)
      .rpc("get_public_settings")
      .then(({ data, error }: { data: unknown; error: unknown }) => {
        if (error || !data || typeof data !== "object") throw error ?? new Error("sem dados");
        return data as ConfigsPublicas;
      })
      .catch(() => {
        pedido = null; // tenta de novo na próxima vez
        return {};
      });
  }
  return pedido as Promise<ConfigsPublicas>;
}

/** Só dígitos, com 55 na frente (Brasil) quando faltar. Vazio se inválido. */
export function numeroWhatsApp(bruto?: string | null): string {
  const d = (bruto || "").replace(/\D/g, "");
  if (d.length < 10) return "";
  return d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
}
