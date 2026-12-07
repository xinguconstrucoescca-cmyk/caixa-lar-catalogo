// OneDrive via Microsoft Graph — login DELEGADO (app Microsoft próprio do catálogo).
//
// Segredos (Supabase → Edge Functions → Secrets):
//   MS_CLIENT_ID      ID do aplicativo (cliente) no Microsoft Entra
//   MS_CLIENT_SECRET  VALOR do segredo do cliente (não o "ID do segredo")
//   MS_TENANT_ID      ID do locatário (tenant) ou o domínio, ex.: ccacaixa.eco.br
// URI de redirecionamento cadastrada no app:
//   https://<projeto>.supabase.co/functions/v1/onedrive-auth
// Permissões delegadas: offline_access, Files.ReadWrite, User.Read.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.86.2";

export const SCOPES = "offline_access Files.ReadWrite User.Read";

const env = (n: string) => Deno.env.get(n)?.trim() || undefined;
export const tenant = () => env("MS_TENANT_ID") || "organizations";
export const redirectUri = () => `${env("SUPABASE_URL")}/functions/v1/onedrive-auth`;
export const oneDriveConfigurado = () => !!(env("MS_CLIENT_ID") && env("MS_CLIENT_SECRET"));

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Diagnóstico dos segredos SEM expor o valor: só formato e tamanho. Ajuda a achar o
 * AADSTS7000215 (segredo inválido) — o caso mais comum é colar o "ID do segredo"
 * (formato GUID) no lugar do "Valor" (~40 caracteres, costuma ter "~").
 */
