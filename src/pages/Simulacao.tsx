/**
 * Formulário de Simulação (/simulacao) — substitui o form.respondi.app/EkZfiMBp.
 * Mesmas perguntas, textos, opções e pulos do original. As respostas vão para a
 * Edge Function `enviar-lead`, que grava na planilha Google no layout do Respondi.
 * Textos, cor, logo e modelos (com fotos) são editados em /admin/formulario.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { getLeadFormConfig, enviarLead, registrarEtapa, CONFIG_PADRAO, type LeadFormConfig, type ModeloForm } from "@/services/leadFormService";
import { AVISO_DADOS, AVISO_DADOS_CURTO, EMPRESA } from "@/lib/empresa";
import "./simulacao.css";
import { aoFalhar, fotoProps, imgUrl } from "@/lib/imagem";

const LOGO_PADRAO = EMPRESA.logo;
/** Após o envio, volta para a página principal do catálogo (catalagocca.com). */
const PAGINA_INICIAL = "/";
const SEGUNDOS_PARA_VOLTAR = 5;
const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const CONSTRUTORA = "Imóvel Construtora (menor parcela)";
const USADO = "Imóvel Usado (precisa ter escritura)";
const TIPOS_RENDA = [
  "Carteira Assinada/Servidor Publico",
  "Autônomo (todo aquele que trabalha por conta própria)",
  "Sou MEI, Dono de Empresa",
  "Aposentado/ Pensionista",
];

// Renda mínima aceita na simulação (1 salário mínimo).
const RENDA_MINIMA = 1700;
const MSG_RENDA_MINIMA = "Renda mínima para simulação é R$ 1.700,00. Rendas abaixo disso não são aceitas.";

type Tipo = "mensagem" | "escolha" | "modelos" | "moeda" | "nome" | "email" | "data" | "telefone" | "cpf" | "texto" | "upload" | "fim";
interface Passo {
  id: string;
  tipo: Tipo;
  titulo: string;
  desc?: string;
  campo?: string;
  opcoes?: string[];
  obrigatorio?: boolean;
  cta?: string;
  prox?: (v: string | undefined) => string;
}

const CONFIRMA_SIM = "Sim";
const CONFIRMA_NAO = "Não";
const temConfirmacao = (m: ModeloForm) => !!m.confirmacaoAtiva && !!m.confirmacaoTexto?.trim();

