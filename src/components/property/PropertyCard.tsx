import { Link } from "react-router-dom";
import { Bed, Bath, Car, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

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
}

export function PropertyCard({ property }: PropertyCardProps) {
  const [builderLogoUrl, setBuilderLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchBuilderLogo = async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "builder_logo_url")
        .maybeSingle();
      
      if (data?.value) {
        setBuilderLogoUrl(data.value);
      }
    };
    fetchBuilderLogo();
  }, []);

  return (
    <article className="card-property">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={property.mainImage || "/placeholder.svg"}
          alt={property.title}
          className="w-full h-full object-cover"
        />
        {/* Builder Logo Overlay */}
        {builderLogoUrl && (
          <div className="absolute bottom-3 right-3 w-16 h-16 bg-background/80 rounded-lg p-1.5 shadow-lg backdrop-blur-sm">
            <img 
              src={builderLogoUrl} 
              alt="Construtora" 
              className="w-full h-full object-contain"
            />
          </div>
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
            {property.bedrooms} Quartos
          </span>
          <span className="chip text-xs">
            <Bath className="w-3.5 h-3.5" />
            {property.bathrooms} Banh.
          </span>
          <span className="chip text-xs">
            <Car className="w-3.5 h-3.5" />
            {property.parking} Vaga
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
