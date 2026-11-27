import { useEffect, useState } from "react";
import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp, Eye, EyeOff, Pencil, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  getAllFaqs, createFaq, updateFaq, deleteFaq, reorderFaqs, FaqItem,
} from "@/services/faqService";

const EMPTY = { question: "", answer: "" };

const FaqManager = () => {
  const { toast } = useToast();
  const [items, setItems] = useState<FaqItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newForm, setNewForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(EMPTY);

  const load = async () => {
    setIsLoading(true);
    setItems(await getAllFaqs());
    setIsLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    if (!newForm.question.trim() || !newForm.answer.trim()) {
      toast({ title: "Preencha pergunta e resposta.", variant: "destructive" });
      return;
    }
    const created = await createFaq(newForm.question.trim(), newForm.answer.trim(), items.length);
    if (created) {
      setItems((prev) => [...prev, created]);
      setNewForm(EMPTY);
      setAdding(false);
      toast({ title: "Pergunta adicionada!" });
    } else {
      toast({ title: "Erro ao salvar.", variant: "destructive" });
    }
  };

  const handleToggleActive = async (item: FaqItem) => {
    const ok = await updateFaq(item.id, { active: !item.active });
    if (ok) setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, active: !i.active } : i));
  };

  const startEdit = (item: FaqItem) => {
    setEditingId(item.id);
    setEditForm({ question: item.question, answer: item.answer });
  };

  const cancelEdit = () => { setEditingId(null); setEditForm(EMPTY); };

  const saveEdit = async (id: string) => {
    if (!editForm.question.trim() || !editForm.answer.trim()) return;
    const ok = await updateFaq(id, { question: editForm.question.trim(), answer: editForm.answer.trim() });
    if (ok) {
      setItems((prev) => prev.map((i) => i.id === id ? { ...i, ...editForm } : i));
      cancelEdit();
      toast({ title: "Pergunta atualizada!" });
    } else {
      toast({ title: "Erro ao salvar.", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remover esta pergunta?")) return;
    const ok = await deleteFaq(id);
    if (ok) {
      const updated = items.filter((i) => i.id !== id).map((i, idx) => ({ ...i, position: idx }));
      setItems(updated);
      reorderFaqs(updated.map(({ id, position }) => ({ id, position })));
      toast({ title: "Pergunta removida." });
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= items.length) return;
    const updated = [...items];
    [updated[index], updated[next]] = [updated[next], updated[index]];
    const reordered = updated.map((item, idx) => ({ ...item, position: idx }));
    setItems(reordered);
    await reorderFaqs(reordered.map(({ id, position }) => ({ id, position })));
  };

  if (isLoading) return <div className="py-6 text-sm text-muted-foreground">Carregando FAQ...</div>;

  return (
    <div className="space-y-3">
      {/* Items list */}
      {items.map((item, index) => (
        <div
          key={item.id}
          className={`border rounded-lg bg-card transition-opacity ${!item.active ? "opacity-50" : ""}`}
        >
          {editingId === item.id ? (
            /* ── Edit mode ── */
            <div className="p-4 space-y-2">
              <Input
                value={editForm.question}
                onChange={(e) => setEditForm((f) => ({ ...f, question: e.target.value }))}
                placeholder="Pergunta"
                className="font-semibold"
              />
              <Textarea
                value={editForm.answer}
                onChange={(e) => setEditForm((f) => ({ ...f, answer: e.target.value }))}
                placeholder="Resposta"
                rows={3}
                className="text-sm resize-none"
              />
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" size="sm" onClick={cancelEdit}><X className="w-4 h-4" /></Button>
                <Button size="sm" onClick={() => saveEdit(item.id)}><Check className="w-4 h-4 mr-1" /> Salvar</Button>
              </div>
            </div>
          ) : (
            /* ── View mode ── */
            <div className="flex items-start gap-2 p-3">
              {/* Reorder buttons */}
              <div className="flex flex-col gap-0.5 pt-0.5 shrink-0">
                <button
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-20"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40 mx-auto" />
                <button
                  onClick={() => move(index, 1)}
                  disabled={index === items.length - 1}
                  className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-20"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold leading-snug">{item.question}</p>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.answer}</p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 shrink-0">
                {!item.active && <Badge variant="secondary" className="text-[10px]">Oculta</Badge>}
                <Button
                  variant="ghost" size="icon"
                  className="h-9 w-9 sm:h-7 sm:w-7 text-muted-foreground hover:text-foreground"
                  title={item.active ? "Ocultar" : "Mostrar"}
                  onClick={() => handleToggleActive(item)}
                >
                  {item.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </Button>
                <Button
                  variant="ghost" size="icon"
                  className="h-9 w-9 sm:h-7 sm:w-7 text-muted-foreground hover:text-foreground"
                  onClick={() => startEdit(item)}
                >
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost" size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  onClick={() => handleDelete(item.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Add new */}
      {adding ? (
        <div className="border rounded-lg bg-card p-4 space-y-2">
          <Input
            autoFocus
            value={newForm.question}
            onChange={(e) => setNewForm((f) => ({ ...f, question: e.target.value }))}
            placeholder="Digite a pergunta..."
            className="font-semibold"
          />
          <Textarea
            value={newForm.answer}
            onChange={(e) => setNewForm((f) => ({ ...f, answer: e.target.value }))}
            placeholder="Digite a resposta..."
            rows={3}
            className="text-sm resize-none"
          />
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={() => { setAdding(false); setNewForm(EMPTY); }}>
              <X className="w-4 h-4 mr-1" /> Cancelar
            </Button>
            <Button size="sm" onClick={handleAdd}>
              <Check className="w-4 h-4 mr-1" /> Adicionar
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" className="w-full gap-2 border-dashed" onClick={() => setAdding(true)}>
          <Plus className="w-4 h-4" /> Adicionar Pergunta
        </Button>
      )}
    </div>
  );
};

export default FaqManager;
