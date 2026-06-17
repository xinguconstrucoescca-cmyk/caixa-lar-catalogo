-- RPC function to publish all changes in a single database round-trip
-- Replaces the N+1 loop in publishAllChanges() on the client side
CREATE OR REPLACE FUNCTION public.publish_all_changes()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Ensure caller is admin
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  -- Snapshot all property columns into published_data in one statement
  UPDATE public.properties
  SET published_data = jsonb_build_object(
    'title',            title,
    'short_description', short_description,
    'full_description', full_description,
    'location',         location,
    'bedrooms',         bedrooms,
    'bathrooms',        bathrooms,
    'parking_spots',    parking_spots,
    'floor_area',       floor_area,
    'price',            price,
    'status',           status,
    'main_image',       main_image,
    'gallery_images',   gallery_images,
    'floor_plan_image', floor_plan_image,
    'simulation_label', simulation_label,
    'simulation_url',   simulation_url
  );

  -- Publish all settings in one statement
  UPDATE public.app_settings
  SET published_value = value;
END;
$$;
