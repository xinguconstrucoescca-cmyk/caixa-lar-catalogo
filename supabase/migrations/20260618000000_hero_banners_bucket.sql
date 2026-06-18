-- Create storage bucket for hero banner images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hero-banners',
  'hero-banners',
  true,
  5242880,  -- 5MB limit
  ARRAY['image/jpeg','image/jpg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Allow public read
CREATE POLICY "Public read hero-banners"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'hero-banners');

-- Allow admins to upload
CREATE POLICY "Admins upload hero-banners"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'hero-banners' AND public.has_role(auth.uid(), 'admin'));

-- Allow admins to delete
CREATE POLICY "Admins delete hero-banners"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'hero-banners' AND public.has_role(auth.uid(), 'admin'));
