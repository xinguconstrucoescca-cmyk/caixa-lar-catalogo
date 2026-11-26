-- NEUTRALIZADA (auditoria de segurança 2026-11-26).
--
-- Esta migração criava/REDEFINIA a senha de contato@ccacaixa.eco.br para uma
-- senha padrão escrita aqui em texto — reexecutá-la voltaria a senha da conta
-- para o valor público. A senha foi retirada; só o papel de admin é mantido
-- (idempotente).
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE lower(email) = 'contato@ccacaixa.eco.br'
ON CONFLICT (user_id, role) DO NOTHING;
