import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import CatalogOrderManager from "@/components/admin/CatalogOrderManager";
import {
  Home,
  Plus,
  LogOut,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Search,
  User,
  Loader2,
  Upload,
  Download,
  FolderOpen,
  ImageDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { simulationConfig } from "@/data/properties";
import PropertyFormDialog from "@/components/admin/PropertyFormDialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { publishAllChanges } from "@/services/publishService";
import { migrateBase64Images } from "@/services/base64MigrationService";
import { recompressStorageImages } from "@/services/storageCompressionService";
import { FaixaAlertas } from "@/components/admin/AlertasSistema";

interface PropertyFromDB {
  id: string;
  title: string;
  short_description: string;
  full_description: string;
  location: string;
  bedrooms: number;
  bathrooms: number;
  parking_spots: number;
  floor_area: number;
  price: string | null;
  status: string;
  main_image: string | null;
  gallery_images: string[] | null;
  floor_plan_image: string | null;
  simulation_label: string | null;
  simulation_url: string | null;
  card_image_urls: string[] | null;
  installment_value: string | null;
  installment_enabled: boolean | null;
}

interface Property {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  location: string;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  area: number;
  priceRange?: string;
  status: "active" | "inactive";
  mainImage: string;
  galleryImages: string[];
  floorPlanImage?: string;
  simulationButtonLabel?: string;
  simulationButtonUrl?: string;
  cardImageUrls?: string[];
  installmentValue?: string;
  installmentEnabled?: boolean;
}

const mapDbToProperty = (db: PropertyFromDB): Property => ({
  id: db.id,
  title: db.title,
  shortDescription: db.short_description,
  fullDescription: db.full_description,
  location: db.location,
  bedrooms: db.bedrooms,
  bathrooms: db.bathrooms,
  parking: db.parking_spots,
  area: db.floor_area,
  priceRange: db.price || undefined,
  status: db.status as "active" | "inactive",
  mainImage: db.main_image || "",
  galleryImages: db.gallery_images || [],
  floorPlanImage: db.floor_plan_image || undefined,
  simulationButtonLabel: db.simulation_label || undefined,
  simulationButtonUrl: db.simulation_url || undefined,
  cardImageUrls: db.card_image_urls || [],
  installmentValue: db.installment_value || undefined,
  installmentEnabled: db.installment_enabled === true,
});

type DashTab = "imoveis" | "ordem";

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState<DashTab>("imoveis");
  const [searchTerm, setSearchTerm] = useState("");
  const [propertyList, setPropertyList] = useState<Property[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [propertyToDelete, setPropertyToDelete] = useState<Property | null>(null);
  const [isLoadingProperties, setIsLoadingProperties] = useState(true);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrateProgress, setMigrateProgress] = useState<{ done: number; total: number } | null>(null);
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

  // Fetch properties from database
  useEffect(() => {
    const fetchProperties = async () => {
      if (!user || !isAdmin) return;

      try {
        const { data, error } = await supabase
          .from("properties")
          .select(
            "id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url, card_image_urls, installment_value, installment_enabled"
          )
          .order("created_at", { ascending: false });

        if (error) throw error;

        setPropertyList((data || []).map(mapDbToProperty));
      } catch (err) {
        console.error("Error fetching properties:", err);
        toast({
          title: "Erro ao carregar imóveis",
          description: "Não foi possível carregar a lista de imóveis.",
          variant: "destructive",
        });
      } finally {
        setIsLoadingProperties(false);
      }
    };

    if (user && isAdmin) {
      fetchProperties();
    }
  }, [user, isAdmin, toast]);

  const handleLogout = async () => {
    await signOut();
    toast({
      title: "Logout realizado",
      description: "Você saiu do painel administrativo.",
    });
    navigate("/admin/login");
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    const result = await publishAllChanges();
    setIsPublishing(false);
    setPublishDialogOpen(false);
    if (result.success) {
      toast({ title: "Alterações publicadas", description: "Todas as alterações foram publicadas com sucesso." });
    } else {
      toast({ title: "Erro ao publicar", description: result.error || "Não foi possível publicar.", variant: "destructive" });
    }
  };

  const handleMigrateImages = async (opts: { automatico?: boolean } = {}) => {
    setIsMigrating(true);
    setMigrateProgress({ done: 0, total: 0 });
    const result = await migrateBase64Images((done, total) => setMigrateProgress({ done, total }));
    // Depois do base64, recomprime as fotos já no armazenamento (mesma URL).
    setMigrateProgress({ done: 0, total: 0 });
    const comp = await recompressStorageImages((done, total) => setMigrateProgress({ done, total }));
    setIsMigrating(false);
    setMigrateProgress(null);
    if (comp.success && comp.comprimidas > 0) {
      const mb = (b: number) => (b / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
      toast({
        title: "Fotos comprimidas",
        description: `${comp.comprimidas} foto(s): ${mb(comp.antesBytes)} MB → ${mb(comp.depoisBytes)} MB${comp.falhas ? ` (${comp.falhas} falha(s))` : ""}.`,
      });
    } else if (!comp.success) {
      toast({ title: "Erro ao comprimir fotos", description: comp.error || "Falha ao recomprimir.", variant: "destructive" });
    }
    if (result.success) {
      if (result.imagesConverted === 0) {
        if (!comp.comprimidas && !opts.automatico) {
          toast({ title: "Tudo certo", description: "As imagens já estão otimizadas." });
        }
      } else {
        toast({
          title: "Imagens otimizadas",
          description: `${result.imagesConverted} imagens de ${result.propertiesConverted} imóveis convertidas. Publicando...`,
        });
        await publishAllChanges();
        // Reload list to reflect new URLs
        const { data: fresh } = await supabase
          .from("properties")
          .select("id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url, card_image_urls, installment_value, installment_enabled")
          .order("created_at", { ascending: false });
        setPropertyList((fresh || []).map(mapDbToProperty));
      }
    } else {
      toast({ title: "Erro na otimização", description: result.error || "Falha ao converter imagens.", variant: "destructive" });
    }
  };

  // Otimização AUTOMÁTICA: ao abrir o painel, roda em segundo plano uma vez
  // por carregamento da página. É idempotente — sem imagens grandes/base64
  // só faz a listagem e não mostra nada; quando comprime, avisa com um toast.
  const otimizacaoAutomatica = useRef(false);
  useEffect(() => {
    if (!user || !isAdmin || isLoadingProperties || otimizacaoAutomatica.current) return;
    otimizacaoAutomatica.current = true;
    void handleMigrateImages({ automatico: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isAdmin, isLoadingProperties]);

  const handleExportBackup = async () => {
    try {
      const { data, error } = await supabase
        .from("properties")
        .select("id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url, installment_value, installment_enabled, created_at, updated_at")
        .order("created_at", { ascending: true });

      if (error) throw error;

      const backup = {
        version: 1,
        exported_at: new Date().toISOString(),
        properties: data || [],
      };

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backup_imoveis_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);

      toast({ title: "Backup exportado", description: `${data?.length || 0} imóveis exportados com sucesso.` });
    } catch (err) {
      toast({ title: "Erro ao exportar", description: "Não foi possível gerar o backup.", variant: "destructive" });
    }
  };

  const handleImportBackup = async () => {
    if (!importFile) return;
    setIsImporting(true);
    try {
      const text = await importFile.text();
      const backup = JSON.parse(text);
      const properties: PropertyFromDB[] = backup.version === 1 ? backup.properties : backup;

      if (!Array.isArray(properties) || properties.length === 0) {
        throw new Error("Arquivo de backup inválido ou sem imóveis.");
      }

      let imported = 0;
      for (const p of properties) {
        const { error } = await supabase.from("properties").upsert({
          id: p.id,
          title: p.title,
          short_description: p.short_description,
          full_description: p.full_description,
          location: p.location,
          bedrooms: p.bedrooms,
          bathrooms: p.bathrooms,
          parking_spots: p.parking_spots,
          floor_area: p.floor_area,
          price: p.price,
          status: p.status,
          main_image: p.main_image,
          gallery_images: p.gallery_images,
          floor_plan_image: p.floor_plan_image,
          simulation_label: p.simulation_label,
          simulation_url: p.simulation_url,
          installment_value: p.installment_value ?? null,
          installment_enabled: p.installment_enabled ?? false,
        }, { onConflict: "id" });

        if (!error) imported++;
      }

      // Reload list
      const { data: fresh } = await supabase
        .from("properties")
        .select("id, title, short_description, full_description, location, bedrooms, bathrooms, parking_spots, floor_area, price, status, main_image, gallery_images, floor_plan_image, simulation_label, simulation_url, card_image_urls, installment_value, installment_enabled")
        .order("created_at", { ascending: false });
      setPropertyList((fresh || []).map(mapDbToProperty));

      toast({ title: "Backup importado", description: `${imported} de ${properties.length} imóveis importados.` });
      setImportDialogOpen(false);
      setImportFile(null);
    } catch (err) {
      toast({ title: "Erro ao importar", description: err instanceof Error ? err.message : "Arquivo inválido.", variant: "destructive" });
    } finally {
      setIsImporting(false);
    }
  };

  const filteredProperties = propertyList.filter(
    (p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleStatus = async (id: string) => {
    const property = propertyList.find((p) => p.id === id);
    if (!property) return;

    const newStatus = property.status === "active" ? "inactive" : "active";

    try {
      const { error } = await supabase
        .from("properties")
        .update({ status: newStatus })
        .eq("id", id);

      if (error) throw error;

      setPropertyList((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, status: newStatus } : p
        )
      );

      // Auto-publish after status change
      publishAllChanges();

      toast({
        title: "Status atualizado",
        description: "O status do imóvel foi alterado com sucesso.",
      });
    } catch (err) {
      console.error("Error updating status:", err);
      toast({
        title: "Erro ao atualizar status",
        description: "Não foi possível atualizar o status do imóvel.",
        variant: "destructive",
      });
    }
  };

  const handleNewProperty = () => {
    setEditingProperty(null);
    setIsFormOpen(true);
  };

  const handleEditProperty = (property: Property) => {
    setEditingProperty(property);
    setIsFormOpen(true);
  };

  const handleSaveProperty = async (property: Property) => {
    try {
      const dbData = {
        title: property.title,
        short_description: property.shortDescription,
        full_description: property.fullDescription,
        location: property.location,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        parking_spots: property.parking,
        floor_area: property.area,
        price: property.priceRange || null,
        status: property.status,
        main_image: property.mainImage,
        gallery_images: property.galleryImages,
        card_image_urls: (property as { cardImageUrls?: string[] }).cardImageUrls?.length
          ? (property as { cardImageUrls?: string[] }).cardImageUrls
          : [property.mainImage].filter(Boolean),
        floor_plan_image: property.floorPlanImage || null,
        simulation_label: property.simulationButtonLabel || null,
        simulation_url: property.simulationButtonUrl || null,
        installment_value: property.installmentValue || null,
        installment_enabled: property.installmentEnabled ?? false,
      };

      if (editingProperty) {
        const { error } = await supabase
          .from("properties")
          .update(dbData)
          .eq("id", property.id);

        if (error) throw error;

        setPropertyList((prev) =>
          prev.map((p) => (p.id === property.id ? property : p))
        );
      } else {
        const { data, error } = await supabase
          .from("properties")
          .insert(dbData)
          .select()
          .single();

        if (error) throw error;

        setPropertyList((prev) => [mapDbToProperty(data), ...prev]);
      }

      // Auto-publish after save
      publishAllChanges();
    } catch (err) {
      console.error("Error saving property:", err);
      toast({
        title: "Erro ao salvar",
        description: "Não foi possível salvar o imóvel.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteClick = (property: Property) => {
    setPropertyToDelete(property);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (propertyToDelete) {
      try {
        const { error } = await supabase
          .from("properties")
          .delete()
          .eq("id", propertyToDelete.id);

        if (error) throw error;

        setPropertyList((prev) => prev.filter((p) => p.id !== propertyToDelete.id));

        // Auto-publish after delete
        publishAllChanges();

        toast({
          title: "Imóvel excluído",
          description: "O imóvel foi removido do catálogo.",
        });
      } catch (err) {
        console.error("Error deleting property:", err);
        toast({
          title: "Erro ao excluir",
          description: "Não foi possível excluir o imóvel.",
          variant: "destructive",
        });
      }
    }
    setDeleteDialogOpen(false);
    setPropertyToDelete(null);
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
              <Link to="/admin/profile">
                <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                  <User className="w-4 h-4" />
                  <span className="hidden md:inline ml-2">Conta</span>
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
            <button
              onClick={() => setActiveTab("imoveis")}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === "imoveis" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              Imóveis
            </button>
            <button
              onClick={() => setActiveTab("ordem")}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === "ordem" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              Ordenar Catálogo
            </button>
            <Link
              to="/admin/settings"
              className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent"
            >
              Configurações
            </Link>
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
        {/* Avisos (simulação fora da planilha, OneDrive, backup) — some quando está tudo certo */}
        <FaixaAlertas />

        {/* ── Ordenar Catálogo Tab ── */}
        {activeTab === "ordem" && (
          <div className="bg-card rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-1">Ordem do Catálogo</h2>
            <CatalogOrderManager />
          </div>
        )}

        {activeTab === "imoveis" && <>
        {/* Actions Bar */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por título ou localização..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button className="flex items-center gap-2" onClick={handleNewProperty}>
              <Plus className="w-4 h-4" />
              Novo Imóvel
            </Button>
            <Button variant="outline" className="flex items-center gap-2" onClick={handleExportBackup}>
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Exportar Backup</span>
              <span className="sm:hidden">Backup</span>
            </Button>
            <Button variant="outline" className="flex items-center gap-2" onClick={() => setImportDialogOpen(true)}>
              <FolderOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Importar Backup</span>
              <span className="sm:hidden">Importar</span>
            </Button>
            <Button variant="outline" className="flex items-center gap-2" onClick={() => handleMigrateImages()} disabled={isMigrating}>
              {isMigrating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageDown className="w-4 h-4" />}
              <span className="hidden sm:inline">
                {isMigrating
                  ? migrateProgress ? `Otimizando ${migrateProgress.done}/${migrateProgress.total}...` : "Otimizando..."
                  : "Otimizar Imagens"}
              </span>
              <span className="sm:hidden">{isMigrating ? "..." : "Otimizar"}</span>
            </Button>
            <Button
              variant="accent"
              className="flex items-center gap-2"
              onClick={() => setPublishDialogOpen(true)}
            >
              <Upload className="w-4 h-4" />
              Publicar
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold text-foreground">{propertyList.length}</p>
            <p className="text-sm text-muted-foreground">Total de Imóveis</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold text-foreground">
              {propertyList.filter((p) => p.status === "active").length}
            </p>
            <p className="text-sm text-muted-foreground">Ativos</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold text-foreground">
              {propertyList.filter((p) => p.status === "inactive").length}
            </p>
            <p className="text-sm text-muted-foreground">Inativos</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-sm font-medium text-foreground truncate">
              {simulationConfig.defaultLabel}
            </p>
            <p className="text-sm text-muted-foreground">Botão Simulação</p>
          </div>
        </div>

        {/* Properties Table */}
        <div className="bg-card rounded-xl shadow-sm overflow-hidden">
          {isLoadingProperties ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Imagem</TableHead>
                      <TableHead>Título</TableHead>
                      <TableHead className="hidden md:table-cell">Localização</TableHead>
                      <TableHead className="hidden sm:table-cell">Quartos</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProperties.map((property) => (
                      <TableRow key={property.id}>
                        <TableCell>
                          <img
                            src={property.mainImage || "/placeholder.svg"}
                            alt={property.title}
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                        </TableCell>
                        <TableCell className="font-medium">{property.title}</TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">
                          {property.location}
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">{property.bedrooms}</TableCell>
                        <TableCell>
                          <Badge
                            variant={property.status === "active" ? "default" : "secondary"}
                            className={property.status === "active" ? "bg-green-500" : ""}
                          >
                            {property.status === "active" ? "Ativo" : "Inativo"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => toggleStatus(property.id)}
                              title={property.status === "active" ? "Desativar" : "Ativar"}
                            >
                              {property.status === "active" ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Editar"
                              onClick={() => handleEditProperty(property)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive"
                              title="Excluir"
                              onClick={() => handleDeleteClick(property)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {filteredProperties.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">Nenhum imóvel encontrado.</p>
                </div>
              )}
            </>
          )}
        </div>
        </> /* end activeTab === "imoveis" */}
      </main>

      {/* Property Form Dialog */}
      <PropertyFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        property={editingProperty}
        onSave={handleSaveProperty}
      />

      {/* Publish Confirmation Dialog */}
      <AlertDialog open={publishDialogOpen} onOpenChange={setPublishDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publicar alterações?</AlertDialogTitle>
            <AlertDialogDescription>
              Todas as alterações salvas serão publicadas e os visitantes verão as novas informações imediatamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPublishing}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handlePublish}
              disabled={isPublishing}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
              {isPublishing ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Publicando...</>
              ) : (
                "Confirmar Publicação"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Import Backup Dialog */}
      <AlertDialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Importar Backup</AlertDialogTitle>
            <AlertDialogDescription>
              Selecione o arquivo <strong>.json</strong> de backup. Os imóveis existentes com o mesmo ID serão atualizados; os novos serão inseridos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <input
              type="file"
              accept=".json,application/json"
              className="w-full text-sm border rounded-lg p-2 cursor-pointer"
              onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
            />
            {importFile && (
              <p className="text-xs text-muted-foreground mt-1">
                Arquivo: {importFile.name} ({(importFile.size / 1024 / 1024).toFixed(1)} MB)
              </p>
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isImporting} onClick={() => setImportFile(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleImportBackup}
              disabled={!importFile || isImporting}
            >
              {isImporting ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Importando...</>
              ) : (
                "Importar"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o imóvel "{propertyToDelete?.title}"?
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminDashboard;
