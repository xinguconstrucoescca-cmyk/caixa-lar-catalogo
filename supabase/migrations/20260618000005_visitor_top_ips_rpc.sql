-- RPC: aggregate visitor_logs by IP, return top N sorted by visit count
CREATE OR REPLACE FUNCTION public.get_top_visitor_ips(p_limit integer DEFAULT 50)
RETURNS TABLE (ip text, total bigint, last_seen timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    vl.ip,
    COUNT(*) AS total,
    MAX(vl.visited_at) AS last_seen
  FROM public.visitor_logs vl
  GROUP BY vl.ip
  ORDER BY total DESC, last_seen DESC
  LIMIT p_limit;
$$;

GRANT EXECUTE ON FUNCTION public.get_top_visitor_ips(integer) TO authenticated;
