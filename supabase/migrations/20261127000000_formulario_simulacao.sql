-- ─────────────────────────────────────────────────────────────────────────────
-- Formulário de Simulação próprio (substitui o form.respondi.app).
--
-- • app_settings['lead_form_config']: JSON com textos, cor, modelos (nome,
--   descrição, imagem), planilha de destino. Editado em /admin/formulario.
-- • get_lead_form_config(): leitura PÚBLICA só do que o formulário precisa
--   (sem o ID da planilha).
-- • Bucket privado lead-comprovantes: comprovantes de renda enviados pelo
--   formulário. Só a Edge Function enviar-lead (service role) grava/lê.
-- Imagens dos modelos ficam no bucket público property-images/formulario/.
-- ─────────────────────────────────────────────────────────────────────────────

INSERT INTO public.app_settings (key, value, published_value)
SELECT 'lead_form_config', cfg::text, cfg::text
FROM (
  SELECT jsonb_build_object(
    'aceitandoRespostas', true,
    'cidade', 'São Félix do Xingu',
    'corPrincipal', '#2979FF',
    'logoUrl', null,
    'boasVindasTitulo', 'Olá! Seja bem-vindo(a) ao nosso formulário de Simulação **CAIXA**. 😊 Antes de começar, tenha em mãos seus documentos principais (RG, CPF e **comprovante de renda**).',
    'boasVindasTexto', E'Preencha tudo com atenção para que possamos te oferecer a melhor simulação possível. Caso tenha dúvidas durante o preenchimento, estamos à disposição para ajudar.\n\nVamos lá?',
    'modeloTexto', E'Se desejar, poderá acessar nosso catálogo online e ver mais informações sobre cada modelo.\n\n**Catálogo de Imóveis: www.ccacaixa.eco.br**',
    'finalTitulo', 'Obrigado(a) por Responder! 🎉',
    'finalTexto', 'Vamos entrar em contato pelo WhatsApp.',
    'fechadoTitulo', 'Opa, este formulário não está recebendo respostas no momento',
    'fechadoTexto', 'Você pode tentar novamente mais tarde, ou entrar em contato com o Correspondente da CAIXA mais próximo.',
    'planilhaId', '1bXes3YwH88bT-D0opQVjsmRiHYK017xy9ZkZmuHAv0c',
    'planilhaAba', 'Clientes',
    'armazenamento', 'supabase',
    'onedriveUsuario', '',
    'onedrivePasta', 'Comprovantes Simulação',
    'onedriveLink', 'organization',
    'modelos', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
               'nome', substring(p.title from '(Modelo\s*\d+)'),
               'descricao', btrim(regexp_replace(p.title, '^.*Modelo\s*\d+\s*[–-]\s*', '')),
               'imagemUrl', p.card_image_urls[1])
             ORDER BY p.display_order NULLS LAST, p.title)
      FROM public.properties p
      WHERE p.title ~ 'Modelo\s*\d+'
    ), '[]'::jsonb)
  ) AS cfg
) s
ON CONFLICT (key) DO NOTHING;

-- Leitura pública (o formulário não exige login). Não expõe planilha nem OneDrive.
CREATE OR REPLACE FUNCTION public.get_lead_form_config()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT (value::jsonb) - 'planilhaId' - 'planilhaAba'
         - 'armazenamento' - 'onedriveUsuario' - 'onedrivePasta' - 'onedriveLink'
  FROM public.app_settings
  WHERE key = 'lead_form_config';
$$;
REVOKE EXECUTE ON FUNCTION public.get_lead_form_config() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_lead_form_config() TO anon, authenticated;

-- Comprovantes de renda (LGPD): bucket PRIVADO, sem políticas para anon/authenticated.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('lead-comprovantes', 'lead-comprovantes', false, 10485760,
        ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
ON CONFLICT (id) DO NOTHING;
