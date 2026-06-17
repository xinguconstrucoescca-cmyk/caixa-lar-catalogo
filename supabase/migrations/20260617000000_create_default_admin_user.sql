-- Create default admin user
-- Credentials: admin@caixalar.com.br / CaixaLar@2025
-- Change the password after first login!

DO $$
DECLARE
  new_user_id UUID;
BEGIN
  -- Only create if user doesn't exist yet
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@caixalar.com.br') THEN
    new_user_id := gen_random_uuid();

    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      role,
      aud,
      confirmation_token,
      recovery_token
    ) VALUES (
      new_user_id,
      '00000000-0000-0000-0000-000000000000',
      'admin@caixalar.com.br',
      crypt('CaixaLar@2025', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider": "email", "providers": ["email"]}',
      '{"name": "Administrador"}',
      false,
      'authenticated',
      'authenticated',
      '',
      ''
    );

    -- Assign admin role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (new_user_id, 'admin');
  ELSE
    -- If user already exists, ensure they have admin role
    SELECT id INTO new_user_id FROM auth.users WHERE email = 'admin@caixalar.com.br';

    INSERT INTO public.user_roles (user_id, role)
    VALUES (new_user_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;
