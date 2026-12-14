-- A lista de IPs bloqueados deixa de ser pública: o site só pergunta
-- "este IP está bloqueado?" (sim/não) e só o admin vê a lista completa.
create or replace function public.ip_bloqueado(p_ip text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.blocked_ips where ip = left(p_ip, 64));
$$;
revoke all on function public.ip_bloqueado(text) from public;
grant execute on function public.ip_bloqueado(text) to anon, authenticated;

drop policy if exists blocked_ips_select_admin on public.blocked_ips;
create policy blocked_ips_select_admin on public.blocked_ips
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

drop policy if exists blocked_ips_select_anon on public.blocked_ips;
