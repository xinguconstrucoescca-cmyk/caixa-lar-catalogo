# Caixa Lar Catálogo — Instruções do Projeto

Site público de catálogo de imóveis (ccacaixa.eco.br): React 18 + Vite + Supabase
(projeto `txsxjxtrtceaijpsoony`, plano Free), deploy automático na Vercel.

## Fluxo de deploy (AUTOMÁTICO — não perguntar)

O usuário autorizou de forma permanente: **após concluir as mudanças no branch de
trabalho e verificar o build, abrir um PR para `main` e mesclar automaticamente,
sem pedir confirmação.**

1. Commitar e dar push no branch de trabalho (`claude/*`).
2. Rodar `npm run build` localmente e garantir que passa.
3. Abrir o PR para `main` (via GitHub MCP).
4. **Esperar o check do Vercel ficar `success`** antes de mesclar.
5. Mesclar o PR (merge commit). O merge dispara o deploy de produção.

- Não usar `sleep` em foreground para aguardar o Vercel; re-checar o status do PR.
- Se o check do Vercel falhar, NÃO mesclar — diagnosticar e corrigir antes.

## Notas

- O repositório já tem erros de tipo (`tsc`) e de lint antigos; não introduzir novos.
- **Imagens**: todo upload passa por `src/lib/compressImage.ts` (WebP, até 1920 px).
  O plano Free do Supabase tem 5 GB/mês de tráfego — não enviar imagens sem comprimir.
  O painel admin recomprime automaticamente imagens grandes ao ser aberto
  (`src/services/storageCompressionService.ts`).
