import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="header-caixa sticky top-0 z-50 shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center">
            <Logo size="sm" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            <Link
              to="/"
              className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-medium"
            >
              Catálogo
            </Link>
            <Link
              to="/simulacao"
              className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-medium cursor-pointer"
            >
              Simular financiamento
            </Link>
            <Link
              to="/admin/login"
              className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-medium cursor-pointer"
            >
              Admin
            </Link>
          </nav>

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-primary-foreground hover:bg-primary-foreground/10"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </Button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <nav className="md:hidden py-4 border-t border-primary-foreground/20">
            <div className="flex flex-col gap-3">
              <Link
                to="/"
                className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-medium py-3"
                onClick={() => setMobileMenuOpen(false)}
              >
                Catálogo
              </Link>
              <Link
                to="/simulacao"
                className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-medium py-3 block cursor-pointer"
                onClick={() => setMobileMenuOpen(false)}
              >
                Simular financiamento
              </Link>
              <Link
                to="/admin/login"
                className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-medium py-3 block cursor-pointer"
                onClick={() => setMobileMenuOpen(false)}
              >
                Área Admin
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
