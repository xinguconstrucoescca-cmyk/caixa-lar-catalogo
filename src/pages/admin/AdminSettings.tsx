import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Home, LogOut, Eye, Save, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { simulationConfig } from "@/data/properties";
import { useToast } from "@/hooks/use-toast";

const AdminSettings = () => {
  const [buttonLabel, setButtonLabel] = useState(simulationConfig.defaultLabel);
  const [buttonUrl, setButtonUrl] = useState(simulationConfig.defaultUrl);
  const [isSaving, setIsSaving] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const isAuthenticated = localStorage.getItem("admin_authenticated");
    if (!isAuthenticated) {
      navigate("/admin/login");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("admin_authenticated");
    toast({
      title: "Logout realizado",
      description: "Você saiu do painel administrativo.",
    });
    navigate("/admin/login");
  };

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      toast({
        title: "Configurações salvas",
        description: "As alterações foram aplicadas com sucesso.",
      });
      setIsSaving(false);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="header-caixa">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
                <Home className="w-6 h-6 text-accent-foreground" />
              </div>
              <div>
                <span className="font-bold text-lg">Admin</span>
                <span className="text-xs opacity-80 block">Painel de Controle</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link to="/" target="_blank">
                <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                  <Eye className="w-4 h-4" />
                  <span className="hidden md:inline ml-2">Ver Site</span>
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                className="text-primary-foreground hover:bg-primary-foreground/10"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline ml-2">Sair</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-card border-b">
        <div className="container mx-auto px-4">
          <nav className="flex gap-1 overflow-x-auto">
            <Link
              to="/admin"
              className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent"
            >
              Imóveis
            </Link>
            <button className="px-4 py-3 text-sm font-medium border-b-2 border-primary text-primary">
              Configurações
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold mb-6">Configurações</h1>

          {/* Simulation Button Settings */}
          <div className="bg-card rounded-xl p-6 shadow-sm">
            <h2 className="text-lg font-bold mb-4">Botão de Simulação</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Configure o texto e o link padrão do botão "Simular Financiamento" exibido nas páginas de imóveis.
            </p>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="buttonLabel">Texto do Botão</Label>
                <Input
                  id="buttonLabel"
                  value={buttonLabel}
                  onChange={(e) => setButtonLabel(e.target.value)}
                  placeholder="Ex: Simular Financiamento"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="buttonUrl">URL de Destino</Label>
                <Input
                  id="buttonUrl"
                  value={buttonUrl}
                  onChange={(e) => setButtonUrl(e.target.value)}
                  placeholder="https://..."
                />
                <p className="text-xs text-muted-foreground">
                  Link para onde o usuário será redirecionado ao clicar no botão.
                </p>
              </div>

              {/* Preview */}
              <div className="pt-4 border-t">
                <p className="text-sm font-medium mb-3">Pré-visualização:</p>
                <a
                  href={buttonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2"
                >
                  <Button variant="accent">
                    {buttonLabel || "Simular Financiamento"}
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </a>
              </div>

              <div className="pt-4">
                <Button onClick={handleSave} disabled={isSaving} className="w-full sm:w-auto">
                  <Save className="w-4 h-4" />
                  {isSaving ? "Salvando..." : "Salvar Alterações"}
                </Button>
              </div>
            </div>
          </div>

          {/* Info Card */}
          <div className="bg-muted rounded-xl p-6 mt-6">
            <h3 className="font-medium mb-2">Configuração por Imóvel</h3>
            <p className="text-sm text-muted-foreground">
              Você também pode definir um texto e link personalizados para cada imóvel individualmente na página de edição do imóvel. Quando não configurado, o imóvel usará estas configurações padrão.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminSettings;
