import { supabase } from "@/integrations/supabase/client";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface VisitorInfo {
  ip: string;
  city?: string;
  region?: string;
  country?: string;
  isp?: string;
  timezone?: string;
  is_proxy?: boolean;
  zip_code?: string;
  latitude?: number;
  longitude?: number;
}

export interface IpStat {
  ip: string;
  total: number;
  last_seen: string;
  city?: string;
  region?: string;
  country?: string;
}

export interface VisitRow {
  id: string;
  ip: string;
  path: string;
  visited_at: string;
  device_type?: string;
  language?: string;
  referrer?: string;
  timezone?: string;
  city?: string;
  region?: string;
  country?: string;
  isp?: string;
  is_proxy?: boolean;
  zip_code?: string;
  latitude?: number;
  longitude?: number;
}

export interface BlockedIp {
  id: string;
  ip: string;
  reason?: string;
  blocked_at: string;
}

// ─── Geo / IP detection ──────────────────────────────────────────────────────
// ip2location is the PRIMARY source. It returns no CORS headers, so it can't be
// called directly from the browser — we proxy it through the "geo-lookup" Supabase
// Edge Function (server-side, full data incl. is_proxy/zip). If the proxy is
// unavailable, we degrade to CORS-enabled providers.
//
// Strategy: 1) ipify           → real IP (CORS *, very reliable)
//           2) geo-lookup (fn) → ip2location via server proxy — PRIMARY
//           3) ipapi.co        → CORS fallback (city/region)
//           4) get.geojs.io    → CORS fallback (country/isp/timezone)
//           Result: IP is always real; geo degrades gracefully.

let visitorCache: VisitorInfo | null = null;

async function getIpOnly(): Promise<string> {
  try {
    const res = await fetch("https://api.ipify.org?format=json", {
      signal: AbortSignal.timeout(4000),
    });
    const d = await res.json();
    return d.ip || "unknown";
  } catch {
    return "unknown";
  }
}

// PRIMARY: ip2location.io proxied server-side via Supabase Edge Function.
async function enrichWithIp2Location(ip: string): Promise<Partial<VisitorInfo>> {
  try {
    const invoke = supabase.functions.invoke("geo-lookup", { body: { ip } });
    // Guard against a hanging function call (it gates the catalog render).
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000));
    const result = await Promise.race([invoke, timeout]);
    if (!result) return {};

    const { data, error } = result as { data: Record<string, unknown> | null; error: unknown };
    if (error || !data || (data as { error?: unknown }).error) return {};

    return {
      city: (data.city as string) || undefined,
      region: (data.region as string) || undefined,
      country: (data.country as string) || undefined,
      isp: (data.isp as string) || undefined,
      timezone: (data.timezone as string) || undefined,
      is_proxy: data.is_proxy === true,
      zip_code: (data.zip_code as string) || undefined,
      latitude: typeof data.latitude === "number" ? (data.latitude as number) : undefined,
      longitude: typeof data.longitude === "number" ? (data.longitude as number) : undefined,
    };
  } catch {
    return {};
  }
}

