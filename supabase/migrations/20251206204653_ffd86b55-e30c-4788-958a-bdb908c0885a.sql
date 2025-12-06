-- Explicitly block anonymous users from selecting profiles
-- This ensures that unauthenticated users cannot attempt to query user email addresses
CREATE POLICY "Block anonymous select on profiles"
ON public.profiles
FOR SELECT
TO anon
USING (FALSE);

-- Also block anonymous users from other operations for completeness
CREATE POLICY "Block anonymous insert on profiles"
ON public.profiles
FOR INSERT
TO anon
WITH CHECK (FALSE);

CREATE POLICY "Block anonymous update on profiles"
ON public.profiles
FOR UPDATE
TO anon
USING (FALSE);

CREATE POLICY "Block anonymous delete on profiles"
ON public.profiles
FOR DELETE
TO anon
USING (FALSE);