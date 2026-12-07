-- Item 14: respostas do formulário que NÃO entraram na planilha (ou que entraram
-- com algum problema, ex.: OneDrive desconectado). Assim nenhum cliente se perde
-- e o painel admin mostra o alerta. Só admins leem/alteram.
create table if not exists public.lead_falhas (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  tipo text not null default 'erro' check (tipo in ('erro', 'aviso')),
  erro text not null,
  respostas jsonb,
  links text[],
  resolvido boolean not null default false
);
create index if not exists lead_falhas_pendentes_idx on public.lead_falhas (criado_em desc) where not resolvido;
alter table public.lead_falhas enable row level security;

drop policy if exists lead_falhas_admin_select on public.lead_falhas;
create policy lead_falhas_admin_select on public.lead_falhas
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
drop policy if exists lead_falhas_admin_update on public.lead_falhas;
create policy lead_falhas_admin_update on public.lead_falhas
  for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
drop policy if exists lead_falhas_admin_delete on public.lead_falhas;
create policy lead_falhas_admin_delete on public.lead_falhas
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
-- (gravação só pela Edge Function enviar-lead, com a service role)

-- Item 13: backup semanal no OneDrive (Edge Function backup-semanal), agendado
-- com pg_cron + pg_net. O token que autoriza o agendamento fica numa tabela do
-- schema "privado" (fora da API do site); só a service role (a função) o lê.
-- O valor do token é gerado direto no banco, não fica neste arquivo.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;
create table if not exists privado.backup_token (
  id smallint primary key default 1 check (id = 1),
  token text not null default encode(extensions.gen_random_bytes(32), 'hex')
);
insert into privado.backup_token (id) values (1) on conflict (id) do nothing;

create or replace function public.get_backup_token()
returns text
language sql
stable
security definer
set search_path = public
as $$ select token from privado.backup_token where id = 1 $$;
revoke all on function public.get_backup_token() from public, anon, authenticated;
grant execute on function public.get_backup_token() to service_role;

-- Domingo 06:00 UTC = 03:00 em Brasília.
select cron.unschedule('backup-semanal') where exists (select 1 from cron.job where jobname = 'backup-semanal');
select cron.schedule('backup-semanal', '0 6 * * 0', $cron$
  select net.http_post(
    url := 'https://txsxjxtrtceaijpsoony.supabase.co/functions/v1/backup-semanal',
    headers := jsonb_build_object('Content-Type', 'application/json',
                                  'x-backup-token', (select token from privado.backup_token where id = 1)),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000);
$cron$);
