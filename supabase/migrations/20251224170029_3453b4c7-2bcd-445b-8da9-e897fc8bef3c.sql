-- Create storage bucket for builder logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('builder-logos', 'builder-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access to builder logos
CREATE POLICY "Public read access to builder logos"
ON storage.objects FOR SELECT
USING (bucket_id = 'builder-logos');

-- Allow authenticated admins to upload logos
CREATE POLICY "Admins can upload builder logos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'builder-logos' 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Allow authenticated admins to update logos
CREATE POLICY "Admins can update builder logos"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'builder-logos' 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Allow authenticated admins to delete logos
CREATE POLICY "Admins can delete builder logos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'builder-logos' 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);