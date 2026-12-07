import { useEffect, useRef, useState } from "react";
import { getConfigsPublicas } from "@/services/publicSettingsService";
import { fotoProps } from "@/lib/imagem";

const FALLBACK = "/hero-banner-optimized.webp";
const INTERVAL_MS = 4000;

// Fetch hero images once and cache in module scope to avoid re-fetching on navigation
let cachedImages: string[] | null = null;

async function loadHeroImages(): Promise<string[]> {
  if (cachedImages) return cachedImages;

  try {
    // Configurações públicas (a tabela app_settings só é legível por admins).
    const valor = (await getConfigsPublicas()).hero_images;

    if (valor) {
      const parsed = JSON.parse(valor);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Filter out base64 strings — only use real URLs
        const urls = parsed.filter((u: string) => typeof u === "string" && u.startsWith("http"));
        if (urls.length > 0) {
          cachedImages = urls;
          return urls;
        }
      }
    }
  } catch {
    // sem configuração: usa o banner padrão
  }

  cachedImages = [FALLBACK];
  return cachedImages;
}

const HeroBanner = () => {
  // Start with fallback immediately — no blank screen on mobile
  const [images, setImages] = useState<string[]>([FALLBACK]);
  const [current, setCurrent] = useState(0);
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load custom images in background after initial render
  useEffect(() => {
    loadHeroImages().then((imgs) => {
      if (imgs.length > 0 && imgs[0] !== FALLBACK) setImages(imgs);
      else if (imgs.length > 1) setImages(imgs);
    });
  }, []);

  useEffect(() => {
    if (images.length <= 1) return;
    timerRef.current = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setCurrent((c) => (c + 1) % images.length);
        setVisible(true);
      }, 400);
    }, INTERVAL_MS);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [images]);

  const goTo = (i: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setVisible(false);
    setTimeout(() => { setCurrent(i); setVisible(true); }, 400);
  };

  return (
    <section className="relative h-52 sm:h-64 md:h-80 overflow-hidden bg-primary">
      <img
        {...fotoProps(images[current], [640, 1280, 1920], "100vw")}
        alt="Banner principal"
        className="w-full h-full object-cover transition-opacity duration-400"
        style={{ opacity: visible ? 1 : 0 }}
        width={1920}
        height={640}
        fetchPriority="high"
        decoding="async"
      />
      <div className="absolute inset-0 bg-gradient-hero opacity-60" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center text-primary-foreground px-4 max-w-lg">
          <h1 className="text-xl sm:text-2xl md:text-4xl font-bold mb-1 md:mb-2 leading-tight">
            Catálogo de Imóveis
          </h1>
          <p className="text-xs sm:text-sm md:text-lg opacity-90">
            Realize o sonho da casa própria com financiamento habitacional
          </p>
        </div>
      </div>

      {images.length > 1 && (
        /* Each dot has a 44×44px touch area around a small visual indicator */
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex">
          {images.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Imagem ${i + 1}`}
              className="flex items-center justify-center w-10 h-11"
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  i === current ? "w-4 h-2 bg-white" : "w-2 h-2 bg-white/50"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export default HeroBanner;
