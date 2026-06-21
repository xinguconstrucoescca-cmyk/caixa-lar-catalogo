-- Engajamento por modelo (imóvel): duração da visita + RPCs de agregação
-- O path das páginas de imóvel é '/imovel/<uuid>'.

-- 1) Coluna para armazenar quanto tempo (segundos) o usuário ficou na página
ALTER TABLE public.visitor_logs
  ADD COLUMN IF NOT EXISTS duration_seconds integer;

-- 2) Grava a duração de uma visita específica (chamado pelo visitante anônimo).
--    SECURITY DEFINER permite atualizar via RPC sem abrir UPDATE geral por RLS.
--    Só grava uma vez (duration_seconds IS NULL) e com limites sãos.
CREATE OR REPLACE FUNCTION public.record_visit_duration(p_id uuid, p_seconds integer)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.visitor_logs
  SET duration_seconds = p_seconds
  WHERE id = p_id
    AND duration_seconds IS NULL
    AND p_seconds >= 0
    AND p_seconds < 86400; -- ignora valores absurdos (> 24h)
$$;

GRANT EXECUTE ON FUNCTION public.record_visit_duration(uuid, integer) TO anon, authenticated;

-- 3) Modelos mais acessados, com visualizações, visitantes únicos e tempo
CREATE OR REPLACE FUNCTION public.get_top_properties(p_limit integer DEFAULT 50)
RETURNS TABLE (
  property_id uuid,
  title text,
  path text,
  total_views bigint,
  unique_visitors bigint,
  avg_seconds numeric,
  total_seconds bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (substring(vl.path from '^/imovel/(.+)$'))::uuid AS property_id,
    p.title,
    vl.path,
    COUNT(*) AS total_views,
    COUNT(DISTINCT vl.ip) AS unique_visitors,
    COALESCE(
      ROUND(AVG(vl.duration_seconds) FILTER (WHERE vl.duration_seconds IS NOT NULL), 0),
      0
    ) AS avg_seconds,
    COALESCE(SUM(vl.duration_seconds), 0)::bigint AS total_seconds
  FROM public.visitor_logs vl
  LEFT JOIN public.properties p
    ON p.id = (substring(vl.path from '^/imovel/(.+)$'))::uuid
  WHERE vl.path ~ '^/imovel/[0-9a-fA-F-]{36}$'
  GROUP BY vl.path, p.title
  ORDER BY total_views DESC, total_seconds DESC
  LIMIT p_limit;
$$;

GRANT EXECUTE ON FUNCTION public.get_top_properties(integer) TO authenticated;

-- 4) Tempo que cada usuário (IP) passou em um modelo específico
CREATE OR REPLACE FUNCTION public.get_property_visitor_durations(
  p_property_id uuid,
  p_limit integer DEFAULT 100
)
RETURNS TABLE (
  ip text,
  city text,
  region text,
  views bigint,
  total_seconds bigint,
  last_seen timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    vl.ip,
    MAX(vl.city) AS city,
    MAX(vl.region) AS region,
    COUNT(*) AS views,
    COALESCE(SUM(vl.duration_seconds), 0)::bigint AS total_seconds,
    MAX(vl.visited_at) AS last_seen
  FROM public.visitor_logs vl
  WHERE vl.path = '/imovel/' || p_property_id::text
  GROUP BY vl.ip
  ORDER BY total_seconds DESC, views DESC
  LIMIT p_limit;
$$;

GRANT EXECUTE ON FUNCTION public.get_property_visitor_durations(uuid, integer) TO authenticated;
