import { Outlet } from "react-router-dom";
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
          <p className="text-sm opacity-80">
            © {new Date().getFullYear()} Correspondente CAIXA AQUI. Todos os direitos reservados.
          </p>
          <p className="text-xs opacity-60 mt-2">
            A maior parceira da habitação do Brasil.
          </p>
        </div>
      </footer>
    </div>
  );
}
