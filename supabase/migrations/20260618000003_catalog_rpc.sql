-- RPC to fetch catalog listing WITHOUT base64 image payloads.
-- Base64 images (stored as 'data:...' strings) can be several MB each and
-- cause slow loads / timeouts on mobile. This function strips them server-side
-- so only small URL strings cross the network.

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
  card_images text[]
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
        -- prefer admin-selected card images, fall back to main + gallery
        SELECT img FROM unnest(
          CASE
            WHEN array_length(p.card_image_urls, 1) > 0 THEN p.card_image_urls
            ELSE array_remove(array_prepend(p.main_image, p.gallery_images), NULL)
          END
        ) AS img
        -- only keep real URLs, drop base64 and empty values
        WHERE img IS NOT NULL
          AND img <> ''
          AND img NOT LIKE 'data:%'
        LIMIT 3
      ) sub
    ) AS card_images
  FROM public.properties p
  WHERE p.status = 'active';
$$;

-- Allow anonymous + authenticated to call it
GRANT EXECUTE ON FUNCTION public.get_catalog_properties() TO anon, authenticated;
