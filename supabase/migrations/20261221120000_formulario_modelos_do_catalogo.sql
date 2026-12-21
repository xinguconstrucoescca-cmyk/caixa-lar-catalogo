-- Modelos do Formulário de Simulação ligados aos imóveis do catálogo.
--  • Criar um imóvel → entra como modelo no formulário (campo "imovelId" no JSON).
--  • Imóvel inativo → o modelo some do formulário (filtro em get_lead_form_config).
--  • Imóvel apagado → o modelo sai da configuração.
-- Modelos sem "imovelId" (criados à mão no admin) continuam sempre visíveis.

-- "Modelo 07 – 3 Quartos" → "Modelo 07" (o nome vai para a planilha).
create or replace function public.nome_modelo_formulario(p_titulo text)
returns text language sql immutable set search_path = public as $$
  select coalesce(
    (regexp_match(coalesce(p_titulo, ''), '^\s*(modelo\s*\d+)', 'i'))[1],
    nullif(btrim(regexp_replace(coalesce(p_titulo, ''), '\s+', ' ', 'g')), ''),
    'Novo modelo');
$$;

-- Grava o mesmo JSON em value e published_value (o formulário lê value).
create or replace function public.gravar_lead_form_config(p_cfg jsonb)
returns void language sql security definer set search_path = public as $$
  update public.app_settings set value = p_cfg::text, published_value = p_cfg::text
  where key = 'lead_form_config';
$$;
revoke all on function public.gravar_lead_form_config(jsonb) from public, anon, authenticated;

create or replace function public.imovel_para_formulario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  cfg jsonb;
  modelos jsonb;
  nome text;
  partes text[];
  i int;
begin
  select value::jsonb into cfg from public.app_settings where key = 'lead_form_config';
  if cfg is null then return null; end if;
  modelos := coalesce(cfg->'modelos', '[]'::jsonb);

  if tg_op = 'DELETE' then
    select coalesce(jsonb_agg(m order by o), '[]'::jsonb) into modelos
    from jsonb_array_elements(modelos) with ordinality as t(m, o)
    where coalesce(m->>'imovelId', '') <> old.id::text;
    perform public.gravar_lead_form_config(jsonb_set(cfg, '{modelos}', modelos));
    return null;
  end if;

  -- INSERT: já ligado? nada a fazer.
  if exists (select 1 from jsonb_array_elements(modelos) m where m->>'imovelId' = new.id::text) then
    return null;
  end if;
  nome := public.nome_modelo_formulario(new.title);

  -- Já existe um modelo (feito à mão) com o mesmo nome: só liga ao imóvel.
  select o - 1 into i from jsonb_array_elements(modelos) with ordinality as t(m, o)
  where lower(btrim(m->>'nome')) = lower(nome) and coalesce(m->>'imovelId', '') = '' limit 1;
  if i is not null then
    modelos := jsonb_set(modelos, array[i::text, 'imovelId'], to_jsonb(new.id::text));
  else
    if coalesce(new.bedrooms, 0) > 0 then
      partes := array_append(partes, new.bedrooms || case when new.bedrooms = 1 then ' Quarto' else ' Quartos' end);
    end if;
    if coalesce(new.bathrooms, 0) > 0 then
      partes := array_append(partes, new.bathrooms || case when new.bathrooms = 1 then ' Banheiro' else ' Banheiros' end);
    end if;
    modelos := modelos || jsonb_build_array(jsonb_build_object(
      'nome', nome,
      'descricao', coalesce(array_to_string(partes, ' '), ''),
      'imagemUrl', null,
      'imovelId', new.id::text));
  end if;
  perform public.gravar_lead_form_config(jsonb_set(cfg, '{modelos}', modelos));
  return null;
end;
$$;
revoke all on function public.imovel_para_formulario() from public, anon, authenticated;

drop trigger if exists imovel_para_formulario on public.properties;
create trigger imovel_para_formulario
  after insert or delete on public.properties
  for each row execute function public.imovel_para_formulario();

-- Leitura pública: tira os campos internos e os modelos de imóveis inativos.
-- Modelo ligado sem foto usa a foto principal do imóvel.
create or replace function public.get_lead_form_config()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_set(
    c - 'planilhaId' - 'planilhaAba' - 'armazenamento' - 'onedriveUsuario' - 'onedrivePasta' - 'onedriveLink',
    '{modelos}',
    coalesce((
      select jsonb_agg(
        case when coalesce(m->>'imagemUrl', '') = '' and p.main_image like 'http%'
             then jsonb_set(m, '{imagemUrl}', to_jsonb(p.main_image)) else m end
        order by o)
      from jsonb_array_elements(coalesce(c->'modelos', '[]'::jsonb)) with ordinality as t(m, o)
      left join public.properties p on p.id::text = m->>'imovelId'
      where coalesce(m->>'imovelId', '') = '' or p.status = 'active'
    ), '[]'::jsonb))
  from (select value::jsonb as c from public.app_settings where key = 'lead_form_config') s;
$$;

-- Liga os modelos já existentes aos imóveis ATIVOS de mesmo nome ("Modelo 01" ↔ "Modelo 01 – ...").
-- Modelo cujo imóvel está inativo fica sem ligação (continua no formulário como estava);
-- o admin pode ligá-lo depois em /admin/formulario.
do $$
declare
  cfg jsonb;
  modelos jsonb;
begin
  select value::jsonb into cfg from public.app_settings where key = 'lead_form_config';
  if cfg is null then return; end if;
  select coalesce(jsonb_agg(
           case when coalesce(m->>'imovelId', '') = '' and p.id is not null
                then m || jsonb_build_object('imovelId', p.id::text) else m end
           order by o), '[]'::jsonb)
    into modelos
  from jsonb_array_elements(coalesce(cfg->'modelos', '[]'::jsonb)) with ordinality as t(m, o)
  left join lateral (
    select pr.id from public.properties pr
    where lower(public.nome_modelo_formulario(pr.title)) = lower(btrim(m->>'nome')) and pr.status = 'active'
    order by pr.created_at limit 1
  ) p on true;
  perform public.gravar_lead_form_config(jsonb_set(cfg, '{modelos}', modelos));
end $$;
