import { Link, Outlet } from "react-router-dom";
import { EMPRESA } from "@/lib/empresa";
import { Header } from "./Header";

export function PublicLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Outlet />
      </main>
      <footer className="bg-primary text-primary-foreground py-8 mt-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm font-semibold opacity-90">{EMPRESA.razaoSocial}</p>
          <p className="text-xs opacity-75 mt-1">
            CNPJ {EMPRESA.cnpj} · {EMPRESA.cidade}
          </p>
          <p className="text-xs opacity-75 mt-1">{EMPRESA.selo}</p>
          <p className="text-xs opacity-60 mt-3">
            © {new Date().getFullYear()} {EMPRESA.nome}. Todos os direitos reservados. ·{" "}
            <Link to="/privacidade" className="underline inline-block py-2">
              Política de Privacidade
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
