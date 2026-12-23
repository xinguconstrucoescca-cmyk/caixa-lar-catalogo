import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { EMPRESA } from "@/lib/empresa";
import { Header } from "./Header";

/** Ao trocar de página, abre no topo (ou na seção do #âncora, ex.: /#modelos). */
function RolagemAoNavegar() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const alvo = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (alvo) {
        alvo.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-background">
      <RolagemAoNavegar />
      <Header />
      <main>
        <Outlet />
      </main>
      <footer className="bg-marca-noite text-[#C9D3CB] py-10">
        <div className="container mx-auto px-4 flex flex-col md:flex-row md:items-start md:justify-between gap-6 text-sm leading-relaxed">
          <div>
            <p className="font-display font-bold text-white">{EMPRESA.nome}</p>
            <p>
              CNPJ {EMPRESA.cnpj} · {EMPRESA.cidade}
            </p>
            <p>{EMPRESA.selo}</p>
            <p className="text-xs mt-3 opacity-80">
              © {new Date().getFullYear()} {EMPRESA.nome}. Todos os direitos reservados.
            </p>
          </div>
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6">
            <Link to="/privacidade" className="underline py-2">
              Política de Privacidade
            </Link>
            <Link to="/admin/login" className="underline py-2">
              Área do administrador
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
