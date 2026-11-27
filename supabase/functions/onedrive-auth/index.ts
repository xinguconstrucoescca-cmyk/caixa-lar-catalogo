// Edge Function onedrive-auth: conecta o OneDrive do catálogo (login delegado).
//
//  POST (admin logado, com JWT) { acao: "status" | "iniciar" | "desconectar", voltarPara? }
//    status      → { configurado, conectado, conta, conectadoEm, redirectUri }
//    iniciar     → { url } da tela de login da Microsoft
//    desconectar → apaga a conexão
//    diagnostico → formato dos segredos (sem valores) + teste do segredo com a Microsoft
//  GET ?code&state  → retorno da Microsoft; grava a conexão e volta para /admin/formulario
//
// verify_jwt = false porque o retorno da Microsoft chega sem JWT; o POST confere o
// admin manualmente.
import { createClient } from "npm:@supabase/supabase-js@2.86.2";
import {
  concluirLogin, diagnosticoSegredos, oneDriveConfigurado, redirectUri, testarSegredo, urlDeLogin,
} from "../_shared/onedrive.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const SITE_PADRAO = "https://www.ccacaixa.eco.br";
// Só volta para endereços do próprio site (ou ambiente local de desenvolvimento).
const origemPermitida = (o: string) =>
  /^https:\/\/(www\.)?ccacaixa\.eco\.br$/.test(o) || /^http:\/\/localhost:\d+$/.test(o) ||
  /^https:\/\/caixa-lar-catalogo[\w-]*\.vercel\.app$/.test(o);

const db = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

function voltar(origem: string, ok: boolean, msg: string) {
  const u = new URL("/admin/formulario", origemPermitida(origem) ? origem : SITE_PADRAO);
  u.searchParams.set("onedrive", ok ? "ok" : "erro");
  if (msg) u.searchParams.set("msg", msg.slice(0, 200));
  return new Response(null, { status: 302, headers: { Location: u.toString() } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const supabase = db();

  // ── Retorno da Microsoft ──
  if (req.method === "GET") {
    const u = new URL(req.url);
    const state = u.searchParams.get("state") || "";
    const [, origemCod] = state.split(".");
    let origem = SITE_PADRAO;
    try { origem = atob(origemCod || ""); } catch { /* usa o padrão */ }
    const { data: c } = await supabase.from("integracao_onedrive").select("oauth_state, state_expira").eq("id", 1).maybeSingle();
    if (!state || c?.oauth_state !== state || !c?.state_expira || new Date(c.state_expira).getTime() < Date.now()) {
      return voltar(origem, false, "Link de conexão expirado. Clique em Conectar OneDrive de novo.");
    }
    const erro = u.searchParams.get("error_description") || u.searchParams.get("error");
    if (erro) return voltar(origem, false, erro.split("\r\n")[0]);
    try {
      const conta = await concluirLogin(supabase, u.searchParams.get("code") || "");
      return voltar(origem, true, conta);
    } catch (e) {
      console.error("onedrive-auth callback:", (e as Error).message);
      return voltar(origem, false, (e as Error).message);
    }
  }

  if (req.method !== "POST") return json(405, { erro: "método não permitido" });

  // ── Ações do admin ──
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await supabase.auth.getUser(jwt);
  if (!u?.user) return json(401, { erro: "Faça login no painel" });
  const { data: admin } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
  if (admin !== true) return json(403, { erro: "Apenas administradores" });

  const body = await req.json().catch(() => ({}));
  const acao = body?.acao;

  if (acao === "status") {
    const { data: c } = await supabase.from("integracao_onedrive").select("conta, refresh_token, conectado_em").eq("id", 1).maybeSingle();
    return json(200, {
      configurado: oneDriveConfigurado(),
      conectado: !!c?.refresh_token,
      conta: c?.conta ?? null,
      conectadoEm: c?.conectado_em ?? null,
      redirectUri: redirectUri(),
    });
  }

  // Diagnóstico: formato dos segredos (sem expor valores) + teste real com a Microsoft.
  if (acao === "diagnostico") {
    return json(200, { ...diagnosticoSegredos(), teste: await testarSegredo(), redirectUri: redirectUri() });
  }

  if (acao === "iniciar") {
    if (!oneDriveConfigurado()) return json(400, { erro: "Cadastre MS_CLIENT_ID, MS_CLIENT_SECRET e MS_TENANT_ID nos Secrets do Supabase" });
    const origem = String(body?.voltarPara || "");
    const rand = crypto.randomUUID().replace(/-/g, "");
    const state = `${rand}.${btoa(origemPermitida(origem) ? origem : SITE_PADRAO)}`;
    const { error } = await supabase.from("integracao_onedrive").upsert({
      id: 1, oauth_state: state, state_expira: new Date(Date.now() + 10 * 60 * 1000).toISOString(), atualizado_em: new Date().toISOString(),
    });
    if (error) return json(500, { erro: error.message });
    return json(200, { url: urlDeLogin(state) });
  }

  if (acao === "desconectar") {
    await supabase.from("integracao_onedrive").delete().eq("id", 1);
    return json(200, { ok: true });
  }

  return json(400, { erro: "ação inválida" });
});
