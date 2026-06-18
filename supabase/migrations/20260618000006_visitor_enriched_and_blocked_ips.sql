-- Add enriched columns to visitor_logs
ALTER TABLE public.visitor_logs
  ADD COLUMN IF NOT EXISTS device_type text,
  ADD COLUMN IF NOT EXISTS language text,
  ADD COLUMN IF NOT EXISTS referrer text,
  ADD COLUMN IF NOT EXISTS timezone text,
  ADD COLUMN IF NOT EXISTS user_agent text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS region text,
  ADD COLUMN IF NOT EXISTS country text,
  ADD COLUMN IF NOT EXISTS isp text;

-- Table for blocked IPs (admin-managed)
CREATE TABLE IF NOT EXISTS public.blocked_ips (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  ip text NOT NULL UNIQUE,
  reason text,
  blocked_at timestamptz DEFAULT now()
);

ALTER TABLE public.blocked_ips ENABLE ROW LEVEL SECURITY;

-- Anonymous users can read blocked list (to self-check and show blocked page)
CREATE POLICY "blocked_ips_select_anon" ON public.blocked_ips
  FOR SELECT TO anon, authenticated USING (true);

-- Only authenticated (admin) can insert/delete
CREATE POLICY "blocked_ips_insert" ON public.blocked_ips
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "blocked_ips_delete" ON public.blocked_ips
  FOR DELETE TO authenticated USING (true);
