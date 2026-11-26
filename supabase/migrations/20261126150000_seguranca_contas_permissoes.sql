-- ─────────────────────────────────────────────────────────────────────────────
-- Auditoria de segurança (2026-11-26).
--
-- 1) Contas: remove TODAS as contas exceto contato@ccacaixa.eco.br — inclusive
--    admin@caixalar.com.br, criada com senha padrão que estava escrita nas
--    migrações do repositório (qualquer um com acesso ao código entrava como
--    admin). profiles/user_roles caem em cascata.
-- 2) Funções de estatística de visitantes (IP, cidade, tempo de visita) eram
--    chamáveis SEM login via /rest/v1/rpc. Agora só administradores.
-- 3) Políticas que liberavam escrita/leitura a QUALQUER usuário logado em
--    faq_items, blocked_ips e visitor_logs passam a exigir admin.
-- 4) Retenção LGPD: visitor_logs com mais de 180 dias são apagados toda semana.
--
-- Continuam públicos (o site precisa): get_catalog_properties,
-- record_visit_duration, INSERT em visitor_logs, SELECT em blocked_ips/faq.
-- ─────────────────────────────────────────────────────────────────────────────

-- ── 1. Contas ────────────────────────────────────────────────────────────────
DELETE FROM auth.users WHERE lower(email) <> 'contato@ccacaixa.eco.br';

-- ── 2. Funções de estatística: só admin ──────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_top_visitor_ips(p_limit integer DEFAULT 50)
RETURNS TABLE(ip text, total bigint, last_seen timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT vl.ip, COUNT(*) AS total, MAX(vl.visited_at) AS last_seen
  FROM public.visitor_logs vl
  WHERE public.has_role(auth.uid(), 'admin')
  GROUP BY vl.ip
  ORDER BY total DESC, last_seen DESC
  LIMIT p_limit;
$$;

CREATE OR REPLACE FUNCTION public.get_property_visitor_durations(p_property_id uuid, p_limit integer DEFAULT 100)
RETURNS TABLE(ip text, city text, region text, views bigint, total_seconds bigint, last_seen timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT vl.ip, MAX(vl.city), MAX(vl.region), COUNT(*),
         COALESCE(SUM(vl.duration_seconds), 0)::bigint, MAX(vl.visited_at)
  FROM public.visitor_logs vl
  WHERE vl.path = '/imovel/' || p_property_id::text
    AND public.has_role(auth.uid(), 'admin')
  GROUP BY vl.ip
  ORDER BY 5 DESC, 4 DESC
  LIMIT p_limit;
$$;

CREATE OR REPLACE FUNCTION public.get_top_properties(p_limit integer DEFAULT 50)
RETURNS TABLE(property_id uuid, title text, path text, total_views bigint, unique_visitors bigint, avg_seconds numeric, total_seconds bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT
    (substring(vl.path from '^/imovel/(.+)$'))::uuid,
    p.title,
    vl.path,
    COUNT(*),
    COUNT(DISTINCT vl.ip),
    COALESCE(ROUND(AVG(vl.duration_seconds) FILTER (WHERE vl.duration_seconds IS NOT NULL), 0), 0),
    COALESCE(SUM(vl.duration_seconds), 0)::bigint
  FROM public.visitor_logs vl
  LEFT JOIN public.properties p ON p.id = (substring(vl.path from '^/imovel/(.+)$'))::uuid
  WHERE vl.path ~ '^/imovel/[0-9a-fA-F-]{36}$'
    AND public.has_role(auth.uid(), 'admin')
  GROUP BY vl.path, p.title
  ORDER BY 4 DESC, 7 DESC
  LIMIT p_limit;
$$;

REVOKE EXECUTE ON FUNCTION public.get_top_visitor_ips(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_property_visitor_durations(uuid, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.get_top_properties(integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.publish_all_changes() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- ── 3. Políticas: escrita/leitura sensível só para admin ─────────────────────
DROP POLICY IF EXISTS faq_insert ON public.faq_items;
DROP POLICY IF EXISTS faq_update ON public.faq_items;
DROP POLICY IF EXISTS faq_delete ON public.faq_items;
CREATE POLICY faq_insert ON public.faq_items FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY faq_update ON public.faq_items FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY faq_delete ON public.faq_items FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS blocked_ips_insert ON public.blocked_ips;
DROP POLICY IF EXISTS blocked_ips_delete ON public.blocked_ips;
CREATE POLICY blocked_ips_insert ON public.blocked_ips FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY blocked_ips_delete ON public.blocked_ips FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS visitor_logs_select ON public.visitor_logs;
DROP POLICY IF EXISTS visitor_logs_delete ON public.visitor_logs;
CREATE POLICY visitor_logs_select ON public.visitor_logs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY visitor_logs_delete ON public.visitor_logs FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- ── 4. Retenção de visitor_logs (180 dias) ───────────────────────────────────
CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.unschedule('limpa-visitor-logs')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'limpa-visitor-logs');
SELECT cron.schedule(
  'limpa-visitor-logs',
  '0 6 * * 0',
  $$DELETE FROM public.visitor_logs WHERE visited_at < now() - interval '180 days';
    DELETE FROM cron.job_run_details WHERE end_time < now() - interval '30 days';$$
);
