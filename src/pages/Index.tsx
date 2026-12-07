import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PropertyCard } from "@/components/property/PropertyCard";
import { getPublishedProperties } from "@/services/publishService";
import { getBuilderLogoUrl } from "@/services/builderLogoService";
import HeroBanner from "@/components/HeroBanner";
import FaqSection from "@/components/FaqSection";
import { logVisit, isIpBlocked } from "@/services/visitorService";

const PropertySkeleton = () => (
  <div className="card-property animate-pulse">
    <div className="aspect-[4/3] bg-muted" />
    <div className="p-4 space-y-3">
      <div className="h-5 bg-muted rounded w-3/4" />
      <div className="h-4 bg-muted rounded w-full" />
      <div className="h-4 bg-muted rounded w-2/3" />
      <div className="flex gap-2">
        <div className="h-6 bg-muted rounded w-16" />
        <div className="h-6 bg-muted rounded w-16" />
        <div className="h-6 bg-muted rounded w-16" />
      </div>
      <div className="h-9 bg-muted rounded w-full mt-2" />
    </div>
  </div>
);

const Index = () => {
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    logVisit("/");
    isIpBlocked().then(setBlocked);
  }, []);

  const { data: properties = [], isLoading, isError } = useQuery({
    queryKey: ["published-properties"],
    queryFn: getPublishedProperties,
    staleTime: 2 * 60 * 1000,   // 2 min cache
    gcTime: 10 * 60 * 1000,     // keep in memory 10 min
    retry: 2,                   // retry on transient timeout instead of showing empty
    retryDelay: 800,
  });

  const { data: builderLogoUrl = null } = useQuery({
    queryKey: ["builder-logo"],
    queryFn: getBuilderLogoUrl,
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

  return (
    <div className="min-h-screen">
      <HeroBanner />

      {/* Properties Catalog */}
      <section className="container mx-auto px-3 sm:px-4 py-6 md:py-8">
        <div className="flex items-center justify-between mb-4 md:mb-6">
          <h2 className="text-lg md:text-2xl font-bold text-foreground">Modelos Disponíveis</h2>
          {!isLoading && <span className="chip">{properties.length} imóveis</span>}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
            {/* 4 skeletons on mobile, 6 on larger screens */}
            {Array.from({ length: 4 }).map((_, i) => (
              <PropertySkeleton key={i} />
            ))}
            <div className="hidden sm:block"><PropertySkeleton /></div>
            <div className="hidden lg:block"><PropertySkeleton /></div>
          </div>
        ) : isError ? (
          <div className="text-center py-10">
            <p className="text-muted-foreground text-sm mb-4">
              Não foi possível carregar os imóveis. Verifique sua conexão.
            </p>
            <button onClick={() => window.location.reload()} className="btn-caixa text-sm">
              Tentar novamente
            </button>
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-muted-foreground text-sm">Nenhum imóvel disponível no momento.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
            {properties.map((property, index) => (
              <PropertyCard
                key={property.id}
                property={{ ...property, cardImages: property.cardImages }}
                builderLogoUrl={builderLogoUrl}
                eager={index < 2}
              />
            ))}
          </div>
        )}
      </section>

      <FaqSection />

      {/* CTA Section */}
      <section className="bg-primary text-primary-foreground py-10 md:py-12">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-lg md:text-2xl font-bold mb-2 md:mb-3">Pronto para realizar seu sonho?</h2>
          <p className="text-sm opacity-80 mb-5 md:mb-6 max-w-lg mx-auto">
            Entre em contato conosco e descubra as melhores condições de financiamento habitacional.
          </p>
          <a
            href="/simulacao"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block btn-caixa-accent text-sm md:text-base"
          >
            Simular Financiamento
          </a>
        </div>
      </section>
    </div>
  );
};

export default Index;
