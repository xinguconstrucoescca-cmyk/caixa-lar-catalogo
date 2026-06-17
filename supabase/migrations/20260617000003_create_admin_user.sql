-- Migration: create admin user and assign role
-- Run in: Supabase Dashboard > SQL Editor
-- After running, if login still fails reset the password via:
--   Authentication > Users > contato@ccacaixa.eco.br > Reset password

-- 1. Create admin user in auth.users (if not exists)
DO $$
DECLARE
  v_user_id uuid := '056a8df2-8882-44e3-ba60-dcb56cd4fa16';
  v_email text := 'contato@ccacaixa.eco.br';
  v_now timestamptz := now();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_user_id) THEN
    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password,
      email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data,
      aud, role, confirmation_token, recovery_token,
      email_change_token_new, email_change
    ) VALUES (
      v_user_id,
      '00000000-0000-0000-0000-000000000000',
      v_email,
      crypt('CaixaLar@2025', gen_salt('bf')),
      v_now, v_now, v_now,
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{}'::jsonb,
      'authenticated', 'authenticated',
      '', '', '', ''
    );
    RAISE NOTICE 'Created user %', v_email;
  ELSE
    -- Update password in case hash format was wrong before
    UPDATE auth.users
      SET encrypted_password = crypt('CaixaLar@2025', gen_salt('bf')),
          email_confirmed_at = COALESCE(email_confirmed_at, v_now),
          updated_at = v_now
      WHERE id = v_user_id;
    RAISE NOTICE 'Updated user %', v_email;
  END IF;
END $$;

-- 2. Assign admin role (idempotent)
INSERT INTO public.user_roles (user_id, role)
  VALUES ('056a8df2-8882-44e3-ba60-dcb56cd4fa16', 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
