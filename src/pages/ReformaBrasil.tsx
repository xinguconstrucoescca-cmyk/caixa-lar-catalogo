import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Copy,
  ExternalLink,
  Hammer,
  Loader2,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { logVisit } from "@/services/visitorService";
import {
  CONVENIO_REFORMA_BRASIL,
  CORRESPONDENTE_NOME,
  MAX_SERVICOS,
  SERVICOS_REFORMA,
  SIMULADOR_OFICIAL_URL,
} from "@/config/reformaBrasil";

// ---------- helpers ----------
const onlyDigits = (v: string) => v.replace(/\D/g, "");

const maskCpf = (v: string) => {
  const d = onlyDigits(v).slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
};

const isValidCpf = (v: string) => onlyDigits(v).length === 11;

const maskMoney = (v: string) => {
  const d = onlyDigits(v);
  if (!d) return "";
  const n = Number(d) / 100;
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
};

const moneyToNumber = (v: string) => Number(onlyDigits(v)) / 100;

interface FormData {
  cpf: string;
  renda: string;
  cidade: string;
  uf: string;
  servicos: string[];
  valor: string;
  prazo: string;
}

const EMPTY: FormData = {
  cpf: "",
  renda: "",
  cidade: "",
  uf: "",
  servicos: [],
  valor: "",
  prazo: "60",
};

const STEPS = ["Dados", "Serviços", "Crédito", "Convênio", "Concluir"];

