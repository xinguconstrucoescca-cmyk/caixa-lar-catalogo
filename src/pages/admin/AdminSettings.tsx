import { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Home, LogOut, Eye, Save, ExternalLink, Loader2, Upload, Trash2, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { simulationConfig } from "@/data/properties";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { clearBuilderLogoCache } from "@/services/builderLogoService";

const AdminSettings = () => {
  const [buttonLabel, setButtonLabel] = useState(simulationConfig.defaultLabel);
  const [buttonUrl, setButtonUrl] = useState(simulationConfig.defaultUrl);
  const [builderLogoUrl, setBuilderLogoUrl] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

        const { data: logoData } = await supabase
          .from("app_settings")
          .select("value")
          .eq("key", "builder_logo_url")
          .maybeSingle();

        if (labelData?.value) setButtonLabel(labelData.value);
        if (urlData?.value) setButtonUrl(urlData.value);
        if (logoData?.value) setBuilderLogoUrl(logoData.value);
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

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type (PNG for transparency support)
    if (!file.type.includes('png') && !file.type.includes('webp')) {
      toast({
        title: "Formato inválido",
        description: "Use uma imagem PNG ou WebP com fundo transparente.",
        variant: "destructive",
      });
      return;
    }

    setIsUploadingLogo(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `builder-logo.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('builder-logos')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('builder-logos')
        .getPublicUrl(fileName);

      // Save URL to app_settings
      await supabase
        .from("app_settings")
        .upsert({ key: "builder_logo_url", value: publicUrl }, { onConflict: "key" });

      setBuilderLogoUrl(publicUrl);
      clearBuilderLogoCache();
      
      toast({
        title: "Logo enviado",
        description: "O logo da construtora foi atualizado com sucesso.",
      });
    } catch (err) {
      console.error("Error uploading logo:", err);
      toast({
        title: "Erro ao enviar",
        description: "Não foi possível enviar o logo.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingLogo(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    try {
      // Remove from storage
      await supabase.storage
        .from('builder-logos')
        .remove(['builder-logo.png', 'builder-logo.webp']);

      // Remove from settings
      await supabase
        .from("app_settings")
        .delete()
        .eq("key", "builder_logo_url");

      setBuilderLogoUrl(null);
      clearBuilderLogoCache();
      
      toast({
        title: "Logo removido",
        description: "O logo da construtora foi removido.",
      });
    } catch (err) {
      console.error("Error removing logo:", err);
      toast({
        title: "Erro ao remover",
        description: "Não foi possível remover o logo.",
        variant: "destructive",
      });
    }
  };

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

          {/* Builder Logo Settings */}
          <div className="bg-card rounded-xl p-6 shadow-sm mb-6">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <ImageIcon className="w-5 h-5" />
              Logo da Construtora
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              Adicione o logo da construtora (PNG ou WebP com fundo transparente) para ser exibido sobre as imagens do catálogo.
            </p>

            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-4">
                {builderLogoUrl ? (
                  <div className="space-y-4">
                    <div className="relative w-32 h-32 bg-muted rounded-lg flex items-center justify-center overflow-hidden border-2 border-dashed border-border">
                      <img 
                        src={builderLogoUrl} 
                        alt="Logo da construtora" 
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploadingLogo}
                      >
                        <Upload className="w-4 h-4" />
                        Alterar Logo
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={handleRemoveLogo}
                      >
                        <Trash2 className="w-4 h-4" />
                        Remover
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div 
                    className="w-full h-32 bg-muted rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-border cursor-pointer hover:border-primary transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {isUploadingLogo ? (
                      <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    ) : (
                      <>
                        <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                        <span className="text-sm text-muted-foreground">Clique para enviar o logo</span>
                        <span className="text-xs text-muted-foreground mt-1">PNG ou WebP com fundo transparente</span>
                      </>
                    )}
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/webp"
                  className="hidden"
                  onChange={handleLogoUpload}
                />
              </div>
            )}
          </div>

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
