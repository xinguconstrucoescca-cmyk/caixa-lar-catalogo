export interface Property {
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
  mainImage: string;
  galleryImages: string[];
  /** Até 3 fotos exibidas no card do catálogo (coluna card_image_urls). */
  cardImageUrls?: string[];
  floorPlanImage?: string;
  status: "active" | "inactive";
  simulationButtonLabel?: string;
  simulationButtonUrl?: string;
  installmentValue?: string;
  installmentEnabled?: boolean;
}

export interface SimulationConfig {
  defaultLabel: string;
  defaultUrl: string;
}

export const simulationConfig: SimulationConfig = {
  defaultLabel: "Simular Financiamento",
  defaultUrl:
    "https://www8.caixa.gov.br/siopiinternet-web/simulaOperacaoInternet.do?method=inicializarCasoUso",
};
