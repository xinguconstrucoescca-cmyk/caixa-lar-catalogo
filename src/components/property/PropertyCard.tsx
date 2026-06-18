import { memo } from "react";
import { Link } from "react-router-dom";
import { Bed, Bath, Car, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PropertyCardProps {
  property: {
    id: string;
    title: string;
    shortDescription: string;
    location: string;
    bedrooms: number;
    bathrooms: number;
    parking: number;
    area: number;
    priceRange?: string;
    mainImage: string;
  };
  builderLogoUrl?: string | null;
  eager?: boolean;
}

function PropertyCardComponent({ property, builderLogoUrl, eager = false }: PropertyCardProps) {
  return (
    <article className="card-property">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden">
        {property.mainImage ? (
          <img
            src={property.mainImage}
            alt={property.title}
            className="w-full h-full object-cover"
            width={400}
            height={300}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={eager ? "high" : "auto"}
          />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center">
            <svg className="w-16 h-16 text-muted-foreground/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              <polyline strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
        )}
        {/* Builder Logo Overlay */}
        {builderLogoUrl && (
          <img
            src={builderLogoUrl}
            alt="Construtora"
            className="absolute bottom-3 right-3 w-16 h-16 object-contain drop-shadow-lg"
            width={64}
            height={64}
            loading="lazy"
            decoding="async"
          />
        )}
        {property.priceRange && (
          <div className="absolute top-3 left-3">
            <span className="chip-accent font-semibold text-xs">
              {property.priceRange}
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <h3 className="font-bold text-lg text-foreground line-clamp-1">
          {property.title}
        </h3>

        <p className="text-muted-foreground text-sm line-clamp-2">
          {property.shortDescription}
        </p>

        {/* Info Chips */}
        <div className="flex flex-wrap gap-2">
          <span className="chip text-xs">
            <Bed className="w-3.5 h-3.5" />
            {property.bedrooms} {property.bedrooms === 1 ? "Quarto" : "Quartos"}
          </span>
          <span className="chip text-xs">
            <Bath className="w-3.5 h-3.5" />
            {property.bathrooms} {property.bathrooms === 1 ? "Banheiro" : "Banheiros"}
          </span>
          <span className="chip text-xs">
            <Car className="w-3.5 h-3.5" />
            {property.parking} {property.parking === 1 ? "Vaga" : "Vagas"}
          </span>
          <span className="chip text-xs">
            <Ruler className="w-3.5 h-3.5" />
            {property.area}m²
          </span>
        </div>

        {/* Location */}
        <p className="text-xs text-muted-foreground truncate">
          📍 {property.location}
        </p>

        {/* CTA */}
        <Link to={`/imovel/${property.id}`} className="block">
          <Button className="w-full btn-caixa">
            Ver Detalhes
          </Button>
        </Link>
      </div>
    </article>
  );
}

export const PropertyCard = memo(PropertyCardComponent);
