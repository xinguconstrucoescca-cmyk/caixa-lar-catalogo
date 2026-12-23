import { memo, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { fotoProps } from "@/lib/imagem";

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
    cardImages?: string[]; // up to 3 rotating images
    installmentValue?: string;
    installmentEnabled?: boolean;
  };
  builderLogoUrl?: string | null;
  eager?: boolean;
}

/** "Modelo 01 – 2 Quartos 1 Banheiro" → "Modelo 01" (o resto já aparece na ficha). */
export function nomeCurto(titulo: string): string {
  const m = titulo.match(/^\s*(modelo\s*\d+)/i);
  return m ? m[1].replace(/\s+/g, " ") : titulo.trim();
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

const PlaceholderImage = () => (
  <div className="w-full h-full bg-muted flex items-center justify-center">
    <svg className="w-16 h-16 text-muted-foreground/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
      <polyline strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} points="9 22 9 12 15 12 15 22" />
    </svg>
  </div>
);

function PropertyCardComponent({ property, builderLogoUrl, eager = false }: PropertyCardProps) {
  const images = property.cardImages?.length ? property.cardImages : (property.mainImage ? [property.mainImage] : []);
  const [current, setCurrent] = useState(0);
  const [visible, setVisible] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isVisibleRef = useRef(false);
  // Só baixa a próxima foto do rodízio depois que o card aparece na tela.
  const [jaVisto, setJaVisto] = useState(false);

  // Only rotate when card is visible in viewport (saves battery/CPU on mobile)
  useEffect(() => {
    if (images.length <= 1) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) setJaVisto(true);
      },
      { threshold: 0.3 }
    );
    if (containerRef.current) observer.observe(containerRef.current);

    // Stagger start by card index to avoid all cards switching at same time
    const offset = (property.id.charCodeAt(0) % 10) * 400;
    const startTimeout = setTimeout(() => {
      timerRef.current = setInterval(() => {
        if (!isVisibleRef.current) return;
        setVisible(false);
        setTimeout(() => {
          setCurrent((c) => (c + 1) % images.length);
          setVisible(true);
        }, 350);
      }, 3500);
    }, offset);

    return () => {
      clearTimeout(startTimeout);
      if (timerRef.current) clearInterval(timerRef.current);
      observer.disconnect();
    };
  }, [images.length, property.id]);

  const ficha = [
    plural(property.bedrooms, "quarto", "quartos"),
    plural(property.bathrooms, "banheiro", "banheiros"),
    plural(property.parking, "vaga", "vagas"),
    `${property.area} m²`,
  ].join(" · ");
  const setores = property.location.replace(/^\s*setor(es)?\s*:\s*/i, "").trim();

  return (
    <article className="card-property flex flex-col" ref={containerRef}>
      {/* Image Slideshow */}
      <Link to={`/imovel/${property.id}`} className="relative block aspect-[4/3] overflow-hidden bg-muted" tabIndex={-1} aria-hidden="true">
        {images.length > 0 ? (
          <>
            {/* Só a foto atual (e a próxima, quando o card já apareceu) ficam na página:
                antes todas as fotos de todos os cards eram baixadas de uma vez. */}
            {images.map((src, i) => (i === current || (jaVisto && i === (current + 1) % images.length)) && (
              <img
                key={src}
                {...fotoProps(src, [400, 640, 960], "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw")}
                alt=""
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-350"
                style={{ opacity: i === current ? (visible ? 1 : 0) : 0 }}
                width={400}
                height={300}
                loading={eager && i === 0 ? "eager" : "lazy"}
                decoding="async"
                fetchPriority={eager && i === 0 ? "high" : "auto"}
              />
            ))}
          </>
        ) : (
          <PlaceholderImage />
        )}

        {/* Dot indicators — only when multiple images */}
        {images.length > 1 && (
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1 z-10">
            {images.map((_, i) => (
              <span
                key={i}
                className={`block rounded-full shadow transition-all duration-300 ${
                  i === current ? "w-4 h-1.5 bg-white" : "w-1.5 h-1.5 bg-white/60"
                }`}
              />
            ))}
          </div>
        )}

        {/* Builder Logo */}
        {builderLogoUrl && (
          <img
            {...fotoProps(builderLogoUrl, [112], "56px", 85)}
            alt=""
            className="absolute bottom-3 right-3 w-14 h-14 object-contain drop-shadow-lg z-10"
            width={56}
            height={56}
            loading="lazy"
            decoding="async"
          />
        )}

        {property.priceRange && (
          <div className="absolute top-3 left-3 z-10">
            <span className="inline-block bg-white text-primary font-bold text-xs px-3 py-1.5 rounded-full shadow-sm">
              {property.priceRange}
            </span>
          </div>
        )}

        {/* Parcela inicial em destaque */}
        {property.installmentEnabled && property.installmentValue && (
          <div className="absolute top-3 right-3 z-10">
            <span className="flex flex-col items-center leading-tight bg-accent text-accent-foreground rounded-lg px-2.5 py-1 shadow-md">
              <span className="text-[9px] font-semibold uppercase tracking-wide">Parcela</span>
              <span className="text-xs font-bold">{property.installmentValue}</span>
            </span>
          </div>
        )}
      </Link>

      {/* Content */}
      <div className="p-4 md:p-5 flex flex-col gap-3 flex-1">
        <div className="space-y-1">
          <h3 className="font-bold text-xl text-foreground line-clamp-1">{nomeCurto(property.title)}</h3>
          <p className="text-sm text-muted-foreground">{ficha}</p>
        </div>
        {property.shortDescription && (
          <p className="text-sm text-foreground/80 line-clamp-2">{property.shortDescription}</p>
        )}
        {setores && (
          <p className="text-xs text-muted-foreground flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />
            <span className="line-clamp-2">Setores: {setores}</span>
          </p>
        )}

        <div className="flex gap-2.5 mt-auto pt-1">
          <Link
            to={`/imovel/${property.id}`}
            className="flex-1 text-center bg-primary text-primary-foreground rounded-xl py-3 font-semibold text-[15px] hover:bg-marca-verde-escuro transition-colors"
            aria-label={`Ver detalhes do ${nomeCurto(property.title)}`}
          >
            Ver detalhes
          </Link>
          <a
            href="/simulacao"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center border-2 border-primary text-primary rounded-xl py-2.5 font-semibold text-[15px] hover:bg-secondary transition-colors"
            aria-label={`Simular o ${nomeCurto(property.title)}`}
          >
            Simular
          </a>
        </div>
      </div>
    </article>
  );
}

export const PropertyCard = memo(PropertyCardComponent);
