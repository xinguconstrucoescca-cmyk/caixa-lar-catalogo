import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const FALLBACK = "/hero-banner-optimized.webp";
const INTERVAL_MS = 4000;

async function fetchHeroImages(): Promise<string[]> {
  const { data } = await supabase
    .from("app_settings")
    .select("published_value")
    .eq("key", "hero_images")
    .maybeSingle();

  if (data?.published_value) {
    try {
      const parsed = JSON.parse(data.published_value);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }

  // fallback: try draft value
  const { data: draft } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "hero_images")
    .maybeSingle();

  if (draft?.value) {
    try {
      const parsed = JSON.parse(draft.value);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }

  return [FALLBACK];
}

const HeroBanner = () => {
  const [current, setCurrent] = useState(0);
  const [fading, setFading] = useState(false);

  const { data: images = [FALLBACK] } = useQuery({
    queryKey: ["hero-images"],
    queryFn: fetchHeroImages,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = setInterval(() => {
      setFading(true);
      setTimeout(() => {
        setCurrent((c) => (c + 1) % images.length);
        setFading(false);
      }, 500);
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [images]);

  return (
    <section className="relative h-64 md:h-80 overflow-hidden">
      <img
        key={current}
        src={images[current]}
        alt="Banner principal"
        className="w-full h-full object-cover absolute inset-0 transition-opacity duration-500"
        style={{ opacity: fading ? 0 : 1 }}
        fetchPriority={current === 0 ? "high" : undefined}
      />
      <div className="absolute inset-0 bg-gradient-hero opacity-60" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center text-primary-foreground px-4">
          <h1 className="text-2xl md:text-4xl font-bold mb-2">Catálogo de Imóveis</h1>
          <p className="text-sm md:text-lg opacity-90">Realize o sonho da casa própria com a CAIXA</p>
        </div>
      </div>

      {/* Dots indicator */}
      {images.length > 1 && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {images.map((_, i) => (
            <button
              key={i}
              onClick={() => { setFading(true); setTimeout(() => { setCurrent(i); setFading(false); }, 500); }}
              className={`w-2 h-2 rounded-full transition-all ${i === current ? "bg-white scale-125" : "bg-white/50"}`}
              aria-label={`Ir para imagem ${i + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default HeroBanner;
