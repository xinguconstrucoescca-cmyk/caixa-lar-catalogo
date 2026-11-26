// Supabase Edge Function: geo-lookup
//
// Faz o proxy server-side do ip2location.io. O ip2location NÃO envia cabeçalhos
// CORS, então não pode ser chamado direto do navegador. Aqui chamamos pelo
// servidor (sem restrição de CORS) e devolvemos os dados já com CORS liberado,
// para o front-end usar o ip2location como meio principal de geolocalização.
//
// A chave deve ser configurada como secret do projeto:
//   supabase secrets set IP2LOCATION_KEY=sua_chave
// (Sem a secret a função responde 503 — o front-end usa os provedores reserva.)

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Sem chave padrão no código: a anterior ficou exposta no repositório.
const IP2LOCATION_KEY = Deno.env.get("IP2LOCATION_KEY") ?? "";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // IP vem do body (POST), do query (?ip=) ou, em último caso, do header
    let ip = new URL(req.url).searchParams.get("ip") ?? "";
    if (!ip && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      ip = (body?.ip as string) ?? "";
    }
    if (!ip) {
      ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
    }
    if (!ip) {
      return json({ error: "missing ip" }, 400);
    }
    if (!IP2LOCATION_KEY) {
      return json({ error: "IP2LOCATION_KEY não configurada" }, 503);
    }

    const url =
      `https://api.ip2location.io/?key=${IP2LOCATION_KEY}` +
      `&ip=${encodeURIComponent(ip)}&format=json`;

    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    const d = await res.json();

    if (d.error) {
      return json({ error: d.error.error_message ?? "lookup failed" }, 502);
    }

    return json({
      ip: d.ip ?? ip,
      city: d.city_name ?? null,
      region: d.region_name ?? null,
      country: d.country_name ?? null,
      isp: d.isp ?? d.as ?? null,
      timezone: d.time_zone ?? null,
      is_proxy: d.is_proxy === true || d.is_proxy === "YES",
      zip_code: d.zip_code ?? null,
      latitude: typeof d.latitude === "number" ? d.latitude : null,
      longitude: typeof d.longitude === "number" ? d.longitude : null,
    });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
