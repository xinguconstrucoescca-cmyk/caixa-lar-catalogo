import { useState, useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fotoProps, imgUrl, aoFalhar } from "@/lib/imagem";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

interface PropertyGalleryProps {
  images: string[];
  title: string;
}

export function PropertyGallery({ images, title }: PropertyGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [animating, setAnimating] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const goTo = useCallback(
    (index: number, dir: "next" | "prev") => {
      if (animating || images.length <= 1) return;
      setDirection(dir);
      setAnimating(true);
      setTimeout(() => {
        setCurrentIndex(index);
        setAnimating(false);
      }, 300);
    },
    [animating, images.length]
  );

  const nextImage = useCallback(() => {
    goTo((currentIndex + 1) % images.length, "next");
  }, [currentIndex, images.length, goTo]);

  const prevImage = useCallback(() => {
    goTo((currentIndex - 1 + images.length) % images.length, "prev");
  }, [currentIndex, images.length, goTo]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") nextImage();
      if (e.key === "ArrowLeft") prevImage();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [nextImage, prevImage]);

  // Touch / swipe support
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 40) {
      if (delta > 0) nextImage();
      else prevImage();
    }
    touchStartX.current = null;
  };

  if (!images.length) return null;

  const slideClass = animating
    ? direction === "next"
      ? "opacity-0 -translate-x-4"
      : "opacity-0 translate-x-4"
    : "opacity-100 translate-x-0";

  return (
    <>
      <div className="relative" ref={containerRef}>
        {/* Main Image */}
        <div
          className="relative aspect-[16/10] md:aspect-[16/9] overflow-hidden rounded-xl bg-muted select-none"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <img
            key={currentIndex}
            {...fotoProps(images[currentIndex], [640, 960, 1280, 1920], "(min-width: 1024px) 66vw, 100vw")}
            alt={`${title} - Imagem ${currentIndex + 1}`}
            className={`w-full h-full object-cover cursor-pointer transition-all duration-300 ease-out ${slideClass}`}
            width={1280}
            height={720}
            decoding="async"
            fetchPriority="high"
            onClick={() => setIsZoomed(true)}
          />

          {/* Zoom Button */}
          <button
            onClick={() => setIsZoomed(true)}
            aria-label="Ampliar imagem"
            className="absolute top-3 right-3 bg-black/60 text-white p-2 rounded-lg hover:bg-black/80 transition-colors backdrop-blur-sm"
          >
            <ZoomIn className="w-5 h-5" />
          </button>

          {/* Navigation Arrows */}
          {images.length > 1 && (
            <>
              <button
                onClick={prevImage}
                aria-label="Imagem anterior"
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full hover:bg-black/80 transition-all hover:scale-110 backdrop-blur-sm"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={nextImage}
                aria-label="Próxima imagem"
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/60 text-white p-2 rounded-full hover:bg-black/80 transition-all hover:scale-110 backdrop-blur-sm"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          {/* Dot indicators */}
          {images.length > 1 && images.length <= 10 && (
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex">
              {images.map((_, i) => (
                // Área de toque maior (p-2) que o pontinho visível, para acertar com o dedo.
                <button
                  key={i}
                  onClick={() => goTo(i, i > currentIndex ? "next" : "prev")}
                  aria-label={`Ir para imagem ${i + 1}`}
                  className="p-2 -mx-[1px] flex items-center justify-center"
                >
                  <span
                    className={`block rounded-full transition-all duration-300 ${
                      i === currentIndex ? "w-5 h-2 bg-white" : "w-2 h-2 bg-white/50 hover:bg-white/80"
                    }`}
                  />
                </button>
              ))}
            </div>
          )}

          {/* Counter for many images */}
          {images.length > 10 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/60 text-white px-3 py-1 rounded-full text-sm backdrop-blur-sm">
              {currentIndex + 1} / {images.length}
            </div>
          )}
        </div>

        {/* Thumbnails */}
        {images.length > 1 && (
          <div className="flex gap-2 mt-3 overflow-x-auto pb-2 scrollbar-hide">
            {images.map((image, index) => (
              <button
                key={index}
                onClick={() => goTo(index, index > currentIndex ? "next" : "prev")}
                aria-label={`Imagem ${index + 1}`}
                className={`flex-shrink-0 w-20 h-16 rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                  index === currentIndex
                    ? "border-accent scale-105 shadow-md"
                    : "border-transparent opacity-60 hover:opacity-90 hover:border-border"
                }`}
              >
                <img
                  {...fotoProps(image, [160], "80px")}
                  alt={`Miniatura ${index + 1}`}
                  className="w-full h-full object-cover"
                  width={80}
                  height={64}
                  loading="lazy"
                  decoding="async"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Zoom Modal */}
      <Dialog open={isZoomed} onOpenChange={setIsZoomed}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-black/95">
          <DialogTitle className="sr-only">{title} - Imagem ampliada</DialogTitle>
          <div className="relative w-full h-full flex items-center justify-center p-4">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 text-white hover:bg-white/20 z-10"
              onClick={() => setIsZoomed(false)}
            >
              <X className="w-6 h-6" />
            </Button>

            {images.length > 1 && (
              <>
                <button
                  onClick={prevImage}
                  aria-label="Imagem anterior"
                  className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/10 text-white p-3 rounded-full hover:bg-white/25 transition-colors z-10"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={nextImage}
                  aria-label="Próxima imagem"
                  className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/10 text-white p-3 rounded-full hover:bg-white/25 transition-colors z-10"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}

            <img
              key={`zoom-${currentIndex}`}
              src={imgUrl(images[currentIndex], 1920, 85)}
              onError={aoFalhar(images[currentIndex])}
              alt={`${title} - Ampliada`}
              className="max-w-full max-h-[85vh] object-contain transition-opacity duration-200"
              decoding="async"
            />

            {images.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/80 text-sm">
                {currentIndex + 1} / {images.length}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
