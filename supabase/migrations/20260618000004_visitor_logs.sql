-- Table to track public site visits
CREATE TABLE IF NOT EXISTS public.visitor_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  ip text NOT NULL,
  path text DEFAULT '/',
  visited_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS visitor_logs_ip_idx ON public.visitor_logs (ip);
CREATE INDEX IF NOT EXISTS visitor_logs_visited_at_idx ON public.visitor_logs (visited_at DESC);

ALTER TABLE public.visitor_logs ENABLE ROW LEVEL SECURITY;

-- Anonymous visitors can log their own visit
CREATE POLICY "visitor_logs_insert" ON public.visitor_logs
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Only authenticated users (admins) can read logs
CREATE POLICY "visitor_logs_select" ON public.visitor_logs
  FOR SELECT TO authenticated USING (true);

-- Admins can delete (to clear old logs)
CREATE POLICY "visitor_logs_delete" ON public.visitor_logs
  FOR DELETE TO authenticated USING (true);
