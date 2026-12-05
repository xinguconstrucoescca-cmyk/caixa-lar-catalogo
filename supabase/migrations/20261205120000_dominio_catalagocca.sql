-- Domínio do site mudou de www.ccacaixa.eco.br para catalagocca.com (Cloudflare).
-- Atualiza o texto do formulário de simulação salvo em app_settings.
UPDATE public.app_settings
SET value           = replace(value, 'www.ccacaixa.eco.br', 'catalagocca.com'),
    published_value = replace(published_value, 'www.ccacaixa.eco.br', 'catalagocca.com')
WHERE key = 'lead_form_config'
  AND (value LIKE '%www.ccacaixa.eco.br%' OR published_value LIKE '%www.ccacaixa.eco.br%');
