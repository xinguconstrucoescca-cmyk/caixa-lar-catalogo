import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getFunil, type EtapaFunil } from "@/services/leadFormService";

const PERIODOS = [7, 30, 90] as const;

/**
 * Funil do Formulário de Simulação: quantas visitas chegaram em cada pergunta.
 * As perguntas têm desvios (ex.: casado → perguntas do cônjuge), por isso a
 * porcentagem é sempre em relação a quem abriu o formulário, não à pergunta anterior.
 */
export function FunilSimulacao() {
  const [dias, setDias] = useState<(typeof PERIODOS)[number]>(30);
  const [etapas, setEtapas] = useState<EtapaFunil[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let vivo = true;
    setEtapas(null);
    setErro("");
    getFunil(dias)
      .then((e) => vivo && setEtapas(e))
      .catch((e) => vivo && setErro((e as Error).message || "Não foi possível carregar"));
    return () => {
      vivo = false;
    };
  }, [dias]);

  const base = etapas?.find((e) => e.etapa === "inicio")?.sessoes || Math.max(0, ...(etapas || []).map((e) => e.sessoes));
  const enviados = etapas?.find((e) => e.etapa === "enviado")?.sessoes || 0;
  // Maior queda entre duas perguntas seguidas (só onde vale a pena olhar).
  let piorIdx = -1;
  let piorQueda = 0;
  (etapas || []).forEach((e, i, arr) => {
    if (i === 0 || e.etapa === "enviado" || e.etapa === "erro_envio") return;
    const queda = arr[i - 1].sessoes - e.sessoes;
    if (queda > piorQueda) {
      piorQueda = queda;
      piorIdx = i;
    }
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {PERIODOS.map((p) => (
          <button
            key={p}
            onClick={() => setDias(p)}
            className={`px-3 py-1.5 rounded-full text-sm border ${dias === p ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"}`}
          >
            {p} dias
          </button>
        ))}
        {etapas && base > 0 && (
          <span className="text-sm text-muted-foreground ml-auto">
            {base} abriram · <strong className="text-foreground">{enviados} enviaram</strong> ({Math.round((enviados / base) * 100)}%)
          </span>
        )}
      </div>

      {erro && <p className="text-sm text-destructive">{erro}</p>}
      {!etapas && !erro && (
        <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
      )}
      {etapas && etapas.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Ainda não há dados neste período. A contagem começa a partir das próximas visitas ao formulário.
        </p>
      )}
      {etapas && etapas.length > 0 && (
        <ol className="space-y-2">
          {etapas.map((e, i) => {
            const pct = base ? Math.round((e.sessoes / base) * 100) : 0;
            const pior = i === piorIdx;
            const cor = e.etapa === "enviado" ? "bg-green-500" : e.etapa === "erro_envio" ? "bg-destructive" : pior ? "bg-amber-500" : "bg-primary";
            return (
              <li key={e.etapa} className={`rounded-lg p-2 ${pior ? "bg-amber-50 border border-amber-200" : ""}`}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate" title={e.titulo || e.etapa}>{e.titulo || e.etapa}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    <strong className="text-foreground">{e.sessoes}</strong> · {pct}%
                  </span>
                </div>
                <div className="h-2 mt-1 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full ${cor}`} style={{ width: `${Math.max(pct, 1)}%` }} />
                </div>
                {pior && (
                  <p className="text-xs text-amber-700 mt-1">
                    Maior queda: {piorQueda} pessoa{piorQueda > 1 ? "s" : ""} a menos que na pergunta anterior
                    (desistência, ou outro caminho do formulário).
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
