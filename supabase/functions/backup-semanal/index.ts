// Edge Function: backup semanal do catálogo no OneDrive da conta conectada
// (a mesma de Admin → Formulário). O plano grátis do Supabase não faz backup.
//
// Salva em "Backups Catálogo/":
//   catalogo-AAAA-MM-DD.json  todas as tabelas (imóveis, configurações, perguntas,
//                             visitas, funil, alertas...). Fica de fora só o token
//                             do OneDrive.
//   fotos/<bucket>/<arquivo>  cópia das fotos do site; cada foto é copiada uma vez
//                             (as que já estão lá são puladas).
//
// Quem chama: o agendamento semanal (pg_cron, cabeçalho x-backup-token = token
// guardado em privado.backup_token) ou o admin pelo botão "Fazer backup agora" (login do painel).
// O resultado vai para app_settings['ultimo_backup'] e aparece no painel.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.86.2";
import { accessToken, enviarArquivo, existeArquivo } from "../_shared/onedrive.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const PASTA = "Backups Catálogo";
const TABELAS = [
  "properties", "app_settings", "faq_items", "profiles", "user_roles",
  "blocked_ips", "visitor_logs", "simulacao_funil", "lead_falhas",
];
const BUCKETS_FOTOS = ["property-images", "hero-banners", "builder-logos"];
const LIMITE_MS = 110_000; // para antes do limite da função; o resto vai no próximo backup

type Db = SupabaseClient;

async function todasAsLinhas(db: Db, tabela: string) {
  const linhas: unknown[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await db.from(tabela).select("*").range(de, de + 999);
    if (error) throw new Error(`${tabela}: ${error.message}`);
    linhas.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return linhas;
}

async function listarFotos(db: Db, bucket: string, pasta = ""): Promise<string[]> {
  const caminhos: string[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await db.storage.from(bucket).list(pasta, { limit: 1000, offset: de });
    if (error) throw new Error(`${bucket}: ${error.message}`);
    for (const f of data || []) {
      const c = pasta ? `${pasta}/${f.name}` : f.name;
      if (f.id) caminhos.push(c);
      else caminhos.push(...await listarFotos(db, bucket, c)); // subpasta
    }
    if (!data || data.length < 1000) break;
  }
  return caminhos;
}

async function salvarResultado(db: Db, resultado: Record<string, unknown>) {
  await db.from("app_settings").upsert(
    { key: "ultimo_backup", value: JSON.stringify(resultado) },
    { onConflict: "key" },
  );
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json(405, { erro: "método não permitido" });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // Agendamento (token) ou admin logado. O token fica numa tabela privada
  // (schema "privado", fora da API do site), lida pela função get_backup_token.
  const { data: tokenDb } = await db.rpc("get_backup_token");
  const tokenEsperado = typeof tokenDb === "string" ? tokenDb : "";
  const tokenRecebido = req.headers.get("x-backup-token") || "";
  let origem = "agendado";
  if (!tokenEsperado || tokenRecebido !== tokenEsperado) {
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: u } = await db.auth.getUser(jwt);
    if (!u?.user) return json(401, { erro: "Não autorizado" });
    const { data: admin } = await db.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
    if (admin !== true) return json(403, { erro: "Apenas administradores" });
    origem = "manual";
  }

  const inicio = Date.now();
  const hoje = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10); // data de Brasília
  try {
    const token = await accessToken(db);

    // 1) Tabelas
    const dados: Record<string, unknown[]> = {};
    for (const t of TABELAS) dados[t] = await todasAsLinhas(db, t);
    const arquivo = new TextEncoder().encode(
      JSON.stringify({ gerado_em: new Date().toISOString(), projeto: "catalagocca.com", tabelas: dados }),
    );
    await enviarArquivo(token, `${PASTA}/catalogo-${hoje}.json`, arquivo, "replace");

    // 2) Fotos novas
    let fotosNovas = 0;
    let fotosTotal = 0;
    let incompleto = false;
    for (const bucket of BUCKETS_FOTOS) {
      for (const c of await listarFotos(db, bucket)) {
        fotosTotal++;
        if (Date.now() - inicio > LIMITE_MS) { incompleto = true; continue; }
        const destino = `${PASTA}/fotos/${bucket}/${c}`;
        if (await existeArquivo(token, destino)) continue;
        const { data: blob, error } = await db.storage.from(bucket).download(c);
        if (error || !blob) throw new Error(`foto ${bucket}/${c}: ${error?.message || "vazia"}`);
        await enviarArquivo(token, destino, new Uint8Array(await blob.arrayBuffer()), "replace");
        fotosNovas++;
      }
    }

    const resultado = {
      ok: true,
      quando: new Date().toISOString(),
      origem,
      arquivo: `${PASTA}/catalogo-${hoje}.json`,
      tamanhoKb: Math.round(arquivo.length / 1024),
      linhas: Object.fromEntries(Object.entries(dados).map(([k, v]) => [k, v.length])),
      fotosNovas,
      fotosTotal,
      incompleto,
      segundos: Math.round((Date.now() - inicio) / 1000),
    };
    await salvarResultado(db, resultado);
    return json(200, resultado);
  } catch (e) {
    const resultado = { ok: false, quando: new Date().toISOString(), origem, erro: (e as Error).message };
    console.error("backup-semanal:", resultado.erro);
    await salvarResultado(db, resultado);
    return json(500, resultado);
  }
});
