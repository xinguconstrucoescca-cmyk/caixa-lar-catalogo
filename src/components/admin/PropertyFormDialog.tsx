import { useState, useEffect } from "react";
import { X, Upload, Trash2, Plus, ExternalLink, Loader2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Property, simulationConfig } from "@/data/properties";
import { useToast } from "@/hooks/use-toast";
import { uploadImage, deleteImage, isBase64Image } from "@/services/imageUploadService";

interface PropertyFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  property?: Property | null;
  onSave: (property: Property) => void;
}

const generateId = (title: string) => {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") + "-" + Date.now();
};

const PropertyFormDialog = ({
  open,
  onOpenChange,
  property,
  onSave,
}: PropertyFormDialogProps) => {
  const { toast } = useToast();
  const isEditing = !!property;
  const [isUploading, setIsUploading] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    shortDescription: "",
    fullDescription: "",
    location: "",
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    area: 65,
    priceRange: "",
    status: "active" as "active" | "inactive",
    mainImage: "",
    galleryImages: [] as string[],
    cardImageUrls: [] as string[],
    floorPlanImage: "",
    useGlobalSimulation: true,
    simulationButtonLabel: "",
    simulationButtonUrl: "",
    installmentEnabled: false,
    installmentValue: "",
  });

  useEffect(() => {
    if (property) {
      setFormData({
        title: property.title,
        shortDescription: property.shortDescription,
        fullDescription: property.fullDescription,
        location: property.location,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        parking: property.parking,
        area: property.area,
        priceRange: property.priceRange || "",
        status: property.status,
        mainImage: property.mainImage,
        galleryImages: property.galleryImages,
        cardImageUrls: (property as any).cardImageUrls || [],
        floorPlanImage: property.floorPlanImage || "",
        useGlobalSimulation: !property.simulationButtonLabel && !property.simulationButtonUrl,
        simulationButtonLabel: property.simulationButtonLabel || "",
        simulationButtonUrl: property.simulationButtonUrl || "",
        installmentEnabled: property.installmentEnabled ?? false,
        installmentValue: property.installmentValue || "",
      });
    } else {
      setFormData({
        title: "",
        shortDescription: "",
        fullDescription: "",
        location: "",
        bedrooms: 2,
        bathrooms: 1,
        parking: 1,
        area: 65,
        priceRange: "",
        status: "active",
        mainImage: "",
        galleryImages: [],
        cardImageUrls: [],
        floorPlanImage: "",
        useGlobalSimulation: true,
        simulationButtonLabel: "",
        simulationButtonUrl: "",
        installmentEnabled: false,
        installmentValue: "",
      });
    }
  }, [property, open]);

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "main" | "gallery" | "floorplan"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    
    try {
      const url = await uploadImage(file, type === "floorplan" ? "floorplan" : type);
      
      if (!url) {
        toast({
          title: "Erro no upload",
          description: "Não foi possível fazer upload da imagem. Tente novamente.",
          variant: "destructive",
        });
        return;
      }

      if (type === "main") {
        // Delete old image if it's from storage (not base64)
        if (formData.mainImage && !isBase64Image(formData.mainImage)) {
          await deleteImage(formData.mainImage);
        }
        setFormData((prev) => ({ ...prev, mainImage: url }));
      } else if (type === "floorplan") {
        if (formData.floorPlanImage && !isBase64Image(formData.floorPlanImage)) {
          await deleteImage(formData.floorPlanImage);
        }
        setFormData((prev) => ({ ...prev, floorPlanImage: url }));
      } else if (type === "gallery") {
        setFormData((prev) => ({
          ...prev,
          galleryImages: [...prev.galleryImages, url],
        }));
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Erro no upload",
        description: "Ocorreu um erro ao fazer upload da imagem.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      // Reset the input
      e.target.value = "";
    }
  };

  const toggleCardImage = (url: string) => {
    setFormData((prev) => {
      const already = prev.cardImageUrls.includes(url);
      if (already) {
        return { ...prev, cardImageUrls: prev.cardImageUrls.filter((u) => u !== url) };
      }
      if (prev.cardImageUrls.length >= 3) {
        return { ...prev, cardImageUrls: [...prev.cardImageUrls.slice(1), url] };
      }
      return { ...prev, cardImageUrls: [...prev.cardImageUrls, url] };
    });
  };

  const removeGalleryImage = async (index: number) => {
    const imageUrl = formData.galleryImages[index];
    // Only delete from storage if it's not a base64 image
    if (imageUrl && !isBase64Image(imageUrl)) {
      await deleteImage(imageUrl);
    }
    setFormData((prev) => ({
      ...prev,
      galleryImages: prev.galleryImages.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      toast({
        title: "Erro de validação",
        description: "O título é obrigatório.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.mainImage) {
      toast({
        title: "Erro de validação",
        description: "A imagem principal é obrigatória.",
        variant: "destructive",
      });
      return;
    }

    const savedProperty: Property = {
      id: property?.id || generateId(formData.title),
      title: formData.title,
      shortDescription: formData.shortDescription,
      fullDescription: formData.fullDescription,
      location: formData.location,
      bedrooms: formData.bedrooms,
      bathrooms: formData.bathrooms,
      parking: formData.parking,
      area: formData.area,
      priceRange: formData.priceRange || undefined,
      status: formData.status,
      mainImage: formData.mainImage,
      galleryImages: formData.galleryImages.length > 0 ? formData.galleryImages : [formData.mainImage],
      cardImageUrls: formData.cardImageUrls.length > 0 ? formData.cardImageUrls : [formData.mainImage].filter(Boolean),
      floorPlanImage: formData.floorPlanImage || undefined,
      simulationButtonLabel: formData.useGlobalSimulation ? undefined : formData.simulationButtonLabel || undefined,
      simulationButtonUrl: formData.useGlobalSimulation ? undefined : formData.simulationButtonUrl || undefined,
      installmentEnabled: formData.installmentEnabled,
      installmentValue: formData.installmentEnabled ? formData.installmentValue || undefined : undefined,
    };

    onSave(savedProperty);
    toast({
      title: isEditing ? "Rascunho atualizado" : "Rascunho criado",
      description: "As alterações foram salvas. Clique em 'Publicar' para aplicar ao site público.",
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar Imóvel" : "Novo Imóvel"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Informações Básicas</h3>
            
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="title">Título *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Ex: Modelo 01 – Casa Moderna"
                  required
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="shortDescription">Descrição Curta</Label>
                <Input
                  id="shortDescription"
                  value={formData.shortDescription}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      shortDescription: e.target.value,
                    }))
                  }
                  placeholder="Breve descrição para o card"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="fullDescription">Descrição Completa</Label>
                <RichTextEditor
                  value={formData.fullDescription}
                  onChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      fullDescription: value,
                    }))
                  }
                  placeholder="Descrição detalhada do imóvel"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="location">Localização</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, location: e.target.value }))
                  }
                  placeholder="Cidade, Bairro ou Endereço"
                />
              </div>
            </div>
          </div>

          {/* Specifications */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Especificações</h3>
            
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="bedrooms">Quartos</Label>
                <Input
                  id="bedrooms"
                  type="number"
                  min={0}
                  value={formData.bedrooms}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      bedrooms: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bathrooms">Banheiros</Label>
                <Input
                  id="bathrooms"
                  type="number"
                  min={0}
                  value={formData.bathrooms}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      bathrooms: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="parking">Vagas</Label>
                <Input
                  id="parking"
                  type="number"
                  min={0}
                  value={formData.parking}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      parking: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="area">Área (m²)</Label>
                <Input
                  id="area"
                  type="number"
                  min={0}
                  value={formData.area}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      area: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="priceRange">Faixa de Preço (opcional)</Label>
                <Input
                  id="priceRange"
                  value={formData.priceRange}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, priceRange: e.target.value }))
                  }
                  placeholder="Ex: A partir de R$ 185.000"
                />
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <div className="flex items-center gap-3 h-10">
                  <Switch
                    checked={formData.status === "active"}
                    onCheckedChange={(checked) =>
                      setFormData((prev) => ({
                        ...prev,
                        status: checked ? "active" : "inactive",
                      }))
                    }
                  />
                  <span className="text-sm">
                    {formData.status === "active" ? "Ativo" : "Inativo"}
                  </span>
                </div>
              </div>
            </div>

            {/* Parcela inicial (destaque no card) */}
            <div className="rounded-lg border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-base">Valor da Parcela Inicial</Label>
                  <p className="text-xs text-muted-foreground">
                    Exibido em destaque no card do imóvel. Use o botão para ativar/desativar.
                  </p>
                </div>
                <Switch
                  checked={formData.installmentEnabled}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({ ...prev, installmentEnabled: checked }))
                  }
                />
              </div>
              {formData.installmentEnabled && (
                <div className="space-y-2">
                  <Label htmlFor="installmentValue">Valor</Label>
                  <Input
                    id="installmentValue"
                    value={formData.installmentValue}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, installmentValue: e.target.value }))
                    }
                    placeholder="Ex: R$ 599,00/mês"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Images */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold">Imagens</h3>
              {isUploading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Enviando...</span>
                </div>
              )}
            </div>

            {/* Main Image */}
            <div className="space-y-2">
              <Label>Imagem Principal *</Label>
              <div className="flex items-start gap-4">
                {formData.mainImage ? (
                  <div className="relative">
                    <img
                      src={formData.mainImage}
                      alt="Imagem principal"
                      className="w-32 h-24 rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!isBase64Image(formData.mainImage)) {
                          await deleteImage(formData.mainImage);
                        }
                        setFormData((prev) => ({ ...prev, mainImage: "" }));
                      }}
                      className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <label className={`flex flex-col items-center justify-center w-32 h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                    <Upload className="w-6 h-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground mt-1">Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isUploading}
                      onChange={(e) => handleImageUpload(e, "main")}
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Gallery */}
            <div className="space-y-2">
              <Label>Galeria de Imagens</Label>
              <div className="flex flex-wrap items-start gap-3">
                {formData.galleryImages.map((img, index) => {
                  const cardPos = formData.cardImageUrls.indexOf(img);
                  const isSelected = cardPos !== -1;
                  return (
                    <div key={index} className="relative group">
                      <img
                        src={img}
                        alt={`Galeria ${index + 1}`}
                        className={`w-24 rounded-lg object-cover aspect-[4/3] transition-all ${isSelected ? "ring-2 ring-accent ring-offset-1" : ""}`}
                      />
                      {/* Card selection badge */}
                      <button
                        type="button"
                        onClick={() => toggleCardImage(img)}
                        title={isSelected ? `Foto ${cardPos + 1} do card — clique para desmarcar` : "Marcar como foto do card"}
                        className={`absolute top-1 left-1 rounded-full p-0.5 transition-all ${
                          isSelected
                            ? "bg-accent text-accent-foreground"
                            : "bg-black/40 text-white opacity-0 group-hover:opacity-100"
                        }`}
                      >
                        {isSelected ? (
                          <span className="flex items-center justify-center w-4 h-4 text-[10px] font-bold">{cardPos + 1}</span>
                        ) : (
                          <Star className="w-3 h-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeGalleryImage(index)}
                        className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
                <label className={`flex flex-col items-center justify-center w-24 aspect-[4/3] border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                  <Plus className="w-5 h-5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Adicionar</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isUploading}
                    onChange={(e) => handleImageUpload(e, "gallery")}
                  />
                </label>
              </div>
              {formData.galleryImages.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  <Star className="w-3 h-3 inline mr-1 text-accent" />
                  Passe o mouse sobre a foto e clique na estrela para marcar até <strong>3 fotos</strong> que vão aparecer no card da listagem.
                  {formData.cardImageUrls.length > 0 && <span className="text-accent font-medium"> ({formData.cardImageUrls.length}/3 selecionadas)</span>}
                </p>
              )}
            </div>

            {/* Floor Plan */}
            <div className="space-y-2">
              <Label>Planta Baixa</Label>
              <div className="flex items-start gap-4">
                {formData.floorPlanImage ? (
                  <div className="relative">
                    <img
                      src={formData.floorPlanImage}
                      alt="Planta baixa"
                      className="w-32 h-24 rounded-lg object-cover"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!isBase64Image(formData.floorPlanImage)) {
                          await deleteImage(formData.floorPlanImage);
                        }
                        setFormData((prev) => ({ ...prev, floorPlanImage: "" }));
                      }}
                      className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <label className={`flex flex-col items-center justify-center w-32 h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
                    <Upload className="w-6 h-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground mt-1">Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isUploading}
                      onChange={(e) => handleImageUpload(e, "floorplan")}
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Simulation Button Settings */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Botão de Simulação</h3>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="useGlobal"
                checked={formData.useGlobalSimulation}
                onCheckedChange={(checked) =>
                  setFormData((prev) => ({
                    ...prev,
                    useGlobalSimulation: checked === true,
                  }))
                }
              />
              <Label htmlFor="useGlobal" className="font-normal">
                Usar configuração global padrão
              </Label>
            </div>

            {formData.useGlobalSimulation && (
              <div className="p-3 bg-muted rounded-lg text-sm">
                <p className="text-muted-foreground">
                  <strong>Texto:</strong> {simulationConfig.defaultLabel}
                </p>
                <p className="text-muted-foreground truncate">
                  <strong>URL:</strong> {simulationConfig.defaultUrl}
                </p>
              </div>
            )}

            {!formData.useGlobalSimulation && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="simLabel">Texto do Botão</Label>
                  <Input
                    id="simLabel"
                    value={formData.simulationButtonLabel}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        simulationButtonLabel: e.target.value,
                      }))
                    }
                    placeholder="Ex: Simular Financiamento"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="simUrl">URL Personalizada</Label>
                  <Input
                    id="simUrl"
                    value={formData.simulationButtonUrl}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        simulationButtonUrl: e.target.value,
                      }))
                    }
                    placeholder="https://..."
                  />
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            <Button type="submit">
              {isEditing ? "Salvar Alterações" : "Criar Imóvel"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default PropertyFormDialog;