async function enrichWithGeoJs(ip: string): Promise<Partial<VisitorInfo>> {
  try {
    const res = await fetch(`https://get.geojs.io/v1/ip/geo/${ip}.json`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return {};
    const d = await res.json();
    return {
      city: d.city || undefined,
      region: d.region || undefined,
      country: d.country || undefined,
      isp: d.organization_name || d.organization || undefined,
      timezone: d.timezone || undefined,
      latitude: d.latitude ? Number(d.latitude) : undefined,
      longitude: d.longitude ? Number(d.longitude) : undefined,
    };
  } catch {
    return {};
  }
}

async function enrichWithIpApiCo(ip: string): Promise<Partial<VisitorInfo>> {
  try {
    const res = await fetch(`https://ipapi.co/${ip}/json/`, {
      signal: AbortSignal.timeout(5000),
    });
    const d = await res.json();
    if (d.error) return {};
    return {
      city: d.city || undefined,
      region: d.region || undefined,
      country: d.country_name || undefined,
      isp: d.org || undefined,
      timezone: d.timezone || undefined,
    };
  } catch {
    return {};
  }
}

async function fetchVisitorInfo(): Promise<VisitorInfo> {
  if (visitorCache) return visitorCache;

  // Step 1: get real IP (fast, reliable)
  const ip = await getIpOnly();

  // Step 2: enrich with geo — ip2location (proxy) first, then CORS fallbacks
  let geo: Partial<VisitorInfo> = {};
  if (ip !== "unknown") {
    // A Edge Function geo-lookup (ip2location) não está publicada no projeto:
    // chamá-la a cada visita só gerava uma requisição com erro. Só é usada
    // quando VITE_GEO_LOOKUP_ENABLED=true (depois de publicar a função).
    if (import.meta.env.VITE_GEO_LOOKUP_ENABLED === "true") {
      geo = await enrichWithIp2Location(ip);
    }
    // geojs primeiro: sem limite de consultas e já traz latitude/longitude.
    // O ipapi.co (plano grátis) responde 429 com frequência; fica só de reserva.
    if (!geo.city && !geo.country) {
      geo = await enrichWithGeoJs(ip);
    }
    if (!geo.city && !geo.country) {
      geo = await enrichWithIpApiCo(ip);
    }
  }

  visitorCache = { ip, ...geo };
  return visitorCache;
}

function getDeviceType(): string {
  const w = window.innerWidth;
  if (w < 768) return "mobile";
  if (w < 1024) return "tablet";
  return "desktop";
}

// ─── Log visit ────────────────────────────────────────────────────────────────

// Returns the inserted visit id (generated client-side) so the caller can later
// record how long the visitor stayed on the page (see recordVisitDuration).
export async function logVisit(path = "/"): Promise<string | null> {
  try {
    const info = await fetchVisitorInfo();
    const referrer = document.referrer || undefined;
    const language = navigator.language || undefined;
    const userAgent = navigator.userAgent || undefined;
    const timezone = info.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
    const id = crypto.randomUUID();

    const { error } = await supabase.from("visitor_logs").insert({
      id,
      ip: info.ip,
      path,
      device_type: getDeviceType(),
      language,
      referrer: referrer?.slice(0, 500),
      timezone,
      user_agent: userAgent?.slice(0, 500),
      city: info.city,
      region: info.region,
      country: info.country,
      isp: info.isp,
      is_proxy: info.is_proxy ?? false,
      zip_code: info.zip_code,
      latitude: info.latitude,
      longitude: info.longitude,
    });
    return error ? null : id;
  } catch {
    // non-critical
    return null;
  }
}

// ─── Block check ──────────────────────────────────────────────────────────────

let blockedCache: { ip: string; bloqueado: boolean; em: number } | null = null;
const BLOCKED_CACHE_TTL = 5 * 60 * 1000; // 5 min

// Pergunta ao banco só sobre o próprio IP: a lista de bloqueados não é pública.
export async function isIpBlocked(): Promise<boolean> {
  try {
    const info = await fetchVisitorInfo();
    if (info.ip === "unknown") return false;

    const now = Date.now();
    if (!blockedCache || blockedCache.ip !== info.ip || now - blockedCache.em > BLOCKED_CACHE_TTL) {
      const { data, error } = await supabase.rpc("ip_bloqueado", { p_ip: info.ip });
      if (error) return false;
      blockedCache = { ip: info.ip, bloqueado: data === true, em: now };
    }
    return blockedCache.bloqueado;
  } catch {
    return false;
  }
}

// ─── Admin: Top IPs ───────────────────────────────────────────────────────────

export async function getTopIps(limit = 50): Promise<IpStat[]> {
  const { data, error } = await supabase.rpc("get_top_visitor_ips", { p_limit: limit });
  if (error) { console.error("getTopIps:", error); return []; }
  return (data || []) as IpStat[];
}

// ─── Admin: All visits ────────────────────────────────────────────────────────

export async function getAllVisits(
  page = 0,
  pageSize = 100
): Promise<{ rows: VisitRow[]; total: number }> {
  const from = page * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await supabase
    .from("visitor_logs")
    .select("id, ip, path, visited_at, device_type, language, referrer, timezone, city, region, country, isp, is_proxy, zip_code, latitude, longitude", { count: "exact" })
    .order("visited_at", { ascending: false })
    .range(from, to);

  if (error) { console.error("getAllVisits:", error); return { rows: [], total: 0 }; }
  return { rows: (data || []) as VisitRow[], total: count || 0 };
}

// ─── Admin: Clear logs ────────────────────────────────────────────────────────

export async function clearVisitorLogs(): Promise<boolean> {
  const { error } = await supabase
    .from("visitor_logs")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  return !error;
}

// ─── Admin: Blocked IPs ───────────────────────────────────────────────────────

export async function getBlockedIps(): Promise<BlockedIp[]> {
  const { data, error } = await supabase
    .from("blocked_ips")
    .select("id, ip, reason, blocked_at")
    .order("blocked_at", { ascending: false });
  if (error) { console.error("getBlockedIps:", error); return []; }
  return (data || []) as BlockedIp[];
}

export async function blockIp(ip: string, reason?: string): Promise<boolean> {
  blockedCache = null; // invalidate cache
  const { error } = await supabase.from("blocked_ips").insert({ ip, reason: reason || null });
  return !error;
}

export async function unblockIp(id: string): Promise<boolean> {
  blockedCache = null;
  const { error } = await supabase.from("blocked_ips").delete().eq("id", id);
  return !error;
}

// ─── Engajamento por modelo (imóvel) ──────────────────────────────────────────

export interface PropertyStat {
  property_id: string;
  title: string | null;
  path: string;
  total_views: number;
  unique_visitors: number;
  avg_seconds: number;
  total_seconds: number;
}

export interface PropertyVisitorStat {
  ip: string;
  city?: string;
  region?: string;
  views: number;
  total_seconds: number;
  last_seen: string;
}

// Grava quanto tempo (segundos) o visitante ficou na página do imóvel.
export async function recordVisitDuration(id: string, seconds: number): Promise<void> {
  if (!id || seconds <= 0) return;
  try {
    await supabase.rpc("record_visit_duration", {
      p_id: id,
      p_seconds: Math.round(seconds),
    });
  } catch {
    // non-critical
  }
}

// Modelos mais acessados (views, visitantes únicos, tempo médio e total).
export async function getTopProperties(limit = 50): Promise<PropertyStat[]> {
  const { data, error } = await supabase.rpc("get_top_properties", { p_limit: limit });
  if (error) { console.error("getTopProperties:", error); return []; }
  const rows = (data || []) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    property_id: String(r.property_id),
    title: (r.title as string) ?? null,
    path: String(r.path),
    total_views: Number(r.total_views) || 0,
    unique_visitors: Number(r.unique_visitors) || 0,
    avg_seconds: Number(r.avg_seconds) || 0,
    total_seconds: Number(r.total_seconds) || 0,
  }));
}

// Tempo que cada usuário (IP) passou em um modelo específico.
export async function getPropertyVisitorDurations(
  propertyId: string,
  limit = 100
): Promise<PropertyVisitorStat[]> {
  const { data, error } = await supabase.rpc("get_property_visitor_durations", {
    p_property_id: propertyId,
    p_limit: limit,
  });
  if (error) { console.error("getPropertyVisitorDurations:", error); return []; }
  const rows = (data || []) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    ip: String(r.ip),
    city: (r.city as string) || undefined,
    region: (r.region as string) || undefined,
    views: Number(r.views) || 0,
    total_seconds: Number(r.total_seconds) || 0,
    last_seen: String(r.last_seen),
  }));
}
