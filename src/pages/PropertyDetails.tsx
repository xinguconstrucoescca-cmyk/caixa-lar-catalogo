import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Bed, Bath, Car, Ruler, MapPin, Loader2 } from "lucide-react";
import { getPublishedPropertyById, getPublishedSimulationConfig, PublishedProperty } from "@/services/publishService";
import { PropertyGallery } from "@/components/property/PropertyGallery";
import { FloorPlanViewer } from "@/components/property/FloorPlanViewer";
import { Button } from "@/components/ui/button";
import { RichTextRenderer } from "@/components/ui/rich-text-renderer";

const PropertyDetails = () => {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<PublishedProperty | null>(null);
  const [simulationConfig, setSimulationConfig] = useState({ label: "Simular Financiamento", url: "" });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) {
        setIsLoading(false);
        return;
      }

      try {
        const [propertyData, configData] = await Promise.all([
          getPublishedPropertyById(id),
          getPublishedSimulationConfig(),
        ]);

        setProperty(propertyData);
        setSimulationConfig(configData);
      } catch (error) {
        console.error("Error fetching property:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id]);

  if (isLoading) {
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

  const specs = [
    { icon: Bed, label: "Quartos", value: property.bedrooms },
    { icon: Bath, label: "Banheiros", value: property.bathrooms },
    { icon: Car, label: "Vagas", value: property.parking },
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
                Simule o financiamento deste imóvel e descubra as melhores condições com a CAIXA.
              </p>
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
            </div>
          </div>
        </div>
      </div>

      {/* Floating CTA - Mobile */}
      <div className="floating-cta lg:hidden">
        <a
          href={buttonUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block"
        >
          <Button variant="accent" size="xl" className="w-full shadow-glow">
            {buttonLabel}
          </Button>
        </a>
      </div>
    </div>
  );
};

export default PropertyDetails;
