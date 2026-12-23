import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { MarcaIcone } from "@/components/MarcaIcone";

/** Links do menu: âncoras das seções da página inicial. */
const LINKS = [
  { href: "/#modelos", rotulo: "Modelos" },
  { href: "/#como-funciona", rotulo: "Como funciona" },
  { href: "/#entrada", rotulo: "Entrada facilitada" },
  { href: "/#duvidas", rotulo: "Dúvidas" },
];

/** Cabeçalho público: marca (volta ao catálogo), menu e o botão de simular. */
export function Header() {
  const [aberto, setAberto] = useState(false);
  const { pathname, hash } = useLocation();

  // Fecha o menu do celular ao navegar.
  useEffect(() => setAberto(false), [pathname, hash]);

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between gap-4 h-16">
          <Link to="/" className="flex items-center gap-2.5 text-foreground" aria-label="Catálogo de Imóveis — página inicial">
            <MarcaIcone />
            <span className="flex flex-col leading-tight">
              <span className="font-display font-bold text-base md:text-lg">Catálogo de Imóveis</span>
              <span className="text-[11px] md:text-xs text-muted-foreground">São Félix do Xingu · PA</span>
            </span>
          </Link>

          <nav aria-label="Principal" className="hidden lg:flex items-center gap-6 text-[15px] font-medium">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className="text-foreground hover:text-primary transition-colors py-2">
                {l.rotulo}
              </a>
            ))}
            <a
              href="/simulacao"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-primary text-primary-foreground rounded-full px-5 py-2.5 font-semibold hover:bg-marca-verde-escuro transition-colors"
            >
              Simular financiamento
            </a>
          </nav>

          <button
            type="button"
            className="lg:hidden w-11 h-11 rounded-xl bg-card flex items-center justify-center shadow-sm"
            aria-label={aberto ? "Fechar menu" : "Abrir menu"}
            aria-expanded={aberto}
            aria-controls="menu-celular"
            onClick={() => setAberto((v) => !v)}
          >
            {aberto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {aberto && (
        <nav id="menu-celular" aria-label="Principal" className="lg:hidden border-t border-border bg-background">
          <div className="container mx-auto px-4 py-2 flex flex-col">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setAberto(false)}
                className="py-3 text-base font-medium text-foreground border-b border-border last:border-b-0"
              >
                {l.rotulo}
              </a>
            ))}
            <a
              href="/simulacao"
              target="_blank"
              rel="noopener noreferrer"
              className="my-3 text-center bg-accent text-accent-foreground rounded-xl py-3 font-bold"
            >
              Simular financiamento
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
