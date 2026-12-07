-- Item 15: mesmas regras de acesso, mas com auth.uid() calculado uma vez por consulta
-- ("(select auth.uid())"), como o Supabase recomenda (lint auth_rls_initplan).
-- E remove o índice duplicado de app_settings.key (sobra a restrição app_settings_key_key).

alter policy "Admins can insert settings" on public.app_settings
  with check (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "Admins can update settings" on public.app_settings
  using (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "Admins can view settings" on public.app_settings
  using (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "blocked_ips_delete" on public.blocked_ips
  using (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "blocked_ips_insert" on public.blocked_ips
  with check (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "faq_delete" on public.faq_items
  using (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "faq_insert" on public.faq_items
  with check (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "faq_update" on public.faq_items
  using (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "Users can update their own profile" on public.profiles
  using (((select auth.uid()) = user_id));
alter policy "Users can view their own profile" on public.profiles
  using ((((select auth.uid()) IS NOT NULL) AND ((select auth.uid()) = user_id)));
alter policy "Admins can delete properties" on public.properties
  using (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "Admins can insert properties" on public.properties
  with check (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "Admins can update properties" on public.properties
  using (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "Anyone can view active properties" on public.properties
  using (((status = 'active'::text) OR (((select auth.uid()) IS NOT NULL) AND public.has_role((select auth.uid()), 'admin'::app_role))));
alter policy "Only admins can insert roles" on public.user_roles
  with check (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "Users can view their own roles" on public.user_roles
  using (((select auth.uid()) = user_id));
alter policy "visitor_logs_delete" on public.visitor_logs
  using (public.has_role((select auth.uid()), 'admin'::app_role));
alter policy "visitor_logs_select" on public.visitor_logs
  using (public.has_role((select auth.uid()), 'admin'::app_role));
alter table public.app_settings drop constraint if exists app_settings_key_unique;