function criarPassos(c: LeadFormConfig): Passo[] {
  return [
    { id: "inicio", tipo: "mensagem", cta: "Responder", titulo: c.boasVindasTitulo, desc: c.boasVindasTexto },
    { id: "produto", tipo: "escolha", campo: "produto", obrigatorio: true, titulo: "**Qual produto deseja Simular?**",
      desc: "**Imóvel com Construtora:**\nIdeal para quem quer praticidade. A planta já vem definida, o que acelera o processo. Parcelas mais suaves e acessíveis.\n**Imóvel Usado:**\nVocê pode escolher um imóvel pronto, que já foi de outra pessoa. Precisa ter escritura e título definitivo. Boa opção para quem quer se mudar mais rápido.",
      opcoes: [CONSTRUTORA, USADO], prox: (v) => (v === CONSTRUTORA ? "modelo" : "aviso") },
    { id: "modelo", tipo: "modelos", campo: "modelo", obrigatorio: true, titulo: "**Qual modelo deseja simular?**",
      desc: c.modeloTexto, opcoes: c.modelos.map((m) => m.nome),
      prox: (v) => {
        const i = c.modelos.findIndex((m) => m.nome === v);
        return i >= 0 && temConfirmacao(c.modelos[i]) ? `confirma_${i}` : "nome";
      } },
    // Pergunta de Sim/Não ligada no modelo (admin). "Não" volta para a escolha do modelo (ver avancar).
    ...c.modelos.flatMap((m, i): Passo[] => temConfirmacao(m)
      ? [{ id: `confirma_${i}`, tipo: "escolha", campo: "confirmaModelo", obrigatorio: true,
          // 1ª linha do texto vira a pergunta; as demais, a explicação embaixo.
          titulo: m.confirmacaoTexto!.trim().split("\n")[0],
          desc: m.confirmacaoTexto!.trim().split("\n").slice(1).join("\n").trim() || undefined,
          opcoes: [CONFIRMA_SIM, CONFIRMA_NAO], prox: () => "nome" }]
      : []),
    { id: "aviso", tipo: "mensagem", cta: "Continuar", titulo: "**Aviso sobre Imóvel Usado**",
      desc: "Para financiamento, é obrigatório que o imóvel possua:\n✅ Título Definitivo\n✅ Projeto Aprovado na prefeitura\n✅ Escritura Pública Registrada no Cartório de Registro de Imóveis.\n✔️ Somente com essa documentação o financiamento é possível.",
      prox: () => "valorImovel" },
    { id: "valorImovel", tipo: "moeda", campo: "valorImovel", obrigatorio: true, titulo: "**Qual valor do Imovel?**", prox: () => "nome" },
    { id: "nome", tipo: "nome", campo: "nome", obrigatorio: true, titulo: "**Nome Completo:**" },
    { id: "email", tipo: "email", campo: "email", obrigatorio: true, titulo: "**Email:**" },
    { id: "nascimento", tipo: "data", campo: "nascimento", obrigatorio: true, titulo: "**Data de nascimento:**" },
    { id: "telefone", tipo: "telefone", campo: "telefone", obrigatorio: true, titulo: "**Telefone:**" },
    { id: "cpf", tipo: "cpf", campo: "cpf", obrigatorio: true, titulo: "**Número do CPF:**", desc: "Digite só os números: a pontuação é colocada automaticamente." },
    { id: "restricao", tipo: "escolha", campo: "restricao", obrigatorio: true, titulo: "Possui Restrição no seu CPF? (SPC, SERASA)", opcoes: ["Sim", "Não"] },
    { id: "lote", tipo: "texto", campo: "lote", obrigatorio: true, titulo: `Atualmente, possui LOTE em ${c.cidade}? se Sim, em qual Bairro?` },
    { id: "filhos", tipo: "escolha", campo: "filhos", obrigatorio: true, titulo: "Possui Filhos?", opcoes: ["Sim", "Não"] },
    { id: "renda", tipo: "moeda", campo: "renda", obrigatorio: true, titulo: "Qual é **SUA** renda bruta mensal?" },
    { id: "trabalho", tipo: "escolha", campo: "trabalho", obrigatorio: true, titulo: "Você é CARTEIRA ASSINADA ou AUTÔNOMO?",
      opcoes: TIPOS_RENDA, prox: (v) => (v === TIPOS_RENDA[0] ? "servidor" : "tresAnos") },
    { id: "servidor", tipo: "escolha", campo: "servidor", obrigatorio: true, titulo: "Você é funcionário público?", opcoes: ["Sim", "Não"],
      prox: (v) => (v === "Sim" ? "policial" : "comprovante") },
    { id: "policial", tipo: "escolha", campo: "policial", obrigatorio: true,
      titulo: "É Policial ou Bombeiro ou Agente Penitenciário ou Perito ou Guarda Municipal?", opcoes: ["Sim", "Não"] },
    { id: "comprovante", tipo: "upload", campo: "comprovante", obrigatorio: true, titulo: "Enviar **Comprovante** de Renda" },
    { id: "tresAnos", tipo: "escolha", campo: "tresAnos", obrigatorio: true,
      titulo: "Possui mas de 3 anos de Carteira Assinada, Contando **TODOS** os periodos ja trabalhados **EM OUTRAS EMPRESAS**?",
      opcoes: ["Sim, mas foi em locais diferentes.", "Não.", "Sim, por mais de 3 anos."] },
    { id: "estadoCivil", tipo: "escolha", campo: "estadoCivil", obrigatorio: true, titulo: "Qual seu estado Civil?",
      opcoes: ["Sou Casado(a) no Cartório", "Sou Solteiro(a)", "Tenho União Estável"],
      prox: (v) => (v === "Sou Casado(a) no Cartório" ? "cpfConjuge" : "fim") },
    { id: "cpfConjuge", tipo: "cpf", campo: "cpfConjuge", obrigatorio: false, titulo: "Qual é o CPF do seu Cônjuge? (opcional)" },
    { id: "conjugeRenda", tipo: "escolha", campo: "conjugeRenda", obrigatorio: true, titulo: "Seu Marido ou Esposa possui renda?",
      opcoes: ["Não", "Sim"], prox: (v) => (v === "Sim" ? "tipoRendaConjuge" : "fim") },
    { id: "tipoRendaConjuge", tipo: "escolha", campo: "tipoRendaConjuge", obrigatorio: true,
      titulo: "Qual é o tipo de renda do(a) seu(sua) marido(esposa)?", opcoes: TIPOS_RENDA },
    { id: "rendaConjuge", tipo: "moeda", campo: "rendaConjuge", obrigatorio: true,
      titulo: "Qual é a renda mensal do(a) seu(sua) marido(esposa)?", prox: () => "fim" },
    { id: "fim", tipo: "fim", titulo: c.finalTitulo, desc: c.finalTexto },
  ];
}

