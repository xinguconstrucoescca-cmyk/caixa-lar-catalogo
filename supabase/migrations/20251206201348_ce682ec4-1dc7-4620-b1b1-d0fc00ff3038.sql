-- Add unique constraint on the key column in app_settings
ALTER TABLE public.app_settings ADD CONSTRAINT app_settings_key_unique UNIQUE (key);