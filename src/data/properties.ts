import modelo1 from "@/assets/properties/modelo-1.jpeg";
import modelo3 from "@/assets/properties/modelo-3.jpeg";
import modelo4 from "@/assets/properties/modelo-4.jpeg";
import modelo7 from "@/assets/properties/modelo-7.jpeg";
import modelo8 from "@/assets/properties/modelo-8.jpeg";
import modelo9 from "@/assets/properties/modelo-9.jpeg";
import planta1to4 from "@/assets/floorplans/planta-modelos-1-4.jpeg";
import planta5to9 from "@/assets/floorplans/planta-modelos-5-9.jpeg";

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
  floorPlanImage?: string;
  status: "active" | "inactive";
  simulationButtonLabel?: string;
  simulationButtonUrl?: string;
}

export interface SimulationConfig {
  defaultLabel: string;
  defaultUrl: string;
}

export const simulationConfig: SimulationConfig = {
  defaultLabel: "Simular Financiamento",
  defaultUrl: "https://www8.caixa.gov.br/siopiinternet-web/simulaOperacaoInternet.do?method=inicializarCasoUso",
};

export const properties: Property[] = [
  {
    id: "modelo-01",
    title: "Modelo 01 – Casa Contemporânea",
    shortDescription: "Casa moderna com acabamento premium em concreto e madeira.",
    fullDescription: "Esta casa contemporânea combina elegância e funcionalidade com acabamento em concreto aparente e detalhes em madeira natural. O projeto privilegia a iluminação natural e integração dos ambientes, ideal para famílias que buscam conforto e design moderno. Conta com área de churrasqueira coberta, jardim frontal paisagístico e garagem coberta.",
    location: "Setor Residencial Norte, Cidade Exemplo - GO",
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    area: 65,
    priceRange: "A partir de R$ 185.000",
    mainImage: modelo1,
    galleryImages: [modelo1],
    floorPlanImage: planta1to4,
    status: "active",
  },
  {
    id: "modelo-03",
    title: "Modelo 03 – Design Vertical",
    shortDescription: "Projeto moderno com fachada em concreto e painel de madeira vertical.",
    fullDescription: "O Modelo 03 apresenta um design arrojado com destaque para o painel vertical em madeira cumaru que contrasta com a fachada em concreto. O interior conta com pé-direito alto na sala, ampla integração entre cozinha e sala, e dormitórios bem posicionados para garantir privacidade e ventilação cruzada.",
    location: "Residencial Park Sul, Cidade Exemplo - GO",
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    area: 65,
    priceRange: "A partir de R$ 195.000",
    mainImage: modelo3,
    galleryImages: [modelo3],
    floorPlanImage: planta1to4,
    status: "active",
  },
  {
    id: "modelo-04",
    title: "Modelo 04 – Fachada Premium",
    shortDescription: "Casa com revestimento em madeira natural e acabamento sofisticado.",
    fullDescription: "O Modelo 04 é perfeito para quem busca sofisticação e aconchego. A fachada com painel em madeira natural ripada traz calor e elegância ao projeto. Internamente, os espaços são otimizados para proporcionar praticidade no dia a dia, com lavanderia coberta e área gourmet integrada.",
    location: "Jardim das Palmeiras, Cidade Exemplo - GO",
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    area: 65,
    priceRange: "A partir de R$ 199.000",
    mainImage: modelo4,
    galleryImages: [modelo4],
    floorPlanImage: planta1to4,
    status: "active",
  },
  {
    id: "modelo-07",
    title: "Modelo 07 – Fachada 3D Azul",
    shortDescription: "Design diferenciado com revestimento 3D em azul petróleo.",
    fullDescription: "O Modelo 07 se destaca pela fachada com revestimento 3D em tom azul petróleo, criando um visual único e contemporâneo. A planta privilegia espaços amplos e funcionais, com dois dormitórios confortáveis, sala integrada à cozinha e varanda coberta que pode ser convertida em espaço gourmet.",
    location: "Setor Central, Cidade Exemplo - GO",
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    area: 70,
    priceRange: "A partir de R$ 210.000",
    mainImage: modelo7,
    galleryImages: [modelo7],
    floorPlanImage: planta5to9,
    status: "active",
  },
  {
    id: "modelo-08",
    title: "Modelo 08 – Minimalista Elegante",
    shortDescription: "Linhas retas e acabamento em textura marmorizada.",
    fullDescription: "O Modelo 08 apresenta uma estética minimalista com fachada em textura marmorizada que remete ao mármore travertino. O projeto valoriza a simplicidade e a elegância, com aberturas estratégicas que garantem ótima iluminação natural. Interior com layout funcional e espaços bem dimensionados.",
    location: "Vila Nova, Cidade Exemplo - GO",
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    area: 70,
    priceRange: "A partir de R$ 205.000",
    mainImage: modelo8,
    galleryImages: [modelo8],
    floorPlanImage: planta5to9,
    status: "active",
  },
  {
    id: "modelo-09",
    title: "Modelo 09 – Revestimento Madeirado",
    shortDescription: "Casa com fachada inteira em madeira e visual rústico moderno.",
    fullDescription: "O Modelo 09 traz uma proposta de fachada totalmente revestida em madeira, criando um visual rústico e aconchegante. Ideal para quem aprecia a natureza e busca uma casa com personalidade única. A planta interna oferece dois dormitórios espaçosos, banheiro social, cozinha integrada e lavanderia externa coberta.",
    location: "Residencial Bosque Verde, Cidade Exemplo - GO",
    bedrooms: 2,
    bathrooms: 1,
    parking: 1,
    area: 70,
    priceRange: "A partir de R$ 215.000",
    mainImage: modelo9,
    galleryImages: [modelo9],
    floorPlanImage: planta5to9,
    status: "active",
  },
];

export const getActiveProperties = () => properties.filter((p) => p.status === "active");

export const getPropertyById = (id: string) => properties.find((p) => p.id === id);