const ReformaBrasil = () => {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<FormData>(EMPTY);
  const [aguardando, setAguardando] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const popupRef = useRef<Window | null>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    logVisit("/reforma-brasil");
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  const set = <K extends keyof FormData>(key: K, value: FormData[K]) =>
    setData((d) => ({ ...d, [key]: value }));

  const toggleServico = (s: string) => {
    setData((d) => {
      const has = d.servicos.includes(s);
      if (has) return { ...d, servicos: d.servicos.filter((x) => x !== s) };
      if (d.servicos.length >= MAX_SERVICOS) {
        toast.warning(`Você pode escolher até ${MAX_SERVICOS} serviços.`);
        return d;
      }
      return { ...d, servicos: [...d.servicos, s] };
    });
  };

  const canAdvance = (): boolean => {
    if (step === 0) return isValidCpf(data.cpf) && moneyToNumber(data.renda) > 0 && data.cidade.trim().length > 1 && data.uf.length === 2;
    if (step === 1) return data.servicos.length > 0;
    if (step === 2) return moneyToNumber(data.valor) > 0 && Number(data.prazo) > 0;
    return true;
  };

  const next = () => {
    if (!canAdvance()) {
      toast.error("Preencha os campos obrigatórios para continuar.");
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const copiarConvenio = async () => {
    try {
      await navigator.clipboard.writeText(CONVENIO_REFORMA_BRASIL);
      toast.success("Convênio copiado!");
    } catch {
      toast.error("Não foi possível copiar. Anote: " + CONVENIO_REFORMA_BRASIL);
    }
  };

  // Abre a janela oficial da CAIXA. O cliente conclui lá os passos seguros
  // (inclusive o código SMS, digitado por ele mesmo no site oficial).
  // Quando a janela é fechada, voltamos para a tela de conclusão.
  const abrirSimuladorOficial = () => {
    const w = 480;
    const h = 720;
    const left = window.screenX + Math.max(0, (window.outerWidth - w) / 2);
    const top = window.screenY + Math.max(0, (window.outerHeight - h) / 2);
    const popup = window.open(
      SIMULADOR_OFICIAL_URL,
      "simulador-caixa",
      `popup,width=${w},height=${h},left=${left},top=${top}`,
    );

    if (!popup) {
      toast.error("Permita pop-ups para abrir o simulador oficial da CAIXA.");
      return;
    }

    popupRef.current = popup;
    setAguardando(true);
    popup.focus();

    if (pollRef.current) window.clearInterval(pollRef.current);
    pollRef.current = window.setInterval(() => {
      if (popup.closed) {
        if (pollRef.current) window.clearInterval(pollRef.current);
        setAguardando(false);
        setConcluido(true);
      }
    }, 800);
  };

  const recomecar = () => {
    setData(EMPTY);
    setStep(0);
    setConcluido(false);
    setAguardando(false);
  };

  // ---------- tela de conclusão ----------
  if (concluido) {
    return (
      <div className="container mx-auto max-w-xl px-4 py-12">
        <div className="card-property p-8 text-center">
          <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-accent" />
          <h1 className="mb-2 text-2xl font-bold text-foreground">Simulação encaminhada!</h1>
          <p className="mb-6 text-muted-foreground">
            Você concluiu os passos no simulador oficial da CAIXA com o nosso convênio{" "}
            <span className="font-bold text-primary">{CONVENIO_REFORMA_BRASIL}</span> vinculado.
            Em breve nossa equipe entra em contato para dar sequência à sua reforma.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button onClick={abrirSimuladorOficial} variant="outline">
              <ExternalLink className="mr-2 h-4 w-4" /> Reabrir simulador oficial
            </Button>
            <Button onClick={recomecar} className="btn-caixa">
              Nova simulação
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="bg-gradient-hero py-10 text-primary-foreground">
        <div className="container mx-auto px-4 text-center">
          <span className="chip-accent mb-3">Programa do Governo Federal</span>
          <h1 className="text-2xl font-bold md:text-3xl">Reforma Casa Brasil</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm opacity-90 md:text-base">
            Simule o crédito para reformar sua casa com as melhores condições da CAIXA.
            Atendimento já vinculado ao nosso convênio — você não precisa procurar correspondente.
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-2xl px-4 py-8">
        {/* Stepper */}
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>
              Etapa {step + 1} de {STEPS.length}
            </span>
            <span className="text-primary">{STEPS[step]}</span>
          </div>
          <Progress value={((step + 1) / STEPS.length) * 100} />
        </div>

        <div className="card-property p-6">
          {/* STEP 0 - Dados básicos */}
          {step === 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-primary">
                <Building2 className="h-5 w-5" />
                <h2 className="text-lg font-bold">Seus dados</h2>
              </div>
              <div>
                <Label htmlFor="cpf">CPF</Label>
                <Input
                  id="cpf"
                  inputMode="numeric"
                  placeholder="000.000.000-00"
                  value={data.cpf}
                  onChange={(e) => set("cpf", maskCpf(e.target.value))}
                />
              </div>
              <div>
                <Label htmlFor="renda">Renda bruta familiar (mensal)</Label>
                <Input
                  id="renda"
                  inputMode="numeric"
                  placeholder="R$ 0,00"
                  value={data.renda}
                  onChange={(e) => set("renda", maskMoney(e.target.value))}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label htmlFor="cidade">Cidade do imóvel</Label>
                  <Input
                    id="cidade"
                    placeholder="Ex.: Goiânia"
                    value={data.cidade}
                    onChange={(e) => set("cidade", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="uf">UF</Label>
                  <Input
                    id="uf"
                    placeholder="GO"
                    maxLength={2}
                    value={data.uf}
                    onChange={(e) => set("uf", e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 1 - Serviços */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-primary">
                <Hammer className="h-5 w-5" />
                <h2 className="text-lg font-bold">O que você quer reformar?</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Escolha até {MAX_SERVICOS} serviços ({data.servicos.length}/{MAX_SERVICOS}).
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SERVICOS_REFORMA.map((s) => {
                  const active = data.servicos.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleServico(s)}
                      className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                        active
                          ? "border-primary bg-secondary font-semibold text-primary"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      {s}
                      {active && <CheckCircle2 className="h-4 w-4 text-primary" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2 - Crédito */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-primary">
                <Wallet className="h-5 w-5" />
                <h2 className="text-lg font-bold">Valor do crédito</h2>
              </div>
              <div>
                <Label htmlFor="valor">Quanto você precisa para a reforma?</Label>
                <Input
                  id="valor"
                  inputMode="numeric"
                  placeholder="R$ 0,00"
                  value={data.valor}
                  onChange={(e) => set("valor", maskMoney(e.target.value))}
                />
              </div>
              <div>
                <Label htmlFor="prazo">Prazo de pagamento (meses)</Label>
                <Input
                  id="prazo"
                  inputMode="numeric"
                  placeholder="60"
                  value={data.prazo}
                  onChange={(e) => set("prazo", onlyDigits(e.target.value).slice(0, 3))}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Taxas a partir de 1,17% a.m. O valor final é confirmado no simulador oficial.
                </p>
              </div>
            </div>
          )}

          {/* STEP 3 - Convênio (vinculado automaticamente) */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-primary">
                <BadgeCheck className="h-5 w-5" />
                <h2 className="text-lg font-bold">Correspondente CAIXA AQUI</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                No simulador oficial, há uma etapa que pergunta se você foi atendido por um
                Correspondente Caixa. Esse passo já está resolvido: o nosso convênio é vinculado
                automaticamente. Você <strong>não precisa preencher nada</strong>.
              </p>
              <div className="rounded-xl border border-primary/30 bg-secondary p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      Número do convênio
                    </p>
                    <p className="text-2xl font-extrabold tracking-wider text-primary">
                      {CONVENIO_REFORMA_BRASIL}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{CORRESPONDENTE_NOME}</p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={copiarConvenio}>
                    <Copy className="mr-1 h-4 w-4" /> Copiar
                  </Button>
                </div>
                <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-accent">
                  <BadgeCheck className="h-4 w-4" /> Vinculado automaticamente
                </div>
              </div>
            </div>
          )}

          {/* STEP 4 - Resumo + concluir */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-primary">
                <ShieldCheck className="h-5 w-5" />
                <h2 className="text-lg font-bold">Confira e conclua</h2>
              </div>

              <dl className="divide-y divide-border rounded-lg border border-border text-sm">
                <Row label="CPF" value={data.cpf} />
                <Row label="Renda familiar" value={data.renda} />
                <Row label="Cidade" value={`${data.cidade}${data.uf ? " / " + data.uf : ""}`} />
                <Row label="Serviços" value={data.servicos.join(", ")} />
                <Row label="Valor desejado" value={data.valor} />
                <Row label="Prazo" value={`${data.prazo} meses`} />
                <Row label="Convênio" value={`${CONVENIO_REFORMA_BRASIL} (vinculado)`} highlight />
              </dl>

              <div className="rounded-lg bg-secondary p-4 text-sm text-secondary-foreground">
                <p className="font-semibold">Último passo é no site oficial da CAIXA</p>
                <p className="mt-1 text-muted-foreground">
                  Vamos abrir o simulador oficial em uma janela. Use os dados acima para concluir e,
                  quando a CAIXA enviar o <strong>código por SMS</strong>, digite-o você mesmo na
                  janela oficial (por segurança, esse código nunca passa pelo nosso site). Ao
                  terminar, feche a janela — voltamos para a tela de conclusão automaticamente.
                </p>
              </div>

              {aguardando ? (
                <div className="flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-secondary py-4 text-sm font-medium text-primary">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Aguardando você concluir no simulador oficial...
                </div>
              ) : (
                <Button onClick={abrirSimuladorOficial} className="btn-caixa-accent w-full">
                  <ExternalLink className="mr-2 h-4 w-4" /> Abrir simulador oficial da CAIXA
                </Button>
              )}
            </div>
          )}

          {/* Navegação */}
          <div className="mt-6 flex items-center justify-between">
            <Button variant="ghost" onClick={back} disabled={step === 0}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
            </Button>
            {step < STEPS.length - 1 && (
              <Button onClick={next} className="btn-caixa">
                Continuar <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const Row = ({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) => (
  <div className="flex items-center justify-between gap-4 px-4 py-2.5">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className={`text-right font-medium ${highlight ? "text-primary" : "text-foreground"}`}>
      {value || "—"}
    </dd>
  </div>
);

export default ReformaBrasil;
