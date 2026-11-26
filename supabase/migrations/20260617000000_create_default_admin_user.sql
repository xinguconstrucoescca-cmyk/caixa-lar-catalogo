-- NEUTRALIZADA (auditoria de segurança 2026-11-26).
--
-- Esta migração criava a conta admin@caixalar.com.br com uma senha padrão
-- escrita aqui em texto. A conta foi removida (migração 20261126150000) e a
-- senha retirada do arquivo. Não recrie contas com senha em migrações:
-- use Authentication → Users → "Add user" no painel do Supabase.
SELECT 1;
