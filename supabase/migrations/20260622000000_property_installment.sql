-- Valor da parcela inicial, individual por imóvel, com liga/desliga.
ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS installment_value text,
  ADD COLUMN IF NOT EXISTS installment_enabled boolean NOT NULL DEFAULT false;

-- Recria o RPC do catálogo incluindo os campos da parcela, para o card mostrar.
-- Precisa dropar antes porque o tipo de retorno (colunas OUT) mudou.
DROP FUNCTION IF EXISTS public.get_catalog_properties();

CREATE OR REPLACE FUNCTION public.get_catalog_properties()
RETURNS TABLE (
  id uuid,
  title text,
  short_description text,
  location text,
  bedrooms integer,
  bathrooms integer,
  parking_spots integer,
  floor_area numeric,
  price text,
  status text,
  card_images text[],
  installment_value text,
  installment_enabled boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.title,
    p.short_description,
    p.location,
    p.bedrooms,
    p.bathrooms,
    p.parking_spots,
    p.floor_area,
    p.price,
    p.status,
    (
      SELECT COALESCE(array_agg(img), '{}')
      FROM (
        SELECT img FROM unnest(
          CASE
            WHEN array_length(p.card_image_urls, 1) > 0 THEN p.card_image_urls
            ELSE array_remove(array_prepend(p.main_image, p.gallery_images), NULL)
          END
        ) AS img
        WHERE img IS NOT NULL
          AND img <> ''
          AND img NOT LIKE 'data:%'
        LIMIT 3
      ) sub
    ) AS card_images,
    p.installment_value,
    p.installment_enabled
  FROM public.properties p
  WHERE p.status = 'active'
  ORDER BY COALESCE(p.display_order, 999999), p.created_at ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_catalog_properties() TO anon, authenticated;
