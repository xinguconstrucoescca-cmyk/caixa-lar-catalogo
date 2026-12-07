import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";

/**
 * Prévia do link /simulacao no WhatsApp (e Facebook, Telegram...).
 * Esses apps não executam o site: leem só as meta tags do HTML. Como é uma SPA, todas
 * as rotas recebiam o index.html com a prévia do catálogo. Aqui geramos dist/simulacao.html
 * (o mesmo app) com título, descrição e imagem próprios; o Cloudflare serve /simulacao a partir
 * desse arquivo (html_handling padrão dos static assets).
 */
function previaSimulacao(): Plugin {
  const SITE = "https://catalagocca.com";
  // Título da aba sem o nome da empresa; a prévia (og/twitter) continua identificando o correspondente.
  const tituloAba = "Simulação de Financiamento Habitacional";
  const titulo = "Simulação de Financiamento Habitacional | L N Magalhães";
  const descricao = "Simule seu financiamento habitacional em poucos minutos com a L N Magalhães Negócios Financeiros, Correspondente CAIXA AQUI Autorizado em São Félix do Xingu - PA.";
  const imagem = `${SITE}/og-simulacao.jpg`;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return {
    name: "previa-simulacao",
    apply: "build",
    closeBundle() {
      const dist = path.resolve(__dirname, "dist");
      const origem = path.join(dist, "index.html");
      if (!fs.existsSync(origem)) return;
      let html = fs.readFileSync(origem, "utf8");
      const meta = (attr: "name" | "property", chave: string, valor: string) => {
        const re = new RegExp(`<meta\\s+${attr}="${chave.replace(/[:.]/g, "\\$&")}"[^>]*>`, "i");
        const tag = `<meta ${attr}="${chave}" content="${esc(valor)}">`;
        html = re.test(html) ? html.replace(re, tag) : html.replace("</head>", `  ${tag}\n</head>`);
      };
      html = html.replace(/<title>[^<]*<\/title>/i, `<title>${esc(tituloAba)}</title>`);
      meta("name", "description", descricao);
      meta("property", "og:type", "website");
      meta("property", "og:site_name", "L N Magalhães Negócios Financeiros");
      meta("property", "og:locale", "pt_BR");
      meta("property", "og:url", `${SITE}/simulacao`);
      meta("property", "og:title", titulo);
      meta("property", "og:description", descricao);
      meta("property", "og:image", imagem);
      meta("property", "og:image:secure_url", imagem);
      meta("property", "og:image:type", "image/jpeg");
      meta("property", "og:image:width", "1200");
      meta("property", "og:image:height", "630");
      meta("property", "og:image:alt", "L N Magalhães - Simulação de Financiamento Habitacional");
      meta("name", "twitter:card", "summary_large_image");
      meta("name", "twitter:title", titulo);
      meta("name", "twitter:description", descricao);
      meta("name", "twitter:image", imagem);
      // O banner da página inicial não aparece na simulação: não precisa pré-carregar.
      html = html.replace(/\s*<link rel="preload" as="image" href="\/hero-banner-optimized\.webp"[^>]*>/i, "");
      fs.writeFileSync(path.join(dist, "simulacao.html"), html);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), mode === "development" && componentTagger(), previaSimulacao()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "es2020",
    cssCodeSplit: true,
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("react-dom") || id.match(/[\\/]react[\\/]/)) return "react-vendor";
          if (id.includes("react-router")) return "router";
          if (id.includes("@tanstack/react-query")) return "query";
          if (id.includes("@supabase")) return "supabase";
          if (id.includes("@radix-ui")) return "radix";
          if (id.includes("@tiptap") || id.includes("prosemirror")) return "tiptap";
          if (id.includes("recharts") || id.includes("d3-")) return "charts";
          if (id.includes("lucide-react")) return "icons";
          if (id.includes("embla-carousel")) return "carousel";
          if (id.includes("react-day-picker") || id.includes("date-fns")) return "dates";
          if (id.includes("dompurify")) return "sanitize";
          if (id.includes("react-hook-form") || id.includes("@hookform") || id.includes("zod")) return "forms";
        },
      },
    },
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-router-dom",
      "@tanstack/react-query",
      "@supabase/supabase-js",
    ],
  },
}));
