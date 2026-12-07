/**
 * Worker do site (Cloudflare). Tudo o que não está aqui é servido direto dos
 * arquivos de ./dist (o React cuida das rotas). Só passam por este código as
 * rotas listadas em "run_worker_first" no wrangler.jsonc:
 *
 *  /img/<bucket>/<arquivo>  Fotos do Supabase Storage servidas pelo próprio site,
 *                           com cache de 1 ano no Cloudflare. Também é a origem
 *                           do redimensionamento /cdn-cgi/image/... (src/lib/imagem.ts).
 *  /imovel/<id>             Mesmo index.html do React, mas com título, descrição e
 *                           foto DAQUELE modelo nas tags de prévia (WhatsApp,
 *                           Facebook, Google) e dados estruturados (JSON-LD).
 *  /sitemap.xml             Lista das páginas públicas, com os modelos publicados.
 */

interface Fetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}
interface Env {
  ASSETS: Fetcher;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
}
interface ExecutionContext {
  waitUntil(p: Promise<unknown>): void;
}
interface Elemento {
  setAttribute(nome: string, valor: string): Elemento;
  getAttribute(nome: string): string | null;
  append(conteudo: string, opcoes?: { html: boolean }): Elemento;
}
declare class HTMLRewriter {
  on(seletor: string, handlers: { element(el: Elemento): void }): HTMLRewriter;
  transform(r: Response): Response;
}
declare const caches: { default: Cache };

const SITE = "https://catalagocca.com";
const BUCKETS_PUBLICOS = new Set(["property-images", "hero-banners", "builder-logos"]);
const UM_ANO = 31536000;

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith("/img/")) return await foto(req, url, env, ctx);
      if (url.pathname === "/sitemap.xml") return await sitemap(env, ctx);
      const m = url.pathname.match(/^\/imovel\/([0-9a-f-]{36})\/?$/i);
      if (m && req.method === "GET") return await paginaImovel(req, m[1], env, ctx);
    } catch (e) {
      console.error("worker:", (e as Error).message);
    }
    return env.ASSETS.fetch(req);
  },
};

