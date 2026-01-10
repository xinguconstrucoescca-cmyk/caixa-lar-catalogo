-- Drop existing policies if they exist and recreate
DROP POLICY IF EXISTS "Builder logos are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload builder logos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update builder logos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete builder logos" ON storage.objects;

-- Allow public read access to builder logos
CREATE POLICY "Builder logos are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'builder-logos');

-- Allow authenticated admins to upload/update builder logos
CREATE POLICY "Admins can upload builder logos"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'builder-logos' 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
);

-- Allow authenticated admins to update builder logos
CREATE POLICY "Admins can update builder logos"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'builder-logos' 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
);

-- Allow authenticated admins to delete builder logos
CREATE POLICY "Admins can delete builder logos"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'builder-logos' 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
);