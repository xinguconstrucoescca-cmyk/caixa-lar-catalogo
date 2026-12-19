import { useEffect, useRef, useState } from "react";
import { GripVertical, Loader2, Save, Eye, EyeOff, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface OrderItem {
  id: string;
  title: string;
  location: string;
  status: "active" | "inactive";
  mainImage: string;
  display_order: number;
}

async function fetchOrderItems(): Promise<OrderItem[]> {
  const { data, error } = await supabase
    .from("properties")
    .select("id, title, location, status, main_image, display_order")
    .order("display_order", { ascending: true, nullsFirst: false });
  if (error) return [];
  return (data || []).map((r) => ({
    id: r.id,
    title: r.title,
    location: r.location,
    status: r.status as "active" | "inactive",
    mainImage: (r.main_image as string) || "",
    display_order: r.display_order ?? 999,
  }));
}

async function saveOrder(items: OrderItem[]): Promise<boolean> {
  const updates = items.map((item, idx) =>
    supabase.from("properties").update({ display_order: idx }).eq("id", item.id)
  );
  const results = await Promise.all(updates);
  return results.every((r) => !r.error);
}

const CatalogOrderManager = () => {
  const { toast } = useToast();
  const [items, setItems] = useState<OrderItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Drag state
  const dragIndex = useRef<number | null>(null);
  const dragOverIndex = useRef<number | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  // Tela de toque: o arrastar nativo do navegador fica desligado (ele trava os toques
  // seguintes no celular); lá se arrasta pela alça ou se usam as setas.
  const [toque] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);

  useEffect(() => {
    fetchOrderItems().then((data) => {
      setItems(data);
      setIsLoading(false);
    });
  }, []);

  /* ── Drag handlers ── */
  const onDragStart = (idx: number) => {
    dragIndex.current = idx;
    setDraggingIdx(idx);
  };

  const onDragEnter = (idx: number) => {
    dragOverIndex.current = idx;
    setOverIdx(idx);
  };

  const onDragEnd = () => {
    const from = dragIndex.current;
    const to = dragOverIndex.current;
    if (from !== null && to !== null && from !== to) {
      setItems((prev) => {
        const next = [...prev];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
      });
      setDirty(true);
    }
    dragIndex.current = null;
    dragOverIndex.current = null;
    setDraggingIdx(null);
    setOverIdx(null);
  };

  const onDragOver = (e: React.DragEvent) => e.preventDefault();

  /* ── Celular: o arrastar do navegador (HTML5) não funciona com o dedo, então a
     alça (⋮⋮) usa eventos de ponteiro, que valem para toque e mouse. ── */
  const onGripDown = (e: React.PointerEvent, idx: number) => {
    if (e.pointerType === "mouse") return; // no computador o cartão inteiro já arrasta
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    onDragStart(idx);
    onDragEnter(idx);
  };
  const onGripMove = (e: React.PointerEvent) => {
    if (dragIndex.current === null) return;
    const alvo = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-ordem-idx]");
    if (alvo) onDragEnter(Number(alvo.dataset.ordemIdx));
  };
  const onGripUp = () => {
    if (dragIndex.current !== null) onDragEnd();
  };

  /* ── Setas: alternativa simples para subir/descer um modelo ── */
  const mover = (idx: number, d: -1 | 1) => {
    const to = idx + d;
    if (to < 0 || to >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDirty(true);
  };

  /* ── Save ── */
  const handleSave = async () => {
    setIsSaving(true);
    const ok = await saveOrder(items);
    setIsSaving(false);
    if (ok) {
      setDirty(false);
      toast({ title: "Ordem salva!", description: "O catálogo agora segue essa sequência." });
    } else {
      toast({ title: "Erro ao salvar ordem.", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Arraste os cartões (no celular, pela alça ⋮⋮) ou use as setas para definir a ordem do catálogo.
        </p>
        <Button
          size="sm"
          disabled={!dirty || isSaving}
          onClick={handleSave}
          className="gap-2 min-w-[110px]"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSaving ? "Salvando..." : "Salvar Ordem"}
        </Button>
      </div>

      <div className="space-y-2">
        {items.map((item, idx) => {
          const isDragging = draggingIdx === idx;
          const isOver = overIdx === idx && draggingIdx !== idx;
          const isInactive = item.status === "inactive";

          return (
            <div
              key={item.id}
              data-ordem-idx={idx}
              draggable={!toque}
              onDragStart={() => onDragStart(idx)}
              onDragEnter={() => onDragEnter(idx)}
              onDragEnd={onDragEnd}
              onDragOver={onDragOver}
              className={[
                "flex items-center gap-2 sm:gap-3 rounded-lg border bg-card p-2 sm:p-3 select-none transition-all",
                isDragging ? "opacity-40 scale-[0.98] border-dashed" : "opacity-100",
                isOver ? "border-primary border-2 shadow-md" : "border-border",
                isInactive ? "bg-muted/30" : "",
                "cursor-grab active:cursor-grabbing",
              ].join(" ")}
            >
              {/* Position badge */}
              <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>

              {/* Grip: no celular, segure e arraste por aqui */}
              <span
                className="shrink-0 -m-1 p-2 touch-none cursor-grab"
                onPointerDown={(e) => onGripDown(e, idx)}
                onPointerMove={onGripMove}
                onPointerUp={onGripUp}
                onPointerCancel={onGripUp}
                aria-hidden
              >
                <GripVertical className="w-5 h-5 text-muted-foreground/60" />
              </span>

              {/* Thumbnail */}
              <div className="w-12 h-12 rounded-md bg-muted overflow-hidden shrink-0">
                {item.mainImage && !item.mainImage.startsWith("data:") ? (
                  <img
                    src={item.mainImage}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground/40 text-xs">
                    sem foto
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold truncate ${isInactive ? "text-muted-foreground" : ""}`}>
                  {item.title}
                </p>
                <p className="text-xs text-muted-foreground truncate">{item.location}</p>
              </div>

              {/* Setas subir/descer */}
              <div className="flex flex-col shrink-0">
                <button type="button" className="p-1 rounded hover:bg-muted disabled:opacity-25" disabled={idx === 0}
                  onClick={() => mover(idx, -1)} title="Subir" aria-label={`Subir ${item.title}`}>
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button type="button" className="p-1 rounded hover:bg-muted disabled:opacity-25" disabled={idx === items.length - 1}
                  onClick={() => mover(idx, 1)} title="Descer" aria-label={`Descer ${item.title}`}>
                  <ArrowDown className="w-4 h-4" />
                </button>
              </div>

              {/* Status badge */}
              {isInactive ? (
                <Badge variant="secondary" className="text-xs gap-1 shrink-0 hidden min-[420px]:inline-flex">
                  <EyeOff className="w-3 h-3" /> Inativo
                </Badge>
              ) : (
                <Badge variant="default" className="text-xs gap-1 shrink-0 bg-green-600 hover:bg-green-600 hidden min-[420px]:inline-flex">
                  <Eye className="w-3 h-3" /> Ativo
                </Badge>
              )}
            </div>
          );
        })}
      </div>

      {dirty && (
        <p className="text-xs text-amber-600 text-center">
          ⚠ Alterações não salvas — clique em "Salvar Ordem" para confirmar.
        </p>
      )}
    </div>
  );
};

export default CatalogOrderManager;