// ── Fotos ────────────────────────────────────────────────────────────────────
async function foto(req: Request, url: URL, env: Env, ctx: ExecutionContext): Promise<Response> {
  const caminho = url.pathname.slice("/img/".length);
  const bucket = caminho.split("/")[0];
  if (!BUCKETS_PUBLICOS.has(bucket) || caminho.includes("..")) return new Response("Não encontrado", { status: 404 });
  if (req.method !== "GET" && req.method !== "HEAD") return new Response(null, { status: 405 });

  const chave = new Request(`${SITE}/img/${caminho}`);
  const emCache = await caches.default.match(chave);
  if (emCache) return emCache;

  const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/public/${caminho}`);
  if (!r.ok) return new Response("Não encontrado", { status: r.status === 400 ? 404 : r.status });
  // Os nomes dos arquivos são únicos (trocar a foto gera outro nome): pode guardar 1 ano.
  const resp = new Response(r.body, {
    headers: {
      "Content-Type": r.headers.get("Content-Type") || "application/octet-stream",
      "Cache-Control": `public, max-age=${UM_ANO}, immutable`,
      "Access-Control-Allow-Origin": "*",
    },
  });
  ctx.waitUntil(caches.default.put(chave, resp.clone()));
  return resp;
}

/** URL do Supabase Storage → /img/... (mesmo domínio). */
function paraImg(u: string): string | null {
  const m = u.match(/\/storage\/v1\/object\/public\/(.+)$/);
  return m ? `/img/${m[1]}` : null;
}

// ── Dados do Supabase (com cache curto) ──────────────────────────────────────
async function supabaseJson<T>(env: Env, ctx: ExecutionContext, caminho: string, init?: RequestInit): Promise<T | null> {
  const chave = new Request(`${SITE}/__cache/${encodeURIComponent(caminho)}`);
  const emCache = await caches.default.match(chave);
  if (emCache) return emCache.json() as Promise<T>;
  const r = await fetch(`${env.SUPABASE_URL}${caminho}`, {
    ...init,
    headers: { apikey: env.SUPABASE_ANON_KEY, "Content-Type": "application/json" },
  });
  if (!r.ok) return null;
  const texto = await r.text();
  ctx.waitUntil(caches.default.put(chave, new Response(texto, { headers: { "Cache-Control": "public, max-age=300" } })));
  return JSON.parse(texto) as T;
}

interface Publicado {
  title?: string;
  short_description?: string;
  location?: string;
  bedrooms?: number;
  bathrooms?: number;
  floor_area?: number;
  status?: string;
  main_image?: string | null;
  gallery_images?: string[] | null;
}

async function imovel(env: Env, ctx: ExecutionContext, id: string) {
  const linhas = await supabaseJson<Array<{ id: string; published_data: Publicado | null }>>(
    env, ctx, `/rest/v1/properties?id=eq.${id}&select=id,published_data`,
  );
  const pd = linhas?.[0]?.published_data;
  return pd && pd.status === "active" ? pd : null;
}

// ── /imovel/<id>: prévia do link e dados estruturados ────────────────────────
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const limpa = (s?: string | null) => (s || "").replace(/\s+/g, " ").trim();

async function paginaImovel(req: Request, id: string, env: Env, ctx: ExecutionContext): Promise<Response> {
  const [html, pd] = await Promise.all([
    env.ASSETS.fetch(new Request(new URL("/", req.url))),
    imovel(env, ctx, id),
  ]);
  if (!pd) return html;

  const titulo = `${limpa(pd.title)} | Catálogo de Imóveis`;
  const partes = [
    pd.bedrooms ? `${pd.bedrooms} quarto${pd.bedrooms > 1 ? "s" : ""}` : "",
    pd.bathrooms ? `${pd.bathrooms} banheiro${pd.bathrooms > 1 ? "s" : ""}` : "",
    pd.floor_area ? `${pd.floor_area} m²` : "",
  ].filter(Boolean).join(" · ");
  const descricao = limpa(
    [partes, limpa(pd.short_description), "Veja fotos e planta e simule seu financiamento em São Félix do Xingu - PA"]
      .map((t) => t.replace(/[.\s]+$/, "")).filter(Boolean).join(". ") + ".",
  ).slice(0, 300);
  const fotoOriginal = [pd.main_image, ...(pd.gallery_images || [])].find((u) => typeof u === "string" && u.startsWith("http"));
  const img = fotoOriginal ? paraImg(fotoOriginal) : null;
  // 1200x630 em JPEG: formato que o WhatsApp/Facebook mostram grande.
  const imagem = img ? `${SITE}/cdn-cgi/image/width=1200,height=630,fit=cover,quality=80,format=jpeg${img}` : null;
  const pagina = `${SITE}/imovel/${id}`;

  const ld = {
    "@context": "https://schema.org",
    "@type": "SingleFamilyResidence",
    name: limpa(pd.title),
    description: limpa(pd.short_description) || undefined,
    url: pagina,
    image: imagem || undefined,
    numberOfRooms: pd.bedrooms || undefined,
    numberOfBathroomsTotal: pd.bathrooms || undefined,
    floorSize: pd.floor_area ? { "@type": "QuantitativeValue", value: pd.floor_area, unitCode: "MTK" } : undefined,
    address: { "@type": "PostalAddress", addressLocality: "São Félix do Xingu", addressRegion: "PA", addressCountry: "BR" },
  };

  const meta = (seletor: string, valor: string | null) =>
    valor ? { seletor, h: { element: (el: Elemento) => void el.setAttribute("content", valor) } } : null;
  let rw = new HTMLRewriter();
  for (const r of [
    meta('meta[property="og:title"]', titulo),
    meta('meta[name="twitter:title"]', titulo),
    meta('meta[name="description"]', descricao),
    meta('meta[property="og:description"]', descricao),
    meta('meta[name="twitter:description"]', descricao),
    meta('meta[property="og:url"]', pagina),
    meta('meta[property="og:image"]', imagem),
    meta('meta[name="twitter:image"]', imagem),
    meta('meta[property="og:image:alt"]', limpa(pd.title)),
  ]) if (r) rw = rw.on(r.seletor, r.h);
  rw = rw
    .on('link[rel="canonical"]', { element: (el) => void el.setAttribute("href", pagina) })
    .on("head", {
      element: (el) =>
        void el.append(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`, { html: true }),
    });

  const resp = rw.transform(html);
  const h = new Headers(resp.headers);
  h.set("Cache-Control", "public, max-age=0, must-revalidate");
  return new Response(resp.body, { status: resp.status, headers: h });
}

// ── /sitemap.xml ─────────────────────────────────────────────────────────────
async function sitemap(env: Env, ctx: ExecutionContext): Promise<Response> {
  const lista = await supabaseJson<Array<{ id: string }>>(env, ctx, "/rest/v1/rpc/get_catalog_properties", {
    method: "POST",
    body: "{}",
  });
  const urls = ["/", "/simulacao", "/privacidade", ...(lista || []).map((p) => `/imovel/${p.id}`)];
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `  <url><loc>${esc(SITE + u)}</loc></url>`).join("\n") +
    `\n</urlset>\n`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