export function diagnosticoSegredos() {
  const raw = Deno.env.get("MS_CLIENT_SECRET") ?? "";
  const sec = raw.trim();
  const cid = env("MS_CLIENT_ID") ?? "";
  const ten = env("MS_TENANT_ID") ?? "";
  return {
    clientId: cid || null, // o ID do app não é segredo; ajuda a conferir se é o app certo
    clientIdValido: GUID.test(cid),
    tenantPreenchido: !!ten,
    tenantValido: !ten || GUID.test(ten) || /^[\w.-]+\.[a-z]{2,}$/i.test(ten),
    segredoPreenchido: !!sec,
    segredoTamanho: sec.length,
    segredoPareceId: GUID.test(sec),
    segredoTemEspacos: raw !== sec || /\s/.test(sec),
    segredoTemAspas: /^["']|["']$/.test(sec),
  };
}

/**
 * Pergunta à Microsoft se ID do app + segredo + locatário são aceitos (fluxo
 * client_credentials, sem login e sem acessar arquivos). Não grava nada.
 */
export async function testarSegredo(): Promise<{ aceito: boolean; erro?: string }> {
  if (!oneDriveConfigurado()) return { aceito: false, erro: "Segredos não cadastrados" };
  const t = env("MS_TENANT_ID");
  if (!t) return { aceito: false, erro: "Cadastre MS_TENANT_ID (ID do diretório/locatário) para testar" };
  try {
    const r = await fetch(`https://login.microsoftonline.com/${t}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: env("MS_CLIENT_ID")!,
        client_secret: env("MS_CLIENT_SECRET")!,
        scope: "https://graph.microsoft.com/.default",
      }),
    });
    if (r.ok) return { aceito: true };
    const j = await r.json().catch(() => ({}));
    const cod = String(j.error_description || j.error || r.status).match(/AADSTS\d+/)?.[0];
    const explica: Record<string, string> = {
      AADSTS7000215: "Segredo inválido: o valor cadastrado não é o “Valor” de um segredo deste app",
      AADSTS7000222: "Segredo vencido: crie um novo segredo no app",
      AADSTS700016: "ID do app (MS_CLIENT_ID) não encontrado neste locatário",
      AADSTS90002: "Locatário (MS_TENANT_ID) não encontrado",
      AADSTS900023: "Locatário (MS_TENANT_ID) em formato inválido",
    };
    return { aceito: false, erro: (cod && explica[cod]) ? `${explica[cod]} (${cod})` : String(j.error_description || j.error || r.status).split("\r\n")[0] };
  } catch (e) {
    return { aceito: false, erro: (e as Error).message };
  }
}

export function urlDeLogin(state: string) {
  const p = new URLSearchParams({
    client_id: env("MS_CLIENT_ID") ?? "",
    response_type: "code",
    redirect_uri: redirectUri(),
    response_mode: "query",
    scope: SCOPES,
    state,
    prompt: "select_account",
  });
  return `https://login.microsoftonline.com/${tenant()}/oauth2/v2.0/authorize?${p}`;
}

type Tokens = { access_token: string; refresh_token?: string; expires_in: number };

async function pedirToken(extra: Record<string, string>): Promise<Tokens> {
  if (!oneDriveConfigurado()) throw new Error("Segredos MS_CLIENT_ID / MS_CLIENT_SECRET não configurados no Supabase");
  const r = await fetch(`https://login.microsoftonline.com/${tenant()}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env("MS_CLIENT_ID")!,
      client_secret: env("MS_CLIENT_SECRET")!,
      redirect_uri: redirectUri(),
      scope: SCOPES,
      ...extra,
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Microsoft: ${j.error_description?.split("\r\n")[0] || j.error || r.status}`);
  return j as Tokens;
}

/** Troca o código do login por tokens e grava a conexão. */
export async function concluirLogin(db: SupabaseClient, code: string) {
  const t = await pedirToken({ grant_type: "authorization_code", code });
  const me = await fetch("https://graph.microsoft.com/v1.0/me", { headers: { Authorization: `Bearer ${t.access_token}` } });
  const mj = await me.json();
  const conta = mj.mail || mj.userPrincipalName || "conta Microsoft";
  const { error } = await db.from("integracao_onedrive").upsert({
    id: 1,
    conta,
    access_token: t.access_token,
    refresh_token: t.refresh_token ?? null,
    expira_em: new Date(Date.now() + (t.expires_in - 120) * 1000).toISOString(),
    oauth_state: null,
    state_expira: null,
    conectado_em: new Date().toISOString(),
    atualizado_em: new Date().toISOString(),
  });
  if (error) throw new Error(`salvar conexão: ${error.message}`);
  return conta as string;
}

/** Access token válido (renova pelo refresh_token quando vence). */
export async function accessToken(db: SupabaseClient): Promise<string> {
  const { data: c } = await db.from("integracao_onedrive").select("*").eq("id", 1).maybeSingle();
  if (!c?.refresh_token) throw new Error("OneDrive não conectado — clique em “Conectar OneDrive” em Admin → Formulário");
  if (c.access_token && c.expira_em && new Date(c.expira_em).getTime() > Date.now()) return c.access_token;
  const t = await pedirToken({ grant_type: "refresh_token", refresh_token: c.refresh_token });
  await db.from("integracao_onedrive").update({
    access_token: t.access_token,
    refresh_token: t.refresh_token ?? c.refresh_token, // a Microsoft pode girar o refresh_token
    expira_em: new Date(Date.now() + (t.expires_in - 120) * 1000).toISOString(),
    atualizado_em: new Date().toISOString(),
  }).eq("id", 1);
  return t.access_token;
}

const caminho = (...partes: string[]) =>
  partes.join("/").split("/").filter(Boolean).map(encodeURIComponent).join("/");

/** Nome de arquivo seguro para o OneDrive (sem \ / : * ? " < > | # %). */
const nomeSeguro = (t: string) =>
  t.replace(/[\\/:*?"<>|#%]+/g, " ").replace(/\s+/g, " ").trim().replace(/^\.+|\.+$/g, "").slice(0, 80) || "Cliente";

const DRIVE = "https://graph.microsoft.com/v1.0/me/drive";

type GraphErro = { error?: { message?: string } };
type GraphItem = GraphErro & { id?: string; webUrl?: string };

/**
 * Sobe um arquivo para <caminhoArquivo> (as pastas são criadas pelo OneDrive).
 * conflito: "rename" (padrão: nome repetido vira "X 1") ou "replace" (sobrescreve).
 */
export async function enviarArquivo(
  token: string,
  caminhoArquivo: string,
  bytes: Uint8Array,
  conflito: "rename" | "replace" = "rename",
): Promise<GraphItem & { id: string }> {
  const H = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const s = await fetch(`${DRIVE}/root:/${caminho(caminhoArquivo)}:/createUploadSession`, {
    method: "POST", headers: H, body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": conflito } }),
  });
  const sj = (await s.json()) as GraphErro & { uploadUrl?: string };
  if (!s.ok || !sj.uploadUrl) throw new Error(`OneDrive sessão ${s.status}: ${sj.error?.message || ""}`);
  // Uma parte só (até 60 MB por pedido, bem acima do que o site envia).
  const up = await fetch(sj.uploadUrl, {
    method: "PUT",
    headers: { "Content-Length": String(bytes.length), "Content-Range": `bytes 0-${bytes.length - 1}/${bytes.length}` },
    body: bytes as unknown as BodyInit, // Uint8Array é aceito; o cast só acalma o tipo do TS 5.7+
  });
  const item = (await up.json().catch(() => ({}))) as GraphItem;
  if (!up.ok || !item.id) throw new Error(`OneDrive upload ${up.status}: ${item.error?.message || ""}`);
  return item as GraphItem & { id: string };
}

/** true se já existe um arquivo em <caminhoArquivo>. */
export async function existeArquivo(token: string, caminhoArquivo: string): Promise<boolean> {
  const r = await fetch(`${DRIVE}/root:/${caminho(caminhoArquivo)}?select=id`, { headers: { Authorization: `Bearer ${token}` } });
  await r.body?.cancel();
  if (r.status === 404) return false;
  if (!r.ok) throw new Error(`OneDrive consulta ${r.status}`);
  return true;
}

/**
 * Sobe os arquivos direto em <pasta> (ex.: "Comprovantes Simulação"), com o nome de quem
 * preencheu: "Maria Silva.pdf"; vários arquivos viram "Maria Silva - 1.pdf", "Maria Silva - 2.jpg".
 * Nome repetido não sobrescreve (o OneDrive acrescenta " 1", " 2"...). Devolve um link por arquivo.
 */
export async function salvarNoOneDrive(
  db: SupabaseClient,
  cfg: { onedrivePasta?: string; onedriveLink?: string },
  nomeCliente: string,
  arquivos: { bytes: Uint8Array; nome: string }[],
): Promise<string[]> {
  const token = await accessToken(db);
  const H = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const pasta = cfg.onedrivePasta || "Comprovantes Simulação";
  const base = nomeSeguro(nomeCliente);
  const escopo = cfg.onedriveLink === "anonymous" ? "anonymous" : "organization";
  const links: string[] = [];

  for (let i = 0; i < arquivos.length; i++) {
    const a = arquivos[i];
    const ext = a.nome.includes(".") ? a.nome.slice(a.nome.lastIndexOf(".")) : "";
    const nome = arquivos.length > 1 ? `${base} - ${i + 1}${ext}` : `${base}${ext}`;
    const item = await enviarArquivo(token, `${pasta}/${nome}`, a.bytes, "rename");
    const l = await fetch(`${DRIVE}/items/${item.id}/createLink`, { method: "POST", headers: H, body: JSON.stringify({ type: "view", scope: escopo }) });
    const lj = (await l.json()) as GraphErro & { link?: { webUrl?: string } };
    // Se a empresa bloquear esse tipo de link, usa o endereço do arquivo (abre para quem tem acesso).
    links.push((l.ok && lj.link?.webUrl) || item.webUrl || "");
  }
  return links;
}