/* ── helpers ─────────────────────────────────────────────────────────────── */
const soDig = (v: string) => v.replace(/\D/g, "");
function Md({ texto }: { texto?: string }) {
  if (!texto) return null;
  const partes = texto.split(/\*\*(.+?)\*\*/g);
  return <>{partes.map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <span key={i}>{p}</span>))}</>;
}
function mascaraMoeda(v: string) {
  const d = soDig(v).replace(/^0+/, "").slice(0, 11);
  if (!d) return "";
  const c = d.padStart(3, "0");
  return `${c.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${c.slice(-2)}`;
}
function mascaraData(v: string) {
  return soDig(v).slice(0, 8).replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2})\/(\d{2})(\d)/, "$1/$2/$3");
}
function mascaraTel(v: string) {
  const d = soDig(v).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 3) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
}
/** 00000000000 → 000.000.000-00 (formata enquanto digita). */
function mascaraCpf(v: string) {
  return soDig(v).slice(0, 11)
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}
function cpfValido(c: string) {
  c = soDig(c);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  for (let t = 9; t < 11; t++) {
    let s = 0;
    for (let i = 0; i < t; i++) s += Number(c[i]) * (t + 1 - i);
    if (((s * 10) % 11) % 10 !== Number(c[t])) return false;
  }
  return true;
}
function dataValida(t: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (!m) return false;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  const ano = new Date().getFullYear();
  return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 && +m[3] > ano - 110 && +m[3] <= ano - 16;
}
const MASCARAS: Partial<Record<Tipo, (v: string) => string>> = {
  moeda: mascaraMoeda, data: mascaraData, telefone: mascaraTel, cpf: mascaraCpf,
};
const PLACEHOLDER: Partial<Record<Tipo, string>> = {
  nome: "Digite seu nome completo", email: "nome@exemplo.com", data: "dd/mm/aaaa", telefone: "(00) 9 0000-0000",
  cpf: "000.000.000-00", moeda: "R$ 0,00", texto: "Digite sua resposta aqui...",
};
const MAX_ARQ = 5, MAX_MB = 8;
const paraBase64 = (f: File) =>
  new Promise<string>((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1]);
    r.onerror = erro;
    r.readAsDataURL(f);
  });

