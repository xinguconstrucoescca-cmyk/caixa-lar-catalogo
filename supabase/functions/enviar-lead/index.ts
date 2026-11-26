// Edge Function: recebe o Formulário de Simulação (/simulacao) e grava a resposta
// na planilha Google (aba "Clientes") NO MESMO LAYOUT do export do Respondi
// (colunas A..AC), para o painel de simulação continuar lendo igual.
//
// Segredo necessário (Supabase → Edge Functions → Secrets):
//   GOOGLE_SERVICE_ACCOUNT_JSON  = conteúdo do credentials.json da conta de serviço
//                                  (a mesma que já tem acesso de edição à planilha)
// A planilha/aba vêm de app_settings['lead_form_config'] (planilhaId, planilhaAba).
// Comprovantes: armazenamento = "onedrive" (pasta no OneDrive, segredos MS_*) ou
// "supabase" (bucket privado lead-comprovantes).
import { createClient } from "npm:@supabase/supabase-js@2.86.2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MAX_ARQUIVOS = 5;
const MAX_BYTES = 8 * 1024 * 1024;
const TIPOS = /^(image\/(png|jpe?g|webp|heic|heif)|application\/pdf)$/i;
const VALIDADE_LINK = 60 * 60 * 24 * 365 * 10; // link do comprovante: 10 anos

const s = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const dig = (v: unknown) => String(v ?? "").replace(/\D/g, "");

/** Data no formato do Respondi (YYYY-MM-DD HH:mm:ss), horário de Brasília. */
function agoraBR() {
  const d = new Date(Date.now() - 3 * 3600 * 1000);
  return d.toISOString().replace("T", " ").slice(0, 19);
}

// ── Google Sheets via conta de serviço (JWT RS256) ───────────────────────────
const b64url = (buf: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof buf === "string" ? new TextEncoder().encode(buf) : new Uint8Array(buf);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
async function googleToken(sa: { client_email: string; private_key: string }) {
  const agora = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token",
    iat: agora,
    exp: agora + 3600,
  }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${claim}`));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claim}.${b64url(sig)}`,
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Google auth: ${j.error_description || j.error || r.status}`);
  return j.access_token as string;
}
async function appendLinha(planilhaId: string, aba: string, linha: string[]) {
  const raw = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON");
  if (!raw) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON não configurado");
  const token = await googleToken(JSON.parse(raw));
  const range = encodeURIComponent(`'${aba.replace(/'/g, "''")}'!A:AC`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${planilhaId}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ values: [linha] }),
  });
  if (!r.ok) throw new Error(`Google Sheets ${r.status}: ${(await r.text()).slice(0, 300)}`);
}

