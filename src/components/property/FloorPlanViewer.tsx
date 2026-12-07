import { useState } from "react";
import { ZoomIn, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fotoProps, imgUrl, aoFalhar } from "@/lib/imagem";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

interface FloorPlanViewerProps {
  image: string;
  title: string;
}

export function FloorPlanViewer({ image, title }: FloorPlanViewerProps) {
  const [isZoomed, setIsZoomed] = useState(false);

  return (
    <>
      <div className="bg-card rounded-xl p-4 shadow-sm">
        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
          📐 Planta Baixa
        </h3>
        
        <div className="relative">
          <img
            {...fotoProps(image, [960, 1600], "(min-width: 1024px) 33vw, 100vw", 85)}
            alt={`Planta baixa - ${title}`}
            className="w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
            loading="lazy"
            decoding="async"
            onClick={() => setIsZoomed(true)}
          />
          <button
            onClick={() => setIsZoomed(true)}
            className="absolute top-3 right-3 bg-foreground/80 text-background p-2 rounded-lg hover:bg-foreground transition-colors"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-muted-foreground mt-3 text-center">
          Toque na imagem para ampliar
        </p>
      </div>

      {/* Zoom Modal */}
      <Dialog open={isZoomed} onOpenChange={setIsZoomed}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-foreground/95">
          <DialogTitle className="sr-only">Planta baixa - {title}</DialogTitle>
          <div className="relative w-full h-full flex items-center justify-center p-4">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 text-background hover:bg-background/20 z-10"
              onClick={() => setIsZoomed(false)}
            >
              <X className="w-6 h-6" />
            </Button>
            <img
              src={imgUrl(image, 2560, 90)}
              onError={aoFalhar(image)}
              alt={`Planta baixa - ${title}`}
              className="max-w-full max-h-[85vh] object-contain"
              decoding="async"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
