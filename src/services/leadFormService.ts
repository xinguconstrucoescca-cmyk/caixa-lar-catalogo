import { supabase } from "@/integrations/supabase/client";
import { compressImageFile } from "@/lib/compressImage";

/** Um modelo de casa mostrado na pergunta "Qual modelo deseja simular?". */
export interface ModeloForm {
  nome: string;        // gravado na planilha (ex.: "Modelo 01") — o painel de simulação usa esse nome
  descricao: string;   // texto curto embaixo da foto
  imagemUrl: string | null;
  /** Ao escolher este modelo, mostra uma pergunta extra de Sim/Não antes de seguir. */
  confirmacaoAtiva?: boolean;
  /** Texto dessa pergunta. "Sim" segue o formulário; "Não" volta para a escolha do modelo. */
  confirmacaoTexto?: string;
  /** Imóvel do catálogo ligado a este modelo: se ele ficar inativo, o modelo some do formulário. */
  imovelId?: string;
}

/** Configurações do Formulário de Simulação (app_settings['lead_form_config']). */
export interface LeadFormConfig {
  aceitandoRespostas: boolean;
  cidade: string;
  corPrincipal: string;
  logoUrl: string | null; // null = logo padrão do correspondente
  boasVindasTitulo: string;
  boasVindasTexto: string;
  modeloTexto: string;
  finalTitulo: string;
  finalTexto: string;
  fechadoTitulo: string;
  fechadoTexto: string;
  modelos: ModeloForm[];
  // só no admin (a leitura pública não traz):
  planilhaId?: string;
  planilhaAba?: string;
  /** Onde salvar os comprovantes de renda. */
  armazenamento?: "onedrive" | "supabase";
  onedrivePasta?: string;   // pasta dentro do OneDrive da conta conectada
  onedriveLink?: "organization" | "anonymous"; // quem abre o link da planilha
}

export const CONFIG_PADRAO: LeadFormConfig = {
  aceitandoRespostas: true,
  cidade: "São Félix do Xingu",
  corPrincipal: "#2979FF",
  logoUrl: null,
  boasVindasTitulo:
    "Olá! Seja bem-vindo(a) ao nosso formulário de **Simulação de Financiamento Habitacional**. 😊 Antes de começar, tenha em mãos seus documentos principais (RG, CPF e **comprovante de renda**).",
  boasVindasTexto:
    "Preencha tudo com atenção para que possamos te oferecer a melhor simulação possível. Caso tenha dúvidas durante o preenchimento, estamos à disposição para ajudar.\n\nVamos lá?",
  modeloTexto:
    "Se desejar, poderá acessar nosso catálogo online e ver mais informações sobre cada modelo.\n\n**Catálogo de Imóveis: catalagocca.com**",
  finalTitulo: "Obrigado(a) por Responder! 🎉",
  finalTexto: "Vamos entrar em contato pelo WhatsApp.",
  fechadoTitulo: "Opa, este formulário não está recebendo respostas no momento",
  fechadoTexto:
    "Você pode tentar novamente mais tarde, ou entrar em contato com o nosso Correspondente em São Félix do Xingu - PA.",
  modelos: ["01", "02", "03", "04", "05", "06"].map((n) => ({ nome: `Modelo ${n}`, descricao: "", imagemUrl: null })),
  planilhaId: "",
  planilhaAba: "Clientes",
  armazenamento: "supabase",
  onedrivePasta: "Comprovantes Simulação",
  onedriveLink: "organization",
};

const CHAVE = "lead_form_config";
// As funções/tabelas novas ainda não estão nos tipos gerados do Supabase.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;

const mesclar = (c: Partial<LeadFormConfig> | null | undefined): LeadFormConfig => ({
  ...CONFIG_PADRAO,
  ...(c || {}),
  modelos: Array.isArray(c?.modelos) ? c!.modelos : CONFIG_PADRAO.modelos,
});

/** Leitura pública (formulário). */
export async function getLeadFormConfig(): Promise<LeadFormConfig> {
  const { data, error } = await sb.rpc("get_lead_form_config");
  if (error) throw error;
  return mesclar(data);
}

/** Leitura completa (admin). */
export async function getAdminLeadFormConfig(): Promise<LeadFormConfig> {
  const { data, error } = await supabase.from("app_settings").select("value").eq("key", CHAVE).maybeSingle();
  if (error) throw error;
  return mesclar(data?.value ? JSON.parse(data.value) : null);
}

/** Salva e publica na hora (o formulário lê sempre a versão salva). */
export async function saveLeadFormConfig(cfg: LeadFormConfig): Promise<void> {
  const value = JSON.stringify(cfg);
  const { error } = await supabase
    .from("app_settings")
    .upsert({ key: CHAVE, value, published_value: value }, { onConflict: "key" });
  if (error) throw error;
}

