import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { logVisit, isIpBlocked, recordVisitDuration } from "@/services/visitorService";
import { ArrowLeft, Bed, Bath, Car, Ruler, MapPin, Loader2 } from "lucide-react";
import { getPublishedPropertyById, getPublishedSimulationConfig } from "@/services/publishService";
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
  const botaoZap = (tamanho: "lg" | "xl", rotulo: string, compacto = false) =>
    linkZap && (
      <a href={linkZap} target="_blank" rel="noopener noreferrer" className="block" aria-label="Falar no WhatsApp sobre este modelo">
        <Button size={tamanho} className={`w-full bg-[#25D366] hover:bg-[#1ebe5a] text-white ${compacto ? "px-4 text-base" : ""}`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
            <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4c-1-1.6-1.5-3.4-1.5-5.2 0-5.4 4.4-9.8 9.8-9.8 2.6 0 5.1 1 6.9 2.9 1.9 1.9 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zm8.4-18.2C18.1 1.3 15.2.1 12 .1 5.5.1.2 5.4.2 11.9c0 2.1.5 4.1 1.6 5.9L.1 24l6.3-1.7c1.7.9 3.7 1.4 5.6 1.4 6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.2-6.1-3.4-8.3z" />
          </svg>
          {/* Em telas bem estreitas o botão fica só com o ícone (o "Simular" precisa do espaço). */}
          <span className={compacto ? "hidden min-[360px]:inline" : ""}>{rotulo}</span>
        </Button>
      </a>
    );

  const specs = [
    { icon: Bed, label: property.bedrooms === 1 ? "Quarto" : "Quartos", value: property.bedrooms },
    { icon: Bath, label: property.bathrooms === 1 ? "Banheiro" : "Banheiros", value: property.bathrooms },
    { icon: Car, label: property.parking === 1 ? "Vaga" : "Vagas", value: property.parking },
    { icon: Ruler, label: "Área", value: `${property.area}m²` },
  ];

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      {/* Back Button */}
      <div className="container mx-auto px-4 py-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao Catálogo
        </Link>
      </div>

      {/* Gallery */}
      <div className="container mx-auto px-4 mb-6">
        <PropertyGallery images={property.galleryImages} title={property.title} />
      </div>

      {/* Content */}
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Title & Location */}
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                {property.title}
              </h1>
              <p className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="w-4 h-4" />
                {property.location}
              </p>
              {property.priceRange && (
                <p className="text-xl font-bold text-accent mt-3">
                  {property.priceRange}
                </p>
              )}
              {property.installmentEnabled && property.installmentValue && (
                <div className="inline-flex flex-col mt-3 bg-gradient-accent text-accent-foreground rounded-xl px-4 py-2 shadow-md">
                  <span className="text-[11px] font-medium uppercase tracking-wide opacity-90">
                    Parcela inicial
                  </span>
                  <span className="text-lg font-bold leading-tight">{property.installmentValue}</span>
                </div>
              )}
            </div>

            {/* Specs Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {specs.map((spec) => (
                <div
                  key={spec.label}
                  className="bg-card rounded-xl p-4 text-center shadow-sm"
                >
                  <spec.icon className="w-6 h-6 mx-auto text-primary mb-2" />
                  <p className="text-lg font-bold text-foreground">{spec.value}</p>
                  <p className="text-xs text-muted-foreground">{spec.label}</p>
                </div>
              ))}
            </div>

            {/* Description */}
            <div className="bg-card rounded-xl p-5 shadow-sm">
              <h2 className="font-bold text-lg mb-3">Sobre o Imóvel</h2>
              <RichTextRenderer
                content={property.fullDescription}
                className="text-muted-foreground leading-relaxed"
              />
            </div>

            {/* Floor Plan */}
            {property.floorPlanImage && (
              <FloorPlanViewer
                image={property.floorPlanImage}
                title={property.title}
              />
            )}
          </div>

          {/* Sidebar - Desktop */}
          <div className="hidden lg:block">
            <div className="bg-card rounded-xl p-6 shadow-sm sticky top-24">
              <h3 className="font-bold text-lg mb-4">Interessado?</h3>
              <p className="text-sm text-muted-foreground mb-6">
                Simule o financiamento deste imóvel e descubra as melhores condições de financiamento habitacional.
              </p>
              {buttonUrl ? (
                <a
                  href={buttonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button variant="accent" size="lg" className="w-full">
                    {buttonLabel}
                  </Button>
                </a>
              ) : (
                <Button variant="accent" size="lg" className="w-full" disabled>
                  {buttonLabel}
                </Button>
              )}
              {linkZap && <div className="mt-3">{botaoZap("lg", "Tenho interesse (WhatsApp)")}</div>}
            </div>
          </div>
        </div>
      </div>

      {/* Floating CTA - Mobile */}
      {(buttonUrl || linkZap) && (
        <div className="floating-cta lg:hidden flex gap-2 items-stretch">
          {buttonUrl && (
            <a
              href={buttonUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block flex-1 min-w-0"
            >
              <Button variant="accent" size="xl" className={`w-full shadow-glow ${linkZap ? "px-3 text-base" : ""}`}>
                {buttonLabel}
              </Button>
            </a>
          )}
          {linkZap && <div className={buttonUrl ? "shrink-0" : "flex-1"}>{botaoZap("xl", "WhatsApp", !!buttonUrl)}</div>}
        </div>
      )}
    </div>
  );
};

export default PropertyDetails;
