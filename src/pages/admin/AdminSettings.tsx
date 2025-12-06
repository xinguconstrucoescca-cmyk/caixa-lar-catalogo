import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Home, LogOut, Eye, Save, ExternalLink, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { simulationConfig } from "@/data/properties";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

const AdminSettings = () => {
  const [buttonLabel, setButtonLabel] = useState(simulationConfig.defaultLabel);
  const [buttonUrl, setButtonUrl] = useState(simulationConfig.defaultUrl);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isAdmin, isLoading: authLoading, signOut } = useAuth();

  // Check authentication
  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        navigate("/admin/login");
      } else if (!isAdmin) {
        toast({
          title: "Acesso negado",
          description: "Você não tem permissão para acessar esta área.",
          variant: "destructive",
        });
        navigate("/");
      }
    }
  }, [user, isAdmin, authLoading, navigate, toast]);

  // Load settings from database
  useEffect(() => {
    const fetchSettings = async () => {
      if (!user || !isAdmin) return;
      
      try {
        const { data: labelData } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "simulation_button_label")
          .maybeSingle();

        const { data: urlData } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "simulation_button_url")
          .maybeSingle();

        if (labelData?.value) setButtonLabel(labelData.value);
        if (urlData?.value) setButtonUrl(urlData.value);
      } catch (err) {
        console.error("Error fetching settings:", err);
      } finally {
        setIsLoading(false);
      }
    };

    if (user && isAdmin) {
      fetchSettings();
    }
  }, [user, isAdmin]);

  const handleLogout = async () => {
    await signOut();
    toast({
      title: "Logout realizado",
      description: "Você saiu do painel administrativo.",
    });
    navigate("/admin/login");
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Upsert simulation button label
      await supabase
        .from("app_settings")
        .upsert({ key: "simulation_button_label", value: buttonLabel }, { onConflict: "key" });

      // Upsert simulation button URL
      await supabase
        .from("app_settings")
        .upsert({ key: "simulation_button_url", value: buttonUrl }, { onConflict: "key" });

      toast({
        title: "Rascunho salvo",
        description: "As alterações foram salvas. Clique em 'Publicar' no painel de imóveis para aplicar ao site.",
      });
    } catch (err) {
      console.error("Error saving settings:", err);
      toast({
        title: "Erro ao salvar",
        description: "Não foi possível salvar as configurações.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (authLoading || (!user && !authLoading)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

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
            <Link
              to="/admin/profile"
              className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent"
            >
              Minha Conta
            </Link>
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

            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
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
                    {isSaving ? "Salvando..." : "Salvar Rascunho"}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    As alterações só aparecerão no site após clicar em "Publicar" no painel de imóveis.
                  </p>
                </div>
              </div>
            )}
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
