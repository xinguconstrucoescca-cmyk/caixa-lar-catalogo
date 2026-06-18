-- Extra columns for ip2location.io enriched data
ALTER TABLE public.visitor_logs
  ADD COLUMN IF NOT EXISTS is_proxy boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS zip_code text,
  ADD COLUMN IF NOT EXISTS latitude numeric(10,6),
  ADD COLUMN IF NOT EXISTS longitude numeric(10,6);
