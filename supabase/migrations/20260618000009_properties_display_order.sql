-- Add display_order column to control fixed catalog order
ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS display_order integer;

-- Initialize order from current created_at ordering so existing sequence is preserved
UPDATE public.properties p
SET display_order = sub.rn
FROM (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at ASC) - 1 AS rn
  FROM public.properties
) sub
WHERE p.id = sub.id;
