import { useEffect, useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Home, LogOut, Eye, Save, ExternalLink, Loader2, Upload, Trash2, ImageIcon, Images, Plus, MessageSquareQuote } from "lucide-react";
import FaqManager from "@/components/admin/FaqManager";
import DepoimentosManager from "@/components/admin/DepoimentosManager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { simulationConfig } from "@/data/properties";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { compressImageFile } from "@/lib/compressImage";
import { supabase } from "@/integrations/supabase/client";
import { numeroWhatsApp } from "@/services/publicSettingsService";
import { clearBuilderLogoCache } from "@/services/builderLogoService";
import { publishAllChanges } from "@/services/publishService";

const AdminSettings = () => {
  const [buttonLabel, setButtonLabel] = useState(simulationConfig.defaultLabel);
  const [buttonUrl, setButtonUrl] = useState(simulationConfig.defaultUrl);
  const [builderLogoUrl, setBuilderLogoUrl] = useState<string | null>(null);
  const [whatsapp, setWhatsapp] = useState("");
  const [heroImages, setHeroImages] = useState<string[]>([]);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const heroInputRef = useRef<HTMLInputElement>(null);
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
        const { data } = await supabase
          .from("app_settings")
          .select("key, value")
          .in("key", [
            "simulation_button_label",
            "simulation_button_url",
            "builder_logo_url",
            "hero_images",
            "whatsapp_numero",
          ]);

        const map = new Map((data || []).map((r) => [r.key, r.value]));
        const label = map.get("simulation_button_label");
        const url = map.get("simulation_button_url");
        const logo = map.get("builder_logo_url");
        const heroRaw = map.get("hero_images");
        if (label) setButtonLabel(label);
        if (url) setButtonUrl(url);
        if (logo) setBuilderLogoUrl(logo);
        setWhatsapp(map.get("whatsapp_numero") || "");
        if (heroRaw) { try { setHeroImages(JSON.parse(heroRaw)); } catch { /* valor inválido: mantém vazio */ } }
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

  const saveHeroImages = async (images: string[]) => {
    await supabase.from("app_settings").upsert(
      { key: "hero_images", value: JSON.stringify(images), published_value: JSON.stringify(images) },
      { onConflict: "key" }
    );
  };

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (heroImages.length + files.length > 4) {
      toast({ title: "Limite atingido", description: "Máximo de 4 imagens no banner.", variant: "destructive" });
      return;
    }
    setIsUploadingHero(true);
    try {
      const newUrls: string[] = [];
      for (const original of files) {
        // Banner em tela cheia: até 2560 px, WebP.
        const file = await compressImageFile(original, { maxSize: 2560 });
        const ext = file.name.split(".").pop();
        const fileName = `hero-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error } = await supabase.storage.from("hero-banners").upload(fileName, file, {
          upsert: false,
          cacheControl: "31536000",
          contentType: file.type || undefined,
        });
        if (error) throw error;
        const { data: { publicUrl } } = supabase.storage.from("hero-banners").getPublicUrl(fileName);
        newUrls.push(publicUrl);
      }
      const updated = [...heroImages, ...newUrls];
      setHeroImages(updated);
      await saveHeroImages(updated);
      publishAllChanges();
      toast({ title: "Imagens adicionadas", description: `${newUrls.length} imagem(ns) adicionada(s) ao banner.` });
    } catch (err) {
      toast({ title: "Erro ao enviar", description: "Não foi possível enviar a imagem.", variant: "destructive" });
    } finally {
      setIsUploadingHero(false);
      if (heroInputRef.current) heroInputRef.current.value = "";
    }
  };

  const handleRemoveHeroImage = async (index: number) => {
    const updated = heroImages.filter((_, i) => i !== index);
    setHeroImages(updated);
    await saveHeroImages(updated);
    publishAllChanges();
    toast({ title: "Imagem removida", description: "A imagem foi removida do banner." });
  };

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
      publishAllChanges();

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
      publishAllChanges();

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

      // Número do WhatsApp (botão "Tenho interesse" na página de cada modelo)
      await supabase
        .from("app_settings")
        .upsert({ key: "whatsapp_numero", value: whatsapp.trim() }, { onConflict: "key" });

      publishAllChanges();

      toast({
        title: "Configurações salvas",
        description: "As alterações foram salvas e publicadas no site.",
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
      <header className="header-marca">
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
              to="/admin/formulario"
              className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent"
            >
              Formulário
            </Link>
            <Link
              to="/admin/profile"
              className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent"
            >
              Minha Conta
            </Link>
            <Link
              to="/admin/visitors"
              className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent"
            >
              Visitantes
            </Link>
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold mb-6">Configurações</h1>

          {/* Hero Banner Images */}
          <div className="bg-card rounded-xl p-6 shadow-sm mb-6">
            <h2 className="text-lg font-bold mb-1 flex items-center gap-2">
              <Images className="w-5 h-5" />
              Imagens do Banner Principal
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              Adicione até 4 imagens. Elas vão alternando automaticamente na página inicial a cada 4 segundos.
            </p>

            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {heroImages.map((url, i) => (
                    <div key={i} className="relative group aspect-video rounded-lg overflow-hidden border border-border">
                      <img src={url} alt={`Banner ${i + 1}`} className="w-full h-full object-cover" />
                      {i === 0 && (
                        <span className="absolute top-1 left-1 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded">
                          Principal
                        </span>
                      )}
                      <button
                        onClick={() => handleRemoveHeroImage(i)}
                        className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remover"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}

                  {heroImages.length < 4 && (
                    <button
                      onClick={() => heroInputRef.current?.click()}
                      disabled={isUploadingHero}
                      className="aspect-video rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center hover:border-primary transition-colors text-muted-foreground hover:text-primary"
                    >
                      {isUploadingHero ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          <Plus className="w-5 h-5 mb-1" />
                          <span className="text-xs">Adicionar</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <input
                  ref={heroInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleHeroUpload}
                />

                {heroImages.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Nenhuma imagem configurada — o banner padrão do site será exibido.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  {heroImages.length}/4 imagens · Passe o mouse sobre a imagem para removê-la · A primeira imagem é a principal
                </p>
              </div>
            )}
          </div>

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

                <div className="space-y-2 pt-4 border-t">
                  <Label htmlFor="whatsapp">Número do WhatsApp</Label>
                  <Input
                    id="whatsapp"
                    inputMode="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Ex: (94) 99999-9999"
                  />
                  <p className="text-xs text-muted-foreground">
                    Mostra o botão "Tenho interesse" na página de cada modelo, já com a mensagem
                    citando o modelo. Deixe em branco para esconder o botão.
                  </p>
                  {whatsapp.trim() && !numeroWhatsApp(whatsapp) && (
                    <p className="text-xs text-destructive">Número incompleto: coloque o DDD e o número.</p>
                  )}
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
                    {isSaving ? "Salvando..." : "Salvar"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-muted rounded-xl p-6 mt-6">
            <h3 className="font-medium mb-2">Configuração por Imóvel</h3>
            <p className="text-sm text-muted-foreground">
              Você também pode definir texto e link personalizados para cada imóvel na página de edição. Quando não configurado, o imóvel usará estas configurações padrão.
            </p>
          </div>

          {/* Depoimentos */}
          <div className="bg-card rounded-xl shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold mb-1 flex items-center gap-2">
              <MessageSquareQuote className="w-5 h-5" />
              Depoimentos de Clientes
            </h2>
            <p className="text-sm text-muted-foreground mb-5">
              Foto e frase de clientes que já receberam a casa. Aparecem na página inicial, na seção "Quem já mora em casa nova".
            </p>
            <DepoimentosManager />
          </div>

          {/* FAQ */}
          <div className="bg-card rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-1">Perguntas Frequentes (FAQ)</h2>
            <p className="text-sm text-muted-foreground mb-5">
              Perguntas e respostas exibidas na página principal. Arraste para reordenar, use o olho para ocultar sem excluir.
            </p>
            <FaqManager />
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminSettings;
