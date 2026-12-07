import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";

/** Cabeçalho: logo (volta ao catálogo) e o acesso à área Admin. */
export function Header() {
  return (
    <header className="header-caixa sticky top-0 z-50 shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center" aria-label="Catálogo de Imóveis — página inicial">
            <Logo size="sm" />
          </Link>

          <nav>
            <Link
              to="/admin/login"
              className="inline-block px-3 py-3 text-primary-foreground/80 hover:text-primary-foreground transition-colors font-medium"
            >
              Admin
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
