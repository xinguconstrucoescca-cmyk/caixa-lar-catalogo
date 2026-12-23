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

  const vantagens = ["FGTS na entrada", "Entrada em até 12x no cartão", "Seu lote ou veículo na entrada"];

  return (
    <section className="container mx-auto px-4 pt-6 pb-8 md:pt-12 md:pb-14">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 items-center">
        <div className="flex flex-col gap-4 md:gap-5 min-w-0">
          <span className="self-start bg-secondary text-secondary-foreground font-semibold text-xs md:text-sm px-3.5 py-1.5 rounded-full">
            Modelos 2027 · casa nova, pronta pra financiar
          </span>
          <h1 className="text-[28px] leading-[1.12] sm:text-4xl lg:text-[52px] lg:leading-[1.08] font-bold text-foreground">
            Sua casa nova em São Félix do Xingu, com entrada que cabe no bolso.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground max-w-xl">
            Escolha o modelo, veja fotos e planta, e faça a simulação em poucos minutos, pelo celular.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href="/simulacao"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none text-center bg-accent text-accent-foreground rounded-xl px-6 py-3.5 font-bold text-base shadow-md hover:brightness-95 transition"
            >
              Simular agora
            </a>
            <a
              href="#modelos"
              className="flex-1 sm:flex-none text-center border-2 border-primary text-primary rounded-xl px-6 py-3 font-semibold text-base hover:bg-secondary transition-colors"
            >
              Ver modelos
            </a>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {vantagens.map((v) => (
              <li key={v} className="flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="hsl(var(--primary))" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                {v}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative h-64 sm:h-80 lg:h-[460px] rounded-[26px] overflow-hidden bg-muted">
          <img
            {...fotoProps(images[current], [640, 1280, 1920], "(min-width: 1024px) 50vw, 100vw")}
            alt="Casas do catálogo"
            className="w-full h-full object-cover transition-opacity duration-400"
            style={{ opacity: visible ? 1 : 0 }}
            width={1280}
            height={920}
            fetchPriority="high"
            decoding="async"
          />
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
                    className={`block rounded-full shadow transition-all duration-300 ${
                      i === current ? "w-4 h-2 bg-white" : "w-2 h-2 bg-white/60"
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
