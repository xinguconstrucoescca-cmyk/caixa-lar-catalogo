-- Depoimentos de clientes (foto, frase, nome) mostrados na página inicial.
-- Ficam em app_settings (chave 'depoimentos', JSON) e são editados em
-- Admin → Configurações. Aqui só liberamos a chave para os visitantes.
create or replace function public.get_public_settings()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_object_agg(key, coalesce(published_value, value)), '{}'::jsonb)
  from public.app_settings
  where key in ('hero_images', 'builder_logo_url', 'simulation_button_label',
                'simulation_button_url', 'whatsapp_numero', 'depoimentos');
$$;
revoke all on function public.get_public_settings() from public;
grant execute on function public.get_public_settings() to anon, authenticated;
