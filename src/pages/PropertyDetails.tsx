import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { logVisit, isIpBlocked, recordVisitDuration } from "@/services/visitorService";
import { ArrowLeft, Bed, Bath, Car, Ruler, MapPin, Loader2 } from "lucide-react";
import { getPublishedProperties, getPublishedPropertyById, getPublishedSimulationConfig } from "@/services/publishService";
import { BarraFixaCelular, IconeWhatsApp } from "@/components/BarraFixaCelular";
import { nomeCurto } from "@/components/property/PropertyCard";
import { fotoProps } from "@/lib/imagem";
import { PropertyGallery } from "@/components/property/PropertyGallery";
import { FloorPlanViewer } from "@/components/property/FloorPlanViewer";
import { Button } from "@/components/ui/button";
import { getConfigsPublicas, numeroWhatsApp } from "@/services/publicSettingsService";
import { RichTextRenderer } from "@/components/ui/rich-text-renderer";

const PropertyDetails = () => {
  const { id } = useParams<{ id: string }>();
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!id) return;
    isIpBlocked().then(setBlocked);

    // Registra a visita e, ao sair, grava quanto tempo o usuário ficou no modelo.
    let visitId: string | null = null;
    let sent = false;
    const start = Date.now();

    logVisit(`/imovel/${id}`).then((vid) => { visitId = vid; });

    const flush = () => {
      if (sent || !visitId) return;
      sent = true;
      const seconds = Math.round((Date.now() - start) / 1000);
      recordVisitDuration(visitId, seconds);
    };

    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush(); // navegação dentro do SPA (volta ao catálogo)
    };
  }, [id]);

  const { data: property, isLoading: isLoadingProperty } = useQuery({
    queryKey: ["published-property", id],
    queryFn: () => (id ? getPublishedPropertyById(id) : Promise.resolve(null)),
    enabled: !!id,
  });

  const { data: zap = "" } = useQuery({
    queryKey: ["whatsapp-numero"],
    queryFn: async () => numeroWhatsApp((await getConfigsPublicas()).whatsapp_numero),
    staleTime: 30 * 60 * 1000,
  });

  const { data: simulationConfig = { label: "Simular Financiamento", url: "" } } = useQuery({
    queryKey: ["published-simulation-config"],
    queryFn: getPublishedSimulationConfig,
    staleTime: 30 * 60 * 1000,
  });

  // Outros modelos para o "Veja também" (mesma consulta da página inicial, em cache).
  const { data: todos = [] } = useQuery({
    queryKey: ["published-properties"],
    queryFn: getPublishedProperties,
    staleTime: 2 * 60 * 1000,
  });

  // Depois dos hooks: retornar antes deles quebra a página (React exige a mesma ordem).
  if (blocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center p-8 max-w-sm">
          <div className="text-5xl mb-4">🚫</div>
          <h1 className="text-xl font-bold mb-2">Acesso Restrito</h1>
          <p className="text-muted-foreground text-sm">
            Seu acesso a este site foi bloqueado. Entre em contato com o administrador.
          </p>
        </div>
      </div>
    );
  }

  if (isLoadingProperty) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-2xl font-bold mb-4">Imóvel não encontrado</h1>
        <p className="text-muted-foreground mb-6">
          O imóvel que você procura não existe ou foi removido.
        </p>
        <Link to="/">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4" />
            Voltar ao Catálogo
          </Button>
        </Link>
      </div>
    );
  }

  const buttonLabel = property.simulationButtonLabel || simulationConfig.label;
  const buttonUrl = property.simulationButtonUrl || simulationConfig.url;
  // WhatsApp com a mensagem já citando o modelo (número em Admin → Configurações).
  const linkZap = zap
    ? `https://wa.me/${zap}?text=${encodeURIComponent(
        `Olá! Vi o ${property.title.replace(/\s+/g, " ").trim()} no Catálogo de Imóveis (${window.location.origin}/imovel/${property.id}) e tenho interesse.`,
      )}`
    : "";
  const specs = [
    { icon: Bed, label: property.bedrooms === 1 ? "quarto" : "quartos", value: property.bedrooms },
    { icon: Bath, label: property.bathrooms === 1 ? "banheiro" : "banheiros", value: property.bathrooms },
    { icon: Car, label: property.parking === 1 ? "vaga" : "vagas", value: property.parking },
    { icon: Ruler, label: "m²", value: property.area },
  ];
  const outros = todos.filter((p) => p.id !== property.id).slice(0, 3);
  const nome = nomeCurto(property.title);

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      {/* Back Button */}
      <div className="container mx-auto px-4 py-4">
        <Link
          to="/#modelos"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar aos modelos
        </Link>
      </div>

      {/* Gallery */}
      <div className="container mx-auto px-4 mb-6">
        <PropertyGallery images={property.galleryImages} title={property.title} />
      </div>

      {/* Content */}
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Title & Location */}
            <div className="space-y-2">
              <h1 className="text-[28px] md:text-4xl font-bold text-foreground">{nome}</h1>
              {nome !== property.title.trim() && (
                <p className="text-base text-foreground/80">{property.title.replace(/^\s*modelo\s*\d+\s*[-–—]?\s*/i, "")}</p>
              )}
              <p className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="w-4 h-4 mt-1 shrink-0" />
                {property.location}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                {property.priceRange && (
                  <span className="inline-block bg-secondary text-secondary-foreground font-bold text-lg rounded-xl px-4 py-2">
                    {property.priceRange}
                  </span>
                )}
                {property.installmentEnabled && property.installmentValue && (
                  <div className="inline-flex flex-col bg-accent text-accent-foreground rounded-xl px-4 py-2 shadow-md">
                    <span className="text-[11px] font-semibold uppercase tracking-wide">Parcela inicial</span>
                    <span className="text-lg font-bold leading-tight">{property.installmentValue}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Specs Grid */}
            <div className="grid grid-cols-4 gap-2 md:gap-3">
              {specs.map((spec) => (
                <div key={spec.label} className="bg-card rounded-2xl py-3 md:p-4 text-center shadow-sm">
                  <spec.icon className="w-5 h-5 md:w-6 md:h-6 mx-auto text-primary mb-1" />
                  <p className="font-display text-lg md:text-xl font-bold text-foreground">{spec.value}</p>
                  <p className="text-xs text-muted-foreground">{spec.label}</p>
                </div>
              ))}
            </div>

            {/* Description */}
            <div className="bg-card rounded-[20px] p-5 md:p-6 shadow-sm">
              <h2 className="font-bold text-xl mb-3">Sobre a casa</h2>
              <RichTextRenderer
                content={property.fullDescription}
                className="text-foreground/80 leading-relaxed"
              />
            </div>

            {/* Floor Plan */}
            {property.floorPlanImage && (
              <FloorPlanViewer
                image={property.floorPlanImage}
                title={property.title}
              />
            )}

            {/* Veja também */}
            {outros.length > 0 && (
              <div className="space-y-3">
                <h2 className="font-bold text-xl">Veja também</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {outros.map((o) => (
                    <Link key={o.id} to={`/imovel/${o.id}`} className="bg-card rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                      {o.mainImage ? (
                        <img
                          {...fotoProps(o.mainImage, [320, 480], "(min-width: 768px) 220px, 45vw")}
                          alt=""
                          className="w-full aspect-[4/3] object-cover"
                          width={320}
                          height={240}
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="w-full aspect-[4/3] bg-muted" />
                      )}
                      <div className="p-3">
                        <p className="font-semibold text-[15px]">{nomeCurto(o.title)}</p>
                        <p className="text-xs text-muted-foreground">
                          {o.bedrooms} {o.bedrooms === 1 ? "quarto" : "quartos"} · {o.area} m²
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar - Desktop */}
          <div className="hidden lg:block">
            <div className="bg-primary text-primary-foreground rounded-[22px] p-6 shadow-sm sticky top-24 space-y-4">
              <h3 className="font-bold text-xl text-white">Gostou do {nome}?</h3>
              <p className="text-sm text-[#D8E5DB]">
                Faça a simulação gratuita e descubra as condições de financiamento para este modelo.
              </p>
              {buttonUrl ? (
                <a
                  href={buttonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block text-center bg-accent text-accent-foreground rounded-xl py-3.5 font-bold text-base hover:brightness-95 transition"
                >
                  {buttonLabel}
                </a>
              ) : (
                <Button variant="accent" size="lg" className="w-full" disabled>
                  {buttonLabel}
                </Button>
              )}
              {linkZap && (
                <a
                  href={linkZap}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-white text-marca-noite rounded-xl py-3 font-semibold"
                >
                  <IconeWhatsApp className="w-5 h-5 text-[#1F7A45]" />
                  Tenho interesse (WhatsApp)
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating CTA - Mobile */}
      <BarraFixaCelular
        simularUrl={buttonUrl || undefined}
        rotulo={buttonLabel}
        linkZap={linkZap}
        rotuloZap="Tenho interesse pelo WhatsApp"
      />
    </div>
  );
};

export default PropertyDetails;
