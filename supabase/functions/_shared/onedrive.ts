// OneDrive via Microsoft Graph — login DELEGADO (app Microsoft próprio do catálogo).
//
// Segredos (Supabase → Edge Functions → Secrets):
//   MS_CLIENT_ID      ID do aplicativo (cliente) no Microsoft Entra
//   MS_CLIENT_SECRET  VALOR do segredo do cliente (não o "ID do segredo")
//   MS_TENANT_ID      ID do locatário (tenant) ou o domínio, ex.: ccacaixa.eco.br
// URI de redirecionamento cadastrada no app:
//   https://<projeto>.supabase.co/functions/v1/onedrive-auth
// Permissões delegadas: offline_access, Files.ReadWrite, User.Read.
// deno-lint-ignore-file no-explicit-any
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.86.2";

export const SCOPES = "offline_access Files.ReadWrite User.Read";

const env = (n: string) => Deno.env.get(n)?.trim() || undefined;
export const tenant = () => env("MS_TENANT_ID") || "organizations";
export const redirectUri = () => `${env("SUPABASE_URL")}/functions/v1/onedrive-auth`;
export const oneDriveConfigurado = () => !!(env("MS_CLIENT_ID") && env("MS_CLIENT_SECRET"));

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

/**
 * Sobe os arquivos para <pasta>/<AAAA-MM> <Nome> (<id curto>)/ no OneDrive da conta
 * conectada e devolve UM link para a pasta do cliente.
 */
export async function salvarNoOneDrive(
  db: SupabaseClient,
  cfg: { onedrivePasta?: string; onedriveLink?: string },
  nomeCliente: string,
  id: string,
  mes: string,
  arquivos: { bytes: Uint8Array; nome: string }[],
): Promise<string> {
  const token = await accessToken(db);
  const drive = "https://graph.microsoft.com/v1.0/me/drive";
  const H = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const limpo = nomeCliente.replace(/[\\/:*?"<>|#%]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "Cliente";
  const pastaCliente = caminho(cfg.onedrivePasta || "Comprovantes Simulação", `${mes} ${limpo} (${id.slice(0, 8)})`);

  for (const a of arquivos) {
    const s = await fetch(`${drive}/root:/${pastaCliente}/${encodeURIComponent(a.nome)}:/createUploadSession`, {
      method: "POST", headers: H, body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "rename" } }),
    });
    const sj: any = await s.json();
    if (!s.ok) throw new Error(`OneDrive sessão ${s.status}: ${sj.error?.message || ""}`);
    const up = await fetch(sj.uploadUrl, {
      method: "PUT",
      headers: { "Content-Length": String(a.bytes.length), "Content-Range": `bytes 0-${a.bytes.length - 1}/${a.bytes.length}` },
      body: a.bytes,
    });
    if (!up.ok) throw new Error(`OneDrive upload ${up.status}: ${(await up.text()).slice(0, 200)}`);
  }

  const p = await fetch(`${drive}/root:/${pastaCliente}`, { headers: H });
  const pj: any = await p.json();
  if (!p.ok) throw new Error(`OneDrive pasta ${p.status}: ${pj.error?.message || ""}`);
  const escopo = cfg.onedriveLink === "anonymous" ? "anonymous" : "organization";
  const l = await fetch(`${drive}/items/${pj.id}/createLink`, { method: "POST", headers: H, body: JSON.stringify({ type: "view", scope: escopo }) });
  const lj: any = await l.json();
  // Se a empresa bloquear esse tipo de link, usa o endereço da pasta (abre para quem tem acesso).
  return l.ok ? lj.link.webUrl : pj.webUrl;
}
