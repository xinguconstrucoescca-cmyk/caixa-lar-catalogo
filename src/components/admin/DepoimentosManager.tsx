import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  CHAVE_DEPOIMENTOS,
  Depoimento,
  MAX_DEPOIMENTOS,
  apagarFotoDepoimento,
  enviarFotoDepoimento,
  lerDepoimentos,
  salvarDepoimentos,
} from "@/services/depoimentosService";

const novoId = () => `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * Depoimentos da página inicial: foto do cliente, frase, nome e um detalhe
 * (modelo/setor). A seção só aparece no site quando há depoimento ativo.
 */
const DepoimentosManager = () => {
  const { toast } = useToast();
  const [lista, setLista] = useState<Depoimento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [alterado, setAlterado] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const alvoFoto = useRef<string | null>(null);
  // Fotos trocadas/removidas: só são apagadas do Storage depois de salvar.
  const paraApagar = useRef<string[]>([]);

  useEffect(() => {
    supabase
      .from("app_settings")
      .select("value")
      .eq("key", CHAVE_DEPOIMENTOS)
      .maybeSingle()
      .then(({ data }) => {
        setLista(lerDepoimentos(data?.value));
        setCarregando(false);
      });
  }, []);

  const mudar = (id: string, campos: Partial<Depoimento>) => {
    setLista((l) => l.map((d) => (d.id === id ? { ...d, ...campos } : d)));
    setAlterado(true);
  };

  const adicionar = () => {
    setLista((l) => [...l, { id: novoId(), foto: "", frase: "", nome: "", detalhe: "", ativo: true }]);
    setAlterado(true);
  };

  const remover = (d: Depoimento) => {
    if (d.foto) paraApagar.current.push(d.foto);
    setLista((l) => l.filter((x) => x.id !== d.id));
    setAlterado(true);
  };

  const mover = (i: number, passo: -1 | 1) => {
    setLista((l) => {
      const j = i + passo;
      if (j < 0 || j >= l.length) return l;
      const c = [...l];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
    setAlterado(true);
  };

  const escolherFoto = (id: string) => {
    alvoFoto.current = id;
    inputRef.current?.click();
  };

  const aoEscolherFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    const id = alvoFoto.current;
    e.target.value = "";
    if (!arquivo || !id) return;
    setEnviando(id);
    try {
      const url = await enviarFotoDepoimento(arquivo);
      const antiga = lista.find((d) => d.id === id)?.foto;
      if (antiga) paraApagar.current.push(antiga);
      mudar(id, { foto: url });
    } catch {
      toast({ title: "Erro ao enviar a foto", description: "Tente de novo.", variant: "destructive" });
    } finally {
      setEnviando(null);
    }
  };

  const salvar = async () => {
    const incompleto = lista.find((d) => !d.frase.trim() || !d.nome.trim());
    if (incompleto) {
      toast({ title: "Falta preencher", description: "Todo depoimento precisa da frase e do nome do cliente.", variant: "destructive" });
      return;
    }
    setSalvando(true);
    try {
      await salvarDepoimentos(lista);
      const usadas = new Set(lista.map((d) => d.foto));
      await Promise.all(paraApagar.current.filter((u) => !usadas.has(u)).map(apagarFotoDepoimento));
      paraApagar.current = [];
      setAlterado(false);
      toast({ title: "Depoimentos salvos", description: "Já aparecem na página inicial." });
    } catch {
      toast({ title: "Erro ao salvar", description: "Não foi possível salvar os depoimentos.", variant: "destructive" });
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {lista.length === 0 && (
        <p className="text-sm text-muted-foreground bg-muted rounded-lg p-4">
          Nenhum depoimento ainda. Enquanto a lista estiver vazia, a seção não aparece no site.
        </p>
      )}

      {lista.map((d, i) => (
        <div key={d.id} className="border border-border rounded-xl p-4 space-y-3">
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => escolherFoto(d.id)}
              disabled={enviando === d.id}
              className="shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden border-2 border-dashed border-border bg-muted flex flex-col items-center justify-center text-muted-foreground hover:border-primary hover:text-primary transition-colors"
              aria-label={d.foto ? "Trocar a foto" : "Enviar a foto"}
            >
              {enviando === d.id ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : d.foto ? (
                <img src={d.foto} alt="" className="w-full h-full object-cover" />
              ) : (
                <>
                  <ImagePlus className="w-5 h-5 mb-1" />
                  <span className="text-xs">Enviar foto</span>
                </>
              )}
            </button>
            <div className="flex-1 min-w-0 space-y-2">
              <div className="space-y-1">
                <Label htmlFor={`frase-${d.id}`}>Frase do cliente</Label>
                <Textarea
                  id={`frase-${d.id}`}
                  value={d.frase}
                  maxLength={300}
                  rows={3}
                  onChange={(e) => mudar(d.id, { frase: e.target.value })}
                  placeholder="Ex.: Achei que nunca ia conseguir, e hoje minha família mora na casa nova."
                />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor={`nome-${d.id}`}>Nome do cliente</Label>
              <Input id={`nome-${d.id}`} value={d.nome} maxLength={60} onChange={(e) => mudar(d.id, { nome: e.target.value })} placeholder="Ex.: Maria e João" />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`det-${d.id}`}>Detalhe (opcional)</Label>
              <Input id={`det-${d.id}`} value={d.detalhe} maxLength={60} onChange={(e) => mudar(d.id, { detalhe: e.target.value })} placeholder="Ex.: Modelo 01 · Setor Primavera" />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={d.ativo} onCheckedChange={(v) => mudar(d.id, { ativo: v })} />
              {d.ativo ? "Aparece no site" : "Oculto"}
            </label>
            <div className="flex gap-1">
              <Button type="button" variant="outline" size="icon" onClick={() => mover(i, -1)} disabled={i === 0} aria-label="Subir">
                <ArrowUp className="w-4 h-4" />
              </Button>
              <Button type="button" variant="outline" size="icon" onClick={() => mover(i, 1)} disabled={i === lista.length - 1} aria-label="Descer">
                <ArrowDown className="w-4 h-4" />
              </Button>
              <Button type="button" variant="outline" size="icon" onClick={() => remover(d)} aria-label="Excluir depoimento" className="text-destructive">
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      ))}

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={aoEscolherFoto} />

      <div className="flex flex-wrap gap-2">
        {lista.length < MAX_DEPOIMENTOS && (
          <Button type="button" variant="outline" onClick={adicionar}>
            <Plus className="w-4 h-4" />
            Adicionar depoimento
          </Button>
        )}
        <Button type="button" onClick={salvar} disabled={salvando || !alterado}>
          <Save className="w-4 h-4" />
          {salvando ? "Salvando..." : "Salvar depoimentos"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Até {MAX_DEPOIMENTOS} depoimentos. Use fotos e frases só com autorização do cliente. As fotos são comprimidas antes do envio.
      </p>
    </div>
  );
};

export default DepoimentosManager;
