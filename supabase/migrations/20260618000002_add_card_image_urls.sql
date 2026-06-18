-- Add card_image_urls column to store up to 3 images for the card slideshow
ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS card_image_urls TEXT[] DEFAULT '{}';
