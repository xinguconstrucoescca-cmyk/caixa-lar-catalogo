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
    geo = await enrichWithIp2Location(ip);
    if (!geo.city && !geo.country) {
      geo = await enrichWithIpApiCo(ip);
    }
    if (!geo.city && !geo.country) {
      geo = await enrichWithGeoJs(ip);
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

export async function logVisit(path = "/"): Promise<void> {
  try {
    const info = await fetchVisitorInfo();
    const referrer = document.referrer || undefined;
    const language = navigator.language || undefined;
    const userAgent = navigator.userAgent || undefined;
    const timezone = info.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;

    await supabase.from("visitor_logs").insert({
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
  } catch {
    // non-critical
  }
}

// ─── Block check ──────────────────────────────────────────────────────────────

let blockedCache: Set<string> | null = null;
let blockedCacheAt = 0;
const BLOCKED_CACHE_TTL = 5 * 60 * 1000; // 5 min

export async function isIpBlocked(): Promise<boolean> {
  try {
    const info = await fetchVisitorInfo();
    if (info.ip === "unknown") return false;

    const now = Date.now();
    if (!blockedCache || now - blockedCacheAt > BLOCKED_CACHE_TTL) {
      const { data } = await supabase.from("blocked_ips").select("ip");
      blockedCache = new Set((data || []).map((r: { ip: string }) => r.ip));
      blockedCacheAt = now;
    }
    return blockedCache.has(info.ip);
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
