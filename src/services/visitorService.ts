import { supabase } from "@/integrations/supabase/client";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface VisitorInfo {
  ip: string;
  city?: string;
  region?: string;
  country?: string;
  isp?: string;
  timezone?: string;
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
}

export interface BlockedIp {
  id: string;
  ip: string;
  reason?: string;
  blocked_at: string;
}

// ─── Geo / IP detection ───────────────────────────────────────────────────────

let visitorCache: VisitorInfo | null = null;

async function fetchVisitorInfo(): Promise<VisitorInfo> {
  if (visitorCache) return visitorCache;
  try {
    const res = await fetch("https://ipapi.co/json/", { signal: AbortSignal.timeout(5000) });
    const d = await res.json();
    visitorCache = {
      ip: d.ip || "unknown",
      city: d.city || undefined,
      region: d.region || undefined,
      country: d.country_name || undefined,
      isp: d.org || undefined,
      timezone: d.timezone || undefined,
    };
  } catch {
    visitorCache = { ip: "unknown" };
  }
  return visitorCache!;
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
    .select("id, ip, path, visited_at, device_type, language, referrer, timezone, city, region, country, isp", { count: "exact" })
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