/* ── componente ──────────────────────────────────────────────────────────── */
export default function Simulacao() {
  const [cfg, setCfg] = useState<LeadFormConfig | null>(null);
  const [atualId, setAtualId] = useState("inicio");
  const [historico, setHistorico] = useState<string[]>([]);
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [erro, setErro] = useState("");
  const [direcao, setDirecao] = useState<"baixo" | "cima">("baixo");
  const [envio, setEnvio] = useState<"enviando" | "ok" | "erro">("enviando");
  const [erroEnvio, setErroEnvio] = useState("");
  const [valorInput, setValorInput] = useState("");
  const honeypot = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const arquivoRef = useRef<HTMLInputElement>(null);
  const [arrastando, setArrastando] = useState(false);
  const travado = useRef(false);
  // Altura do aviso fixo no rodapé: reservada embaixo do conteúdo para nada ficar escondido atrás dele.
  const [alturaAviso, setAlturaAviso] = useState(0);
  const avisoObs = useRef<ResizeObserver | null>(null);
  const refAviso = useCallback((el: HTMLParagraphElement | null) => {
    avisoObs.current?.disconnect();
    if (!el) { setAlturaAviso(0); return; }
    const medir = () => setAlturaAviso(Math.ceil(el.getBoundingClientRect().height));
    medir();
    if (typeof ResizeObserver !== "undefined") {
      avisoObs.current = new ResizeObserver(medir);
      avisoObs.current.observe(el);
    }
  }, []);

  useEffect(() => {
    document.title = "Simulação de Financiamento Habitacional";
    if (!document.getElementById("fonte-lato")) {
      const l = document.createElement("link");
      l.id = "fonte-lato";
      l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Lato:wght@400;700&display=swap";
      document.head.appendChild(l);
    }
    getLeadFormConfig().then(setCfg).catch(() => setCfg(CONFIG_PADRAO));
  }, []);

  const passos = useMemo(() => (cfg ? criarPassos(cfg) : []), [cfg]);
  const porId = useMemo(() => Object.fromEntries(passos.map((p) => [p.id, p])), [passos]);
  const atual = porId[atualId];

  const proximoId = useCallback(
    (p: Passo, r = respostas) => {
      if (p.prox) return p.prox(p.campo ? r[p.campo] : undefined);
      const i = passos.indexOf(p);
      return passos[i + 1]?.id || "fim";
    },
    [passos, respostas],
  );

  // Funil (Admin → Formulário): só registra que a visita chegou nesta pergunta
  // (sem respostas). Espera a configuração carregar para contar a 1ª pergunta.
  const temPasso = !!atual;
  useEffect(() => {
    if (atual && atual.tipo !== "fim") registrarEtapa(atual.id, atual.titulo, historico.length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atualId, temPasso]);

  // valor do campo de texto ao entrar em cada pergunta (e volta ao topo da página)
  useEffect(() => {
    window.scrollTo(0, 0);
    if (atual?.campo) setValorInput(respostas[atual.campo] ?? "");
    setErro("");
    const t = setTimeout(() => {
      if (window.matchMedia("(pointer:fine)").matches) inputRef.current?.focus();
    }, 380);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atualId]);

  const validar = (p: Passo, v: string): string | null => {
    // Renda do cliente e do cônjuge: no mínimo 1 salário mínimo (o valor vem em centavos da máscara).
    if ((p.id === "renda" || p.id === "rendaConjuge") && v.trim() && Number(soDig(v)) < RENDA_MINIMA * 100) return MSG_RENDA_MINIMA;
    const vazio = p.tipo === "upload" ? !arquivos.length : !v.trim();
    if (vazio) return p.obrigatorio ? "Por favor, preencha este campo" : null;
    switch (p.tipo) {
      case "nome": return v.trim().split(/\s+/).length < 2 ? "Por favor, informe nome e sobrenome" : null;
      case "email": return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : "Hmm... esse e-mail não parece válido";
      case "data": return dataValida(v) ? null : "Informe uma data válida (dd/mm/aaaa)";
      case "telefone": return soDig(v).length === 11 ? null : "Informe o celular com DDD: (00) 9 0000-0000";
      case "cpf": return cpfValido(v) ? null : "CPF inválido. Confira os 11 números";
      case "moeda": return Number(soDig(v)) > 0 ? null : "Informe um valor";
    }
    return null;
  };

  const irPara = (id: string, novaRespostas: Record<string, string>, novoHist: string[], dir: "baixo" | "cima") => {
    setRespostas(novaRespostas);
    setHistorico(novoHist);
    setDirecao(dir);
    setAtualId(id);
  };

  const avancar = (valorEscolhido?: string) => {
    if (!atual || atual.tipo === "fim" || travado.current) return;
    let r = respostas;
    if (atual.campo) {
      const v = valorEscolhido ?? (atual.tipo === "upload" ? arquivos.map((f) => f.name).join(", ") : valorInput.trim());
      const e = validar(atual, v);
      if (e) { setErro(e); inputRef.current?.focus(); return; }
      r = { ...respostas, [atual.campo]: v };
      // Confirmação do modelo respondida com "Não": volta para a escolha do modelo.
      if (atual.id.startsWith("confirma_") && v === CONFIRMA_NAO && historico.length) {
        const semConfirmacao = { ...r };
        delete semConfirmacao[atual.campo];
        irPara(historico[historico.length - 1], semConfirmacao, historico.slice(0, -1), "cima");
        return;
      }
    }
    irPara(proximoId(atual, r), r, [...historico, atual.id], "baixo");
  };

  const voltar = () => {
    if (!historico.length || atual?.tipo === "fim") return;
    const r = atual?.campo && atual.tipo !== "upload" ? { ...respostas, [atual.campo]: valorInput.trim() } : respostas;
    irPara(historico[historico.length - 1], r, historico.slice(0, -1), "cima");
  };

  const escolher = (valor: string) => {
    if (!atual?.campo || travado.current) return;
    setRespostas((r) => ({ ...r, [atual.campo!]: valor }));
    travado.current = true;
    setTimeout(() => { travado.current = false; avancar(valor); }, 420);
  };

  // teclado: Enter avança; letras escolhem opção
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!atual || atual.tipo === "fim") return;
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); avancar(); return; }
      if ((atual.tipo === "escolha" || atual.tipo === "modelos") && !e.ctrlKey && !e.metaKey && !e.altKey && /^[a-z]$/i.test(e.key)) {
        const op = atual.opcoes?.[LETRAS.indexOf(e.key.toUpperCase())];
        if (op) escolher(op);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  /* ── envio ── */
  const enviar = useCallback(async () => {
    setEnvio("enviando");
    try {
      const out: Record<string, string> = {};
      for (const id of historico) {
        const p = porId[id];
        if (p?.campo && p.campo !== "comprovante") out[p.campo] = respostas[p.campo] ?? "";
      }
      if (out.telefone) out.telefone = "55 " + out.telefone;
      if (out.cpf) out.cpf = soDig(out.cpf);
      if (out.cpfConjuge) out.cpfConjuge = soDig(out.cpfConjuge);
      const anexos = historico.includes("comprovante")
        ? await Promise.all(arquivos.map(async (f) => ({ nome: f.name, tipo: f.type, base64: await paraBase64(f) })))
        : [];
      await enviarLead({ respostas: out, arquivos: anexos, site: honeypot.current?.value || undefined });
      setEnvio("ok");
      registrarEtapa("enviado", "✅ Simulação enviada", 99);
    } catch (e) {
      setErroEnvio((e as Error).message);
      setEnvio("erro");
      registrarEtapa("erro_envio", "⚠️ Erro ao enviar", 100);
    }
  }, [historico, porId, respostas, arquivos]);

  useEffect(() => {
    if (atualId === "fim") enviar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atualId]);

  // Depois do "Obrigado", volta sozinho para a página principal do catálogo.
  const [contagem, setContagem] = useState(SEGUNDOS_PARA_VOLTAR);
  useEffect(() => {
    if (envio !== "ok") return;
    if (contagem <= 0) { window.location.href = PAGINA_INICIAL; return; }
    const t = setTimeout(() => setContagem((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [envio, contagem]);

  /* ── arquivos ── */
  const addArquivos = (lista: FileList | null) => {
    if (!lista) return;
    setErro("");
    const novos = [...arquivos];
    for (const f of Array.from(lista)) {
      if (novos.length >= MAX_ARQ) { setErro(`Máximo de ${MAX_ARQ} arquivos`); break; }
      if (!/^image\/|application\/pdf/.test(f.type)) { setErro("Envie foto ou PDF"); continue; }
      if (f.size > MAX_MB * 1024 * 1024) { setErro(`"${f.name}" passa de ${MAX_MB} MB`); continue; }
      novos.push(f);
    }
    setArquivos(novos);
  };

  /* ── progresso ── */
  const progresso = useMemo(() => {
    if (!atual) return 0;
    if (atual.tipo === "fim") return 100;
    let restantes = 0, p: Passo | undefined = atual, guarda = 0;
    while (p && p.tipo !== "fim" && guarda++ < 50) { if (p.campo) restantes++; p = porId[proximoId(p)]; }
    const feitas = historico.filter((id) => porId[id]?.campo).length;
    return feitas + restantes ? (feitas / (feitas + restantes)) * 100 : 0;
  }, [atual, historico, porId, proximoId]);

  if (!cfg || !atual) {
    return <div className="sf-root"><div className="sf-tela"><div className="sf-conteudo"><div className="sf-spinner" /></div></div></div>;
  }

  const estilo = { "--sf-cor": cfg.corPrincipal || "#2979FF" } as CSSProperties;
  const logo = <header className="sf-topo"><img src={cfg.logoUrl ? imgUrl(cfg.logoUrl, 480, 85) : LOGO_PADRAO} onError={cfg.logoUrl ? aoFalhar(cfg.logoUrl) : undefined} alt="Simulação de financiamento habitacional" /></header>;

  if (!cfg.aceitandoRespostas) {
    return (
      <div className="sf-root" style={estilo}>
        {logo}
        <div className="sf-tela"><div className="sf-conteudo sf-final">
          <h1 className="sf-pergunta"><span><Md texto={cfg.fechadoTitulo} /></span></h1>
          <p className="sf-desc"><Md texto={cfg.fechadoTexto} /></p>
        </div></div>
      </div>
    );
  }

  const ePergunta = !!atual.campo;
  const numero = historico.filter((id) => porId[id]?.campo).length + 1;
  // Última pergunta: alguma resposta dela leva direto ao fim (ex.: estado civil, renda do cônjuge).
  const podeSerUltima = ePergunta && (atual.opcoes?.length && atual.prox
    ? atual.opcoes.some((o) => atual.prox!(o) === "fim")
    : proximoId(atual) === "fim");
  const valorSel = atual.campo ? respostas[atual.campo] : undefined;
  const recuo = ePergunta ? " sf-recuo" : "";

  return (
    <div className="sf-root" style={{ ...estilo, ["--sf-aviso-h" as string]: `${alturaAviso}px` } as CSSProperties}>
      <div className="sf-progresso" style={{ width: `${progresso}%` }} />
      {logo}
      <input ref={honeypot} className="sf-oculto" tabIndex={-1} autoComplete="off" aria-hidden="true" name="site" />

      <section key={atualId} className={`sf-tela ${direcao === "baixo" ? "sf-entra-baixo" : "sf-entra-cima"}`}>
        {atual.tipo === "fim" ? (
          <div className="sf-conteudo sf-final">
            {envio === "enviando" && (<><div className="sf-spinner" /><p className="sf-desc">Enviando suas respostas...</p></>)}
            {envio === "ok" && (<>
              <h1 className="sf-pergunta"><span><Md texto={atual.titulo} /></span></h1>
              <p className="sf-desc"><Md texto={atual.desc} /></p>
              <p className="sf-desc" style={{ marginBottom: 12 }}>
                Voltando para o catálogo em {Math.max(contagem, 0)} segundo{contagem === 1 ? "" : "s"}…
              </p>
              <div className="sf-acoes" style={{ justifyContent: "center" }}>
                <a className="sf-btn" href={PAGINA_INICIAL} style={{ textDecoration: "none" }}>Ir para o catálogo agora</a>
              </div>
            </>)}
            {envio === "erro" && (<>
              <h1 className="sf-pergunta"><span>Não conseguimos enviar 😕</span></h1>
              <p className="sf-desc">{erroEnvio}. Verifique sua internet e tente de novo.</p>
              <div className="sf-acoes" style={{ justifyContent: "center" }}>
                <button className="sf-btn" type="button" onClick={enviar}>Tentar novamente</button>
              </div>
            </>)}
          </div>
        ) : (
          <div className={`sf-conteudo${atual.id === "inicio" ? " sf-boas-vindas" : ""}`}>
            <h1 className="sf-pergunta">
              {ePergunta && <span className="sf-num">{numero} →</span>}
              <span><Md texto={atual.titulo} />{ePergunta && atual.obrigatorio && <span className="sf-obrig"> *</span>}</span>
            </h1>
            {atual.desc && <p className={"sf-desc" + recuo}><Md texto={atual.desc} /></p>}

            {atual.tipo === "escolha" && (
              <div className={"sf-opcoes" + recuo}>
                {atual.opcoes!.map((o, i) => (
                  <button key={o} type="button" className={`sf-opcao${valorSel === o ? " sf-sel" : ""}`} onClick={() => escolher(o)}>
                    <span className="sf-letra">{LETRAS[i]}</span><span>{o}</span>
                  </button>
                ))}
              </div>
            )}

            {atual.tipo === "modelos" && (
              <div className={"sf-modelos" + recuo}>
                {cfg.modelos.map((m, i) => (
                  <button key={m.nome + i} type="button" className={`sf-opcao sf-modelo${valorSel === m.nome ? " sf-sel" : ""}`} onClick={() => escolher(m.nome)}>
                    <span className="sf-foto">{m.imagemUrl ? <img {...fotoProps(m.imagemUrl, [400], "(min-width: 640px) 300px, 50vw")} alt={m.nome} loading="lazy" /> : "🏠"}</span>
                    <span className="sf-rodape"><span className="sf-letra">{LETRAS[i]}</span><span>{m.nome}</span></span>
                    {m.descricao && <span className="sf-info">{m.descricao}</span>}
                  </button>
                ))}
              </div>
            )}

            {atual.tipo === "upload" && (
              <div className={recuo.trim()}>
                <input ref={arquivoRef} type="file" accept="image/*,application/pdf" multiple className="sf-oculto"
                  tabIndex={-1} aria-hidden="true"
                  onChange={(e) => { addArquivos(e.target.files); e.target.value = ""; }} />
                <button
                  type="button"
                  className={`sf-upload${arrastando ? " sf-arrastando" : ""}`}
                  onClick={() => arquivoRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
                  onDragLeave={() => setArrastando(false)}
                  onDrop={(e) => { e.preventDefault(); setArrastando(false); addArquivos(e.dataTransfer.files); }}
                >
                  <div style={{ fontSize: 32 }}>📎</div>
                  <div><strong>Escolher arquivos</strong> ou tirar foto</div>
                  <div style={{ fontSize: 13, opacity: 0.75, marginTop: 4 }}>Foto ou PDF · até {MAX_ARQ} arquivos de {MAX_MB} MB</div>
                </button>
                <ul className="sf-lista">
                  {arquivos.map((f, i) => (
                    <li key={f.name + i}><span>📄 {f.name}</span>
                      <button type="button" onClick={() => setArquivos(arquivos.filter((_, j) => j !== i))}>remover</button></li>
                  ))}
                </ul>
              </div>
            )}

            {!["mensagem", "escolha", "modelos", "upload"].includes(atual.tipo) && (
              <div className={recuo.trim()}>
                <input
                  ref={inputRef}
                  className="sf-input"
                  type={atual.tipo === "email" ? "email" : "text"}
                  inputMode={({ data: "numeric", telefone: "tel", cpf: "numeric", moeda: "numeric", email: "email" } as Record<string, "numeric" | "tel" | "email">)[atual.tipo] || "text"}
                  autoComplete={({ nome: "name", email: "email", telefone: "tel-national" } as Record<string, string>)[atual.tipo] || "off"}
                  placeholder={PLACEHOLDER[atual.tipo]}
                  value={valorInput}
                  onChange={(e) => {
                    const m = MASCARAS[atual.tipo];
                    const v = m ? m(e.target.value) : e.target.value;
                    setValorInput(v);
                    // CPF: confere sozinho assim que os 11 números são digitados.
                    setErro(atual.tipo === "cpf" && soDig(v).length === 11 && !cpfValido(v) ? "CPF inválido. Confira os 11 números" : "");
                  }}
                />
              </div>
            )}

            {erro && <div className={"sf-erro" + recuo} role="alert">{erro}</div>}

            {/* Voltar e avançar: centralizados logo abaixo das opções. */}
            <div className="sf-acoes sf-centro">
              {historico.length > 0 && (
                <button className="sf-btn sf-btn-sec" type="button" onClick={voltar}>← Voltar</button>
              )}
              <button className="sf-btn" type="button" onClick={() => avancar()}>
                {atual.tipo === "mensagem" ? `${atual.cta || "Continuar"} →` : "Avançar →"}
              </button>
            </div>
          </div>
        )}
      </section>

      {atual.tipo !== "fim" && (
        <p ref={refAviso} className={`sf-aviso${podeSerUltima ? " sf-aviso-completo" : ""}`}>
          🔒 {podeSerUltima ? AVISO_DADOS : AVISO_DADOS_CURTO}{" "}
          <a href="/privacidade" target="_blank" rel="noopener">Política de Privacidade</a>
        </p>
      )}
    </div>
  );
}
