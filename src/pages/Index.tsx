import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PropertyCard } from "@/components/property/PropertyCard";
import { getPublishedProperties } from "@/services/publishService";
import { getBuilderLogoUrl } from "@/services/builderLogoService";
import HeroBanner from "@/components/HeroBanner";
import FaqSection from "@/components/FaqSection";
import { logVisit, isIpBlocked } from "@/services/visitorService";
import { ComoFunciona, Depoimentos, EntradaFacilitada, FaixaSimular } from "@/components/HomeSecoes";
import { getConfigsPublicas, numeroWhatsApp } from "@/services/publicSettingsService";
import { BarraFixaCelular } from "@/components/BarraFixaCelular";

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

  const { data: zap = "" } = useQuery({
    queryKey: ["whatsapp-numero"],
    queryFn: async () => numeroWhatsApp((await getConfigsPublicas()).whatsapp_numero),
    staleTime: 30 * 60 * 1000,
  });
  const linkZap = zap
    ? `https://wa.me/${zap}?text=${encodeURIComponent("Olá! Vi os modelos no Catálogo de Imóveis e quero saber mais.")}`
    : "";

  // Filtro por número de quartos (só aparece quando há mais de uma opção).
  const [quartos, setQuartos] = useState<number | null>(null);
  const opcoesQuartos = useMemo(
    () => [...new Set(properties.map((p) => p.bedrooms).filter((n) => n > 0))].sort((a, b) => a - b),
    [properties],
  );
  const visiveis = quartos === null ? properties : properties.filter((p) => p.bedrooms === quartos);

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

  const chip = (ativo: boolean) =>
    `min-h-[44px] px-4 rounded-full border-2 text-sm font-semibold transition-colors ${
      ativo ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border text-foreground hover:border-primary"
    }`;

  return (
    <div className="min-h-screen">
      <HeroBanner />

      {/* Properties Catalog */}
      <section id="modelos" className="bg-card/60 py-10 md:py-16">
        <div className="container mx-auto px-4">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5 md:mb-7">
            <div className="space-y-1.5">
              <h2 className="text-2xl md:text-[34px] font-bold text-foreground">Escolha o seu modelo</h2>
              <p className="text-muted-foreground text-[15px] md:text-base">Toque em um modelo para ver fotos, planta e detalhes.</p>
            </div>
            {!isLoading && !isError && (
              <span className="text-sm text-muted-foreground">
                {visiveis.length} {visiveis.length === 1 ? "modelo" : "modelos"}
              </span>
            )}
          </div>

          {opcoesQuartos.length > 1 && (
            <div role="group" aria-label="Filtrar por quartos" className="flex flex-wrap items-center gap-2 mb-5 md:mb-7">
              <span className="text-sm font-semibold text-muted-foreground mr-1">Quartos</span>
              <button type="button" className={chip(quartos === null)} aria-pressed={quartos === null} onClick={() => setQuartos(null)}>
                Todos
              </button>
              {opcoesQuartos.map((n) => (
                <button key={n} type="button" className={chip(quartos === n)} aria-pressed={quartos === n} onClick={() => setQuartos(n)}>
                  {n} {n === 1 ? "quarto" : "quartos"}
                </button>
              ))}
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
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
              <button onClick={() => window.location.reload()} className="btn-marca text-sm">
                Tentar novamente
              </button>
            </div>
          ) : properties.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted-foreground text-sm">Nenhum imóvel disponível no momento.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {visiveis.map((property, index) => (
                <PropertyCard
                  key={property.id}
                  property={{ ...property, cardImages: property.cardImages }}
                  builderLogoUrl={builderLogoUrl}
                  eager={index < 2}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <ComoFunciona />
      <EntradaFacilitada />
      <Depoimentos />
      <FaqSection />
      <FaixaSimular linkZap={linkZap} />

      <BarraFixaCelular simularUrl="/simulacao" linkZap={linkZap} />
    </div>
  );
};

export default Index;
