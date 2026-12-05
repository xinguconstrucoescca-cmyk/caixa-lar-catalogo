# Caixa Lar Catálogo — Instruções do Projeto

Site público de catálogo de imóveis (catalagocca.com; antes ccacaixa.eco.br): React 18 + Vite + Supabase
(projeto `txsxjxtrtceaijpsoony`, plano Free), deploy automático no **Cloudflare Workers** (Workers Builds;
site estático configurado em `wrangler.jsonc`: build `npm run build`, saída `dist`,
rotas em `public/_redirects`, cabeçalhos em `public/_headers`). Instalação com npm
(`package-lock.json`) — não recriar `bun.lockb`. O `vercel.json` ficou só como referência da hospedagem anterior.

## Fluxo de deploy (AUTOMÁTICO — não perguntar)

O usuário autorizou de forma permanente: **após concluir as mudanças no branch de
trabalho e verificar o build, abrir um PR para `main` e mesclar automaticamente,
sem pedir confirmação.**

1. Commitar e dar push no branch de trabalho (`claude/*`).
2. Rodar `npm run build` localmente e garantir que passa.
3. Abrir o PR para `main` (via GitHub MCP).
4. **Esperar o check do Cloudflare (Workers Builds) ficar `success`** antes de mesclar.
5. Mesclar o PR (merge commit). O merge dispara o deploy de produção.

- Não usar `sleep` em foreground para aguardar o deploy; re-checar o status do PR.
- Se o check do Cloudflare (Workers Builds) falhar, NÃO mesclar — diagnosticar e corrigir antes.
- O site NUNCA usa logo/marca da CAIXA como identidade: ele se apresenta como o
  correspondente (`src/lib/empresa.ts`). A conta anterior foi bloqueada por phishing.

## Notas

- O repositório já tem erros de tipo (`tsc`) e de lint antigos; não introduzir novos.
- **Imagens**: todo upload passa por `src/lib/compressImage.ts` (WebP, até 1920 px).
  O plano Free do Supabase tem 5 GB/mês de tráfego — não enviar imagens sem comprimir.
  O painel admin recomprime automaticamente imagens grandes ao ser aberto
  (`src/services/storageCompressionService.ts`).
