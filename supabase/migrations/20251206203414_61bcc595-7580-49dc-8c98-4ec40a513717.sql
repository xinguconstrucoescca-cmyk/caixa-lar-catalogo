-- Add published_data JSONB column to properties to store the last published snapshot
-- The main columns will represent the draft state (what admin sees/edits)
-- published_data stores what the public sees
ALTER TABLE public.properties 
ADD COLUMN published_data jsonb DEFAULT NULL;

-- Add published_value column to app_settings for simulation button config
ALTER TABLE public.app_settings 
ADD COLUMN published_value text DEFAULT NULL;

-- For existing active properties, initialize published_data with current state
-- This ensures existing properties remain visible on public page
UPDATE public.properties 
SET published_data = jsonb_build_object(
  'title', title,
  'short_description', short_description,
  'full_description', full_description,
  'location', location,
  'bedrooms', bedrooms,
  'bathrooms', bathrooms,
  'parking_spots', parking_spots,
  'floor_area', floor_area,
  'price', price,
  'main_image', main_image,
  'gallery_images', gallery_images,
  'floor_plan_image', floor_plan_image,
  'status', status,
  'simulation_label', simulation_label,
  'simulation_url', simulation_url
)
WHERE status = 'active';

-- Initialize published_value for existing app_settings
UPDATE public.app_settings 
SET published_value = value 
WHERE published_value IS NULL;