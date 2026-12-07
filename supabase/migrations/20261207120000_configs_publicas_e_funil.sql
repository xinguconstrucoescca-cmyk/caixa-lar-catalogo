-- 1) Configurações que os VISITANTES podem ler.
-- A tabela app_settings só é legível por admins (RLS), então o banner, o logo da
-- construtora e o WhatsApp não apareciam para quem visita o site. Esta função
-- devolve somente as chaves públicas (nada da planilha/OneDrive).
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
                'simulation_button_url', 'whatsapp_numero');
$$;
revoke all on function public.get_public_settings() from public;
grant execute on function public.get_public_settings() to anon, authenticated;

-- 2) Funil do Formulário de Simulação: em qual pergunta as pessoas param.
-- Guarda só a etapa (id/título da pergunta) e um código aleatório da visita —
-- nenhuma resposta ou dado pessoal.
create table if not exists public.simulacao_funil (
  id bigint generated always as identity primary key,
  sessao uuid not null,
  etapa text not null check (length(etapa) <= 40),
  titulo text check (length(titulo) <= 120),
  posicao smallint not null default 0 check (posicao between 0 and 100),
  criado_em timestamptz not null default now(),
  unique (sessao, etapa)
);
create index if not exists simulacao_funil_criado_em_idx on public.simulacao_funil (criado_em);
alter table public.simulacao_funil enable row level security;
-- Sem políticas: só as funções abaixo leem/gravam.

create or replace function public.registrar_etapa_simulacao(
  p_sessao uuid, p_etapa text, p_titulo text, p_posicao integer
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.simulacao_funil (sessao, etapa, titulo, posicao)
  values (p_sessao, left(p_etapa, 40), left(p_titulo, 120), least(greatest(coalesce(p_posicao, 0), 0), 100))
  on conflict (sessao, etapa) do nothing;
$$;
revoke all on function public.registrar_etapa_simulacao(uuid, text, text, integer) from public;
grant execute on function public.registrar_etapa_simulacao(uuid, text, text, integer) to anon, authenticated;

create or replace function public.get_funil_simulacao(p_dias integer default 30)
returns table (etapa text, titulo text, posicao numeric, sessoes bigint)
language sql
stable
security definer
set search_path = public
as $$
  select f.etapa, max(f.titulo), round(avg(f.posicao), 1), count(distinct f.sessao)
  from public.simulacao_funil f
  where public.has_role(auth.uid(), 'admin')
    and f.criado_em > now() - make_interval(days => greatest(p_dias, 1))
  group by f.etapa
  order by avg(f.posicao), f.etapa;
$$;
revoke all on function public.get_funil_simulacao(integer) from public;
grant execute on function public.get_funil_simulacao(integer) to authenticated;
revoke execute on function public.get_funil_simulacao(integer) from anon;