/** Envia a foto de um modelo (comprimida em WebP) para property-images/formulario/. */
export async function uploadImagemFormulario(file: File, prefixo = "modelo"): Promise<string> {
  const otimizado = await compressImageFile(file, { maxSize: 1200 });
  const ext = otimizado.name.split(".").pop()?.toLowerCase() || "webp";
  const path = `formulario/${prefixo}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("property-images").upload(path, otimizado, {
    cacheControl: "31536000",
    contentType: otimizado.type || undefined,
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from("property-images").getPublicUrl(path).data.publicUrl;
}

/** Imóveis do catálogo (para ligar cada modelo do formulário a um imóvel). */
export interface ImovelResumo { id: string; titulo: string; ativo: boolean }
export async function getImoveisResumo(): Promise<ImovelResumo[]> {
  const { data, error } = await supabase
    .from("properties")
    .select("id, title, status, display_order")
    .order("display_order", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return (data || []).map((p) => ({ id: p.id, titulo: (p.title || "").trim(), ativo: p.status === "active" }));
}

/** Fotos dos imóveis do catálogo, para escolher como imagem de um modelo. */
export async function getFotosDoCatalogo(): Promise<{ titulo: string; url: string }[]> {
  const { data, error } = await sb
    .from("properties")
    .select("title, card_image_urls, display_order")
    .order("display_order", { ascending: true, nullsFirst: false });
  if (error) throw error;
  const out: { titulo: string; url: string }[] = [];
  for (const p of data || []) {
    for (const url of (p.card_image_urls as string[] | null) || []) {
      if (typeof url === "string" && url.startsWith("http")) out.push({ titulo: p.title, url });
    }
  }
  return out;
}

export interface StatusOneDrive {
  configurado: boolean; // segredos MS_* cadastrados no Supabase
  conectado: boolean;
  conta: string | null;
  conectadoEm: string | null;
  redirectUri: string;  // endereço a cadastrar no app do Microsoft Entra
}

async function chamarOneDriveAuth<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("onedrive-auth", { body });
  if (error) {
    let msg = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      const j = ctx ? await ctx.json() : null;
      if (j?.erro) msg = j.erro;
    } catch { /* mantém */ }
    throw new Error(msg);
  }
  return data as T;
}

export interface DiagnosticoOneDrive {
  clientId: string | null;
  clientIdValido: boolean;
  tenantPreenchido: boolean;
  tenantValido: boolean;
  segredoPreenchido: boolean;
  segredoTamanho: number;
  segredoPareceId: boolean;
  segredoTemEspacos: boolean;
  segredoTemAspas: boolean;
  teste: { aceito: boolean; erro?: string };
  redirectUri: string;
}
export const getDiagnosticoOneDrive = () => chamarOneDriveAuth<DiagnosticoOneDrive>({ acao: "diagnostico" });

export const getStatusOneDrive = () => chamarOneDriveAuth<StatusOneDrive>({ acao: "status" });
export const desconectarOneDrive = () => chamarOneDriveAuth<{ ok: boolean }>({ acao: "desconectar" });
/** Abre a tela de login da Microsoft; ao terminar, volta para /admin/formulario. */
export async function conectarOneDrive() {
  const { url } = await chamarOneDriveAuth<{ url: string }>({ acao: "iniciar", voltarPara: window.location.origin });
  window.location.href = url;
}

export interface EnvioLead {
  respostas: Record<string, string>;
  arquivos: { nome: string; tipo: string; base64: string }[];
  site?: string; // honeypot
}

/** Envia o formulário para a Edge Function enviar-lead (grava na planilha). */
export async function enviarLead(payload: EnvioLead): Promise<void> {
  const { data, error } = await supabase.functions.invoke("enviar-lead", { body: payload });
  if (error) {
    let msg = "Não foi possível enviar agora";
    try {
      const ctx = (error as { context?: Response }).context;
      const j = ctx ? await ctx.json() : null;
      if (j?.erro) msg = j.erro;
    } catch { /* mantém a mensagem padrão */ }
    throw new Error(msg);
  }
  if (!data?.ok) throw new Error(data?.erro || "Não foi possível enviar agora");
}

/* ── Funil do formulário (quantas pessoas chegam em cada pergunta) ── */
const SESSAO_FUNIL = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : null;

/** Registra que esta visita chegou na etapa. Não envia respostas nem dados pessoais. */
export function registrarEtapa(etapa: string, titulo: string, posicao: number) {
  if (!SESSAO_FUNIL) return;
  const limpo = titulo.replace(/\*\*/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
  sb.rpc("registrar_etapa_simulacao", { p_sessao: SESSAO_FUNIL, p_etapa: etapa, p_titulo: limpo, p_posicao: posicao })
    .then(() => undefined, () => undefined);
}

export interface EtapaFunil {
  etapa: string;
  titulo: string | null;
  posicao: number;
  sessoes: number;
}

/** Admin: pessoas (visitas) que chegaram em cada etapa nos últimos `dias`. */
export async function getFunil(dias = 30): Promise<EtapaFunil[]> {
  const { data, error } = await sb.rpc("get_funil_simulacao", { p_dias: dias });
  if (error) throw error;
  return ((data || []) as EtapaFunil[]).map((e) => ({ ...e, posicao: Number(e.posicao), sessoes: Number(e.sessoes) }));
}
