/**
 * Fotos otimizadas pelo Cloudflare (Image Transformations da zona catalagocca.com).
 *
 * As fotos ficam no Supabase Storage; em produção o navegador as pede por
 * /cdn-cgi/image/.../img/<bucket>/<arquivo> (o Worker lê do Supabase e guarda
 * em cache por 1 ano), e o Cloudflare devolve a foto já em WebP/AVIF, na largura
 * certa para a tela, e guarda em cache perto do cliente. Assim:
 *  - o celular baixa ~400–600 px em vez de 1280–1920 px;
 *  - cada foto sai do Supabase uma vez e depois vem do cache do Cloudflare
 *    (protege os 5 GB/mês de tráfego do plano grátis).
 *
 * Só fotos do Supabase do projeto passam por aqui. Fora de
 * catalagocca.com (localhost, prévias *.workers.dev) usa a URL original.
 * Se a transformação falhar (cota, erro), `aoFalhar` troca para a original.
 */
import type { SyntheticEvent } from "react";

const ORIGEM = "https://txsxjxtrtceaijpsoony.supabase.co/storage/v1/object/public/";

function noSiteOficial() {
  return typeof location !== "undefined" && /(^|\.)catalagocca\.com$/.test(location.hostname);
}

export function podeOtimizar(url?: string | null): url is string {
  return !!url && url.startsWith(ORIGEM) && noSiteOficial();
}

/** URL da foto redimensionada (ou a própria URL quando não dá para otimizar). */
export function imgUrl(url: string, largura: number, qualidade = 75): string {
  if (!podeOtimizar(url)) return url;
  // A foto é lida pelo próprio site (/img/..., worker/index.ts) e redimensionada pelo Cloudflare.
  const caminho = url.slice(ORIGEM.length);
  return `/cdn-cgi/image/width=${largura},quality=${qualidade},format=auto,fit=scale-down/img/${caminho}`;
}

/** srcset com algumas larguras; o navegador escolhe pela tela (`sizes`). */
export function imgSrcSet(url: string, larguras: number[], qualidade = 75): string | undefined {
  if (!podeOtimizar(url)) return undefined;
  return larguras.map((w) => `${imgUrl(url, w, qualidade)} ${w}w`).join(", ");
}

/** onError: se a versão otimizada falhar, carrega a original uma única vez. */
export function aoFalhar(original: string) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.dataset.original === "1" || !podeOtimizar(original)) return;
    img.dataset.original = "1";
    img.removeAttribute("srcset");
    img.src = original;
  };
}

/** Atalho para espalhar nas <img>: src, srcSet, sizes e onError. */
export function fotoProps(url: string, larguras: number[], sizes: string, qualidade = 75) {
  const maior = larguras[larguras.length - 1];
  return {
    src: imgUrl(url, maior, qualidade),
    srcSet: imgSrcSet(url, larguras, qualidade),
    sizes: podeOtimizar(url) ? sizes : undefined,
    onError: aoFalhar(url),
  };
}
