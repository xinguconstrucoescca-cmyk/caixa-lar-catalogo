import { Fragment, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Loader2, DatabaseBackup } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

// Tabelas/funções novas ainda não estão nos tipos gerados do Supabase.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;

interface Falha {
  id: number;
  criado_em: string;
  tipo: "erro" | "aviso";
  erro: string;
  respostas: Record<string, string> | null;
  links: string[] | null;
}
interface UltimoBackup {
  ok: boolean;
  quando: string;
  erro?: string;
  arquivo?: string;
  fotosNovas?: number;
  incompleto?: boolean;
}

const DIAS_BACKUP_ATRASADO = 9;
const quando = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

async function carregar() {
  const [{ data: falhas }, { data: cfg }] = await Promise.all([
    sb.from("lead_falhas").select("id, criado_em, tipo, erro, respostas, links").eq("resolvido", false).order("criado_em", { ascending: false }).limit(50),
    sb.from("app_settings").select("value").eq("key", "ultimo_backup").maybeSingle(),
  ]);
  let backup: UltimoBackup | null = null;
  try {
    backup = cfg?.value ? JSON.parse(cfg.value) : null;
  } catch {
    backup = null;
  }
  return { falhas: (falhas || []) as Falha[], backup };
}

function backupAtrasado(b: UltimoBackup | null) {
  return !b || !b.ok || Date.now() - new Date(b.quando).getTime() > DIAS_BACKUP_ATRASADO * 86400000;
}

/** Faixa curta para o topo do painel: só aparece quando há algo a olhar. */
export function FaixaAlertas() {
  const [msg, setMsg] = useState("");
  useEffect(() => {
    carregar()
      .then(({ falhas, backup }) => {
        const erros = falhas.filter((f) => f.tipo === "erro").length;
        const partes = [
          erros ? `${erros} simulação${erros > 1 ? "ões" : ""} não entrou na planilha` : "",
          falhas.length - erros ? "aviso do OneDrive" : "",
          backupAtrasado(backup) ? "backup semanal com problema" : "",
        ].filter(Boolean);
        setMsg(partes.join(" · "));
      })
      .catch(() => setMsg(""));
  }, []);
  if (!msg) return null;
  return (
    <Link to="/admin/formulario" className="block mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      <AlertTriangle className="inline w-4 h-4 mr-2 -mt-0.5" />
      <strong>Atenção:</strong> {msg}. Toque para ver em Formulário → Alertas.
    </Link>
  );
}

/** Seção completa (Admin → Formulário): alertas pendentes e backup. */
export function AlertasSistema() {
  const [dados, setDados] = useState<Awaited<ReturnType<typeof carregar>> | null>(null);
  const [fazendoBackup, setFazendoBackup] = useState(false);
  const [erro, setErro] = useState("");

  const recarregar = useCallback(() => {
    carregar().then(setDados).catch((e) => setErro((e as Error).message));
  }, []);
  useEffect(recarregar, [recarregar]);

  const resolver = async (id: number) => {
    await sb.from("lead_falhas").update({ resolvido: true }).eq("id", id);
    recarregar();
  };

  const backupAgora = async () => {
    setFazendoBackup(true);
    setErro("");
    const { error } = await supabase.functions.invoke("backup-semanal", { body: {} });
    if (error) setErro("O backup falhou. Veja o motivo abaixo.");
    setFazendoBackup(false);
    recarregar();
  };

  if (!dados) {
    return erro ? <p className="text-sm text-destructive">{erro}</p> : <Loader2 className="w-5 h-5 animate-spin text-primary" />;
  }
  const { falhas, backup } = dados;

  return (
    <div className="space-y-5">
      {/* Simulações que não entraram na planilha */}
      {falhas.length === 0 ? (
        <p className="text-sm flex items-center gap-2 text-green-700">
          <CheckCircle2 className="w-4 h-4" /> Nenhum problema no envio das simulações.
        </p>
      ) : (
        <ul className="space-y-3">
          {falhas.map((f) => {
            const r = f.respostas || {};
            return (
              <li key={f.id} className={`rounded-lg border p-3 text-sm ${f.tipo === "erro" ? "border-destructive/40 bg-destructive/5" : "border-amber-300 bg-amber-50"}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <p className="font-semibold">
                      {f.tipo === "erro" ? "⚠️ Simulação NÃO entrou na planilha" : "ℹ️ Aviso"} · {quando(f.criado_em)}
                    </p>
                    {(r.nome || r.telefone) && (
                      <p>
                        <strong>{r.nome}</strong> {r.telefone && <>· {r.telefone}</>} {r.produto && <>· {r.produto}</>}
                        {r.modelo && <> · {r.modelo}</>}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground break-all">Motivo: {f.erro}</p>
                    {f.tipo === "erro" && (
                      <details className="text-xs">
                        <summary className="cursor-pointer">Ver todas as respostas</summary>
                        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                          {Object.entries(r).map(([k, v]) => (
                            <Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className="break-all">{v}</dd></Fragment>
                          ))}
                          {(f.links || []).map((l, i) => (
                            <Fragment key={`l${i}`}><dt className="text-muted-foreground">comprovante {i + 1}</dt><dd><a className="underline break-all" href={l} target="_blank" rel="noreferrer">abrir</a></dd></Fragment>
                          ))}
                        </dl>
                      </details>
                    )}
                  </div>
                  <Button size="sm" variant="outline" onClick={() => resolver(f.id)}>Marcar como resolvido</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Backup */}
      <div className="border-t pt-4 space-y-2">
        <p className="text-sm font-medium flex items-center gap-2"><DatabaseBackup className="w-4 h-4" /> Backup semanal (OneDrive, todo domingo às 3h)</p>
        {backup ? (
          backup.ok ? (
            <p className={`text-sm ${backupAtrasado(backup) ? "text-destructive" : "text-green-700"}`}>
              Último backup: {quando(backup.quando)} — {backup.arquivo}
              {backup.fotosNovas ? ` (+${backup.fotosNovas} fotos)` : ""}
              {backup.incompleto ? " · parte das fotos fica para o próximo" : ""}
              {backupAtrasado(backup) && " · atrasado"}
            </p>
          ) : (
            <p className="text-sm text-destructive break-all">Último backup FALHOU em {quando(backup.quando)}: {backup.erro}</p>
          )
        ) : (
          <p className="text-sm text-muted-foreground">Ainda não foi feito nenhum backup.</p>
        )}
        <Button size="sm" variant="outline" onClick={backupAgora} disabled={fazendoBackup}>
          {fazendoBackup ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" /> Fazendo backup...</> : "Fazer backup agora"}
        </Button>
        {erro && <p className="text-sm text-destructive">{erro}</p>}
      </div>
    </div>
  );
}