// ── OneDrive / SharePoint via Microsoft Graph (app-only) ─────────────────────
// Segredos: MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET (app registrado no
// Microsoft Entra com permissão de APLICATIVO Files.ReadWrite.All + consentimento).
async function msToken() {
  const tenant = Deno.env.get("MS_TENANT_ID"), id = Deno.env.get("MS_CLIENT_ID"), secret = Deno.env.get("MS_CLIENT_SECRET");
  if (!tenant || !id || !secret) throw new Error("Segredos do OneDrive (MS_TENANT_ID/MS_CLIENT_ID/MS_CLIENT_SECRET) não configurados");
  const r = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret, scope: "https://graph.microsoft.com/.default" }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Microsoft auth: ${j.error_description || j.error || r.status}`);
  return j.access_token as string;
}
const caminho = (...partes: string[]) =>
  partes.join("/").split("/").filter(Boolean).map(encodeURIComponent).join("/");

/** Sobe os arquivos para <pasta>/<AAAA-MM> <Nome> (<id curto>)/ e devolve UM link para a pasta do cliente. */
async function salvarNoOneDrive(
  cfg: { onedriveUsuario?: string; onedrivePasta?: string; onedriveLink?: string },
  nomeCliente: string, id: string, arquivos: { bytes: Uint8Array; nome: string }[],
): Promise<string> {
  if (!cfg.onedriveUsuario) throw new Error("Conta do OneDrive não configurada");
  const token = await msToken();
  const drive = `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(cfg.onedriveUsuario)}/drive`;
  const H = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const mes = agoraBR().slice(0, 7);
  const limpo = nomeCliente.replace(/[\\/:*?"<>|#%]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "Cliente";
  const pastaCliente = caminho(cfg.onedrivePasta || "Comprovantes Simulação", `${mes} ${limpo} (${id.slice(0, 8)})`);

  for (const a of arquivos) {
    const sessao = await fetch(`${drive}/root:/${pastaCliente}/${encodeURIComponent(a.nome)}:/createUploadSession`, {
      method: "POST", headers: H, body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "rename" } }),
    });
    const sj = await sessao.json();
    if (!sessao.ok) throw new Error(`OneDrive sessão ${sessao.status}: ${sj.error?.message || ""}`);
    const up = await fetch(sj.uploadUrl, {
      method: "PUT",
      headers: { "Content-Length": String(a.bytes.length), "Content-Range": `bytes 0-${a.bytes.length - 1}/${a.bytes.length}` },
      body: a.bytes,
    });
    if (!up.ok) throw new Error(`OneDrive upload ${up.status}: ${(await up.text()).slice(0, 200)}`);
  }

  const pasta = await fetch(`${drive}/root:/${pastaCliente}`, { headers: H });
  const pj = await pasta.json();
  if (!pasta.ok) throw new Error(`OneDrive pasta ${pasta.status}: ${pj.error?.message || ""}`);
  const escopo = cfg.onedriveLink === "anonymous" ? "anonymous" : "organization";
  const link = await fetch(`${drive}/items/${pj.id}/createLink`, { method: "POST", headers: H, body: JSON.stringify({ type: "view", scope: escopo }) });
  const lj = await link.json();
  if (!link.ok) {
    // sem permissão para criar link compartilhado: usa o endereço da pasta (abre para quem tem acesso)
    return pj.webUrl as string;
  }
  return lj.link.webUrl as string;
}

// ── Linha no layout do Respondi ──────────────────────────────────────────────
type Respostas = Record<string, string | undefined>;
function montarLinha(r: Respostas, id: string, links: string[]): string[] {
  const l = new Array<string>(29).fill("");
  l[0] = s(r.produto);              // A  Qual produto deseja Simular?
  l[1] = s(r.modelo);               // B  Modelo
  l[2] = s(r.valorImovel);          // C  valor do Imovel (99.999,99)
  l[3] = s(r.nome);                 // D  Nome Completo
  l[4] = s(r.email);                // E  Email
  l[5] = s(r.nascimento);           // F  Data de Nasc (dd/mm/aaaa)
  l[6] = s(r.telefone);             // G  Telefone (55 (94) 9 9999-9999)
  l[7] = dig(r.cpf);                // H  CPF (só números)
  l[8] = s(r.restricao);            // I  Restrição
  l[9] = s(r.lote, 500);            // J  LOTE?
  l[10] = s(r.filhos);              // K  Filhos?
  l[11] = s(r.renda);               // L  Renda ? (9.999,99)
  l[12] = s(r.trabalho);            // M  Carteira assinada ou autônomo
  l[13] = dig(r.cpfConjuge);        // N  CPF do cônjuge
  l[14] = s(r.conjugeRenda);        // O  Marido ou Esposa renda?
  l[15] = s(r.tipoRendaConjuge);    // P  Tipo de renda do cônjuge
  l[16] = s(r.rendaConjuge);        // Q  Valor renda cônjuge
  l[17] = s(r.servidor);            // R  Funcionário público?
  l[18] = s(r.policial);            // S  Policial?
  l[19] = " ";                      // T  (vazio no Respondi: um espaço)
  l[20] = s(r.tresAnos);            // U  3 anos de carteira (onde o Respondi grava)
  l[21] = links.join(", ");         // V  Comprovante de renda (link)
  l[22] = s(r.estadoCivil);         // W  Estado civil
  l[23] = " ";                      // X  (vazio no Respondi: um espaço)
  l[24] = "0";                      // Y  Pontuação
  l[25] = "Completa";               // Z  Status
  l[26] = agoraBR();                // AA Data
  l[28] = id;                       // AC ID
  return l;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { erro: "método não permitido" });

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return json(400, { erro: "corpo inválido" });
    if (body.site) return json(200, { ok: true }); // honeypot (robôs preenchem o campo oculto)

    const r: Respostas = body.respostas || {};
    if (!s(r.nome) || !s(r.telefone) || !s(r.produto) || dig(r.cpf).length !== 11) {
      return json(400, { erro: "Respostas incompletas" });
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const { data: cfgRow } = await supabase.from("app_settings").select("value").eq("key", "lead_form_config").maybeSingle();
    const cfg = cfgRow?.value ? JSON.parse(cfgRow.value) : {};
    if (cfg.aceitandoRespostas === false) return json(403, { erro: "Formulário fechado no momento" });
    if (!cfg.planilhaId) return json(500, { erro: "Planilha de destino não configurada" });

    const id = crypto.randomUUID();

    // Comprovantes: valida e decodifica.
    const brutos = Array.isArray(body.arquivos) ? body.arquivos : [];
    if (brutos.length > MAX_ARQUIVOS) return json(400, { erro: `Envie no máximo ${MAX_ARQUIVOS} arquivos` });
    const arquivos: { bytes: Uint8Array; nome: string; tipo: string }[] = [];
    for (let i = 0; i < brutos.length; i++) {
      const a = brutos[i] || {};
      if (!TIPOS.test(a.tipo || "")) return json(400, { erro: "Tipo de arquivo não aceito (use foto ou PDF)" });
      const bytes = Uint8Array.from(atob(String(a.base64 || "")), (c) => c.charCodeAt(0));
      if (!bytes.length || bytes.length > MAX_BYTES) return json(400, { erro: "Arquivo vazio ou maior que 8 MB" });
      const ext = a.tipo === "application/pdf" ? "pdf" : String(a.tipo).split("/")[1].replace("jpeg", "jpg");
      arquivos.push({ bytes, tipo: a.tipo, nome: `comprovante-${i + 1}.${ext}` });
    }

    // Destino: pasta do OneDrive (link da pasta do cliente) ou bucket privado do Supabase (link assinado).
    const links: string[] = [];
    if (arquivos.length && cfg.armazenamento === "onedrive") {
      links.push(await salvarNoOneDrive(cfg, s(r.nome), id, arquivos));
    } else {
      for (const a of arquivos) {
        const path = `${id}/${a.nome}`;
        const up = await supabase.storage.from("lead-comprovantes").upload(path, a.bytes, { contentType: a.tipo, upsert: false });
        if (up.error) throw new Error(`upload: ${up.error.message}`);
        const sig = await supabase.storage.from("lead-comprovantes").createSignedUrl(path, VALIDADE_LINK);
        if (sig.error || !sig.data) throw new Error(`link: ${sig.error?.message}`);
        links.push(sig.data.signedUrl);
      }
    }

    await appendLinha(cfg.planilhaId, cfg.planilhaAba || "Clientes", montarLinha(r, id, links));
    return json(200, { ok: true, id });
  } catch (e) {
    console.error("enviar-lead:", (e as Error).message);
    return json(500, { erro: "Não foi possível enviar agora. Tente novamente em instantes." });
  }
});
