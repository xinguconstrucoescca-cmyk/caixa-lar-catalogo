-- Add index on status for faster listing queries
CREATE INDEX IF NOT EXISTS idx_properties_status ON public.properties(status);

-- Add index on created_at for ordering
CREATE INDEX IF NOT EXISTS idx_properties_created_at ON public.properties(created_at DESC);
