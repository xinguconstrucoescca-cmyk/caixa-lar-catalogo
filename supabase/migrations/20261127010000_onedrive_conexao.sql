-- ─────────────────────────────────────────────────────────────────────────────
-- Conexão do OneDrive (login delegado, app Microsoft próprio do catálogo).
--
-- Um admin clica em "Conectar OneDrive" em /admin/formulario, entra com a conta
-- Microsoft 365 e a Edge Function onedrive-auth guarda aqui o refresh_token.
-- A Edge Function enviar-lead usa essa conexão para salvar os comprovantes.
--
-- RLS ligado e SEM políticas: só o service role (Edge Functions) lê/grava.
-- Nem o admin logado no site consegue ler os tokens pela API.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.integracao_onedrive (
  id            smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  conta         text,
  refresh_token text,
  access_token  text,
  expira_em     timestamptz,
  oauth_state   text,
  state_expira  timestamptz,
  conectado_em  timestamptz,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.integracao_onedrive ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.integracao_onedrive FROM anon, authenticated;

-- Configuração: a conta vem da conexão; o campo de e-mail deixa de ser usado.
UPDATE public.app_settings
SET value = ((value::jsonb) - 'onedriveUsuario')::text,
    published_value = (coalesce(published_value, value)::jsonb - 'onedriveUsuario')::text,
    updated_at = now()
WHERE key = 'lead_form_config';
