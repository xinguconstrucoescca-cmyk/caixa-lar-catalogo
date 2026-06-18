import { supabase } from "@/integrations/supabase/client";

let ipCache: string | null = null;

async function getClientIp(): Promise<string> {
  if (ipCache) return ipCache;
  try {
    const res = await fetch("https://api.ipify.org?format=json", { signal: AbortSignal.timeout(4000) });
    const json = await res.json();
    ipCache = json.ip || "unknown";
  } catch {
    ipCache = "unknown";
  }
  return ipCache!;
}

export async function logVisit(path = "/"): Promise<void> {
  try {
    const ip = await getClientIp();
    await supabase.from("visitor_logs").insert({ ip, path });
  } catch {
    // non-critical, never throw
  }
}

export interface IpStat {
  ip: string;
  total: number;
  last_seen: string;
}

export interface VisitRow {
  id: string;
  ip: string;
  path: string;
  visited_at: string;
}

export async function getTopIps(limit = 50): Promise<IpStat[]> {
  const { data, error } = await supabase.rpc("get_top_visitor_ips", { p_limit: limit });
  if (error) {
    console.error("getTopIps error:", error);
    return [];
  }
  return (data || []) as IpStat[];
}

export async function getAllVisits(page = 0, pageSize = 100): Promise<{ rows: VisitRow[]; total: number }> {
  const from = page * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await supabase
    .from("visitor_logs")
    .select("id, ip, path, visited_at", { count: "exact" })
    .order("visited_at", { ascending: false })
    .range(from, to);

  if (error) {
    console.error("getAllVisits error:", error);
    return { rows: [], total: 0 };
  }
  return { rows: (data || []) as VisitRow[], total: count || 0 };
}

export async function clearVisitorLogs(): Promise<boolean> {
  const { error } = await supabase.from("visitor_logs").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  return !error;
}
