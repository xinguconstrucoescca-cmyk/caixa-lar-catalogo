import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { PropertyCard } from "@/components/property/PropertyCard";
import { getPublishedProperties, PublishedProperty } from "@/services/publishService";
import heroBanner from "@/assets/hero-banner.png";

const Index = () => {
  const [properties, setProperties] = useState<PublishedProperty[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const publishedProperties = await getPublishedProperties();
        setProperties(publishedProperties);
      } catch (error) {
        console.error("Error fetching properties:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProperties();
  }, []);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative h-64 md:h-80 overflow-hidden">
        <img
          src={heroBanner}
          alt="Caixa - A maior parceira da habitação do Brasil"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-hero opacity-60" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-primary-foreground px-4">
            <h1 className="text-2xl md:text-4xl font-bold mb-2">
              Catálogo de Imóveis
            </h1>
            <p className="text-sm md:text-lg opacity-90">
              Realize o sonho da casa própria com a CAIXA
            </p>
          </div>
        </div>
      </section>

      {/* Properties Catalog */}
      <section className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl md:text-2xl font-bold text-foreground">
            Modelos Disponíveis
          </h2>
          <span className="chip">
            {properties.length} imóveis
          </span>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Property Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>

            {properties.length === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground">
                  Nenhum imóvel disponível no momento.
                </p>
              </div>
            )}
          </>
        )}
      </section>

      {/* CTA Section */}
      <section className="bg-primary text-primary-foreground py-12">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-xl md:text-2xl font-bold mb-3">
            Pronto para realizar seu sonho?
          </h2>
          <p className="text-sm md:text-base opacity-80 mb-6 max-w-lg mx-auto">
            Entre em contato conosco e descubra as melhores condições de financiamento pela CAIXA.
          </p>
          <a
            href="https://www8.caixa.gov.br/siopiinternet-web/simulaOperacaoInternet.do?method=inicializarCasoUso"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block btn-caixa-accent"
          >
            Simular Financiamento
          </a>
        </div>
      </section>
    </div>
  );
};

export default Index;
