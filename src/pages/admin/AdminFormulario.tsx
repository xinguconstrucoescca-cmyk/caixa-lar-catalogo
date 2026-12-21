import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Home, LogOut, Eye, Save, Loader2, Upload, Trash2, Plus, ArrowUp, ArrowDown, ImageIcon, ExternalLink, Copy, Images, RotateCcw,
  CheckCircle2, Cloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { FunilSimulacao } from "@/components/admin/FunilSimulacao";
import { AlertasSistema } from "@/components/admin/AlertasSistema";
import {
  getAdminLeadFormConfig, saveLeadFormConfig, uploadImagemFormulario, getFotosDoCatalogo,
  getImoveisResumo, type ImovelResumo,
  CONFIG_PADRAO, type LeadFormConfig, type ModeloForm,
  getStatusOneDrive, conectarOneDrive, desconectarOneDrive, type StatusOneDrive,
  getDiagnosticoOneDrive, type DiagnosticoOneDrive,
} from "@/services/leadFormService";

const LOGO_PADRAO = "/logo-catalogo-480.webp";

const AbaAdmin = ({ to, children, ativa }: { to: string; children: React.ReactNode; ativa?: boolean }) =>
  ativa ? (
    <button className="px-4 py-3 text-sm font-medium border-b-2 border-primary text-primary whitespace-nowrap">{children}</button>
  ) : (
    <Link to={to} className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent whitespace-nowrap">
      {children}
    </Link>
  );

const Secao = ({ titulo, desc, children }: { titulo: string; desc?: string; children: React.ReactNode }) => (
  <div className="bg-card rounded-xl p-6 shadow-sm mb-6">
    <h2 className="text-lg font-bold mb-1">{titulo}</h2>
    {desc && <p className="text-sm text-muted-foreground mb-4">{desc}</p>}
    <div className="space-y-4">{children}</div>
  </div>
);

const AdminFormulario = () => {
  const [cfg, setCfg] = useState<LeadFormConfig>(CONFIG_PADRAO);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [alterado, setAlterado] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState<number | "logo" | null>(null);
  const [catalogo, setCatalogo] = useState<{ titulo: string; url: string }[] | null>(null);
  const [escolhendoPara, setEscolhendoPara] = useState<number | null>(null);
  const [od, setOd] = useState<(StatusOneDrive & { erro?: string }) | null>(null);
  const [conectandoOd, setConectandoOd] = useState(false);
  const [retornoOd, setRetornoOd] = useState<{ ok: boolean; msg: string } | null>(null);
  const [diag, setDiag] = useState<DiagnosticoOneDrive | { falha: string } | "carregando" | null>(null);
  const voltouDoLogin = useRef(false);
  const fotoRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const alvoFoto = useRef<number>(0);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, isAdmin, isLoading: authLoading, signOut } = useAuth();
  const linkFormulario = `${window.location.origin}/simulacao`;

  useEffect(() => {
    if (authLoading) return;
    if (!user) navigate("/admin/login");
    else if (!isAdmin) navigate("/");
  }, [user, isAdmin, authLoading, navigate]);

  // Imóveis do catálogo e os modelos ligados quando a página abriu (ver salvar).
  const [imoveis, setImoveis] = useState<ImovelResumo[]>([]);
  const idsCarregados = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user || !isAdmin) return;
    getImoveisResumo().then(setImoveis).catch(() => setImoveis([]));
    getAdminLeadFormConfig()
      .then((c) => { idsCarregados.current = new Set(c.modelos.map((m) => m.imovelId).filter(Boolean) as string[]); setCfg(c); })
      .catch((e) => toast({ title: "Erro ao carregar", description: e.message, variant: "destructive" }))
      .finally(() => setCarregando(false));
  }, [user, isAdmin, toast]);

  // status da conexão do OneDrive + retorno do login da Microsoft (?onedrive=ok|erro&msg=)
  const carregarOd = useCallback(() => {
    getStatusOneDrive()
      .then((s) => setOd(s))
      .catch((e) => setOd({ configurado: false, conectado: false, conta: null, conectadoEm: null, redirectUri: "", erro: e.message }));
  }, []);
  const rodarDiagnostico = useCallback(() => {
    setDiag("carregando");
    getDiagnosticoOneDrive().then(setDiag).catch((e) => setDiag({ falha: (e as Error).message }));
  }, []);
  useEffect(() => {
    if (!user || !isAdmin) return;
    carregarOd();
    const q = new URLSearchParams(window.location.search);
    const r = q.get("onedrive");
    if (r) {
      const msg = q.get("msg") || "";
      // Voltou do login da Microsoft: mostra o quadro do OneDrive e deixa o resultado fixo na tela.
      voltouDoLogin.current = true;
      setRetornoOd(r === "ok" ? { ok: true, msg } : { ok: false, msg });
      if (r === "ok") toast({ title: "OneDrive conectado", description: msg ? `Conta: ${msg}` : undefined });
      else rodarDiagnostico();
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [user, isAdmin, carregarOd, rodarDiagnostico, toast]);

  // Depois que a configuração carrega, se voltou do login, já marca a opção OneDrive.
  useEffect(() => {
    if (!carregando && voltouDoLogin.current) {
      voltouDoLogin.current = false;
      if (cfg.armazenamento !== "onedrive") set("armazenamento", "onedrive");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregando]);

  const conectar = async () => {
    if (alterado && !confirm("Há alterações não salvas no formulário. Conectar agora vai sair da página e perdê-las. Continuar?")) return;
    setConectandoOd(true);
    try { setAlterado(false); await conectarOneDrive(); }
    catch (e) { toast({ title: "OneDrive", description: (e as Error).message, variant: "destructive" }); setConectandoOd(false); }
  };
  const desconectar = async () => {
    if (!confirm("Desconectar o OneDrive? Novos comprovantes não poderão ser salvos lá até conectar de novo.")) return;
    try { await desconectarOneDrive(); carregarOd(); toast({ title: "OneDrive desconectado" }); }
    catch (e) { toast({ title: "OneDrive", description: (e as Error).message, variant: "destructive" }); }
  };

  // avisa ao sair da página com alterações não salvas
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (alterado) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [alterado]);

  const set = <K extends keyof LeadFormConfig>(k: K, v: LeadFormConfig[K]) => { setCfg((c) => ({ ...c, [k]: v })); setAlterado(true); };
  const setModelo = (i: number, patch: Partial<ModeloForm>) =>
    set("modelos", cfg.modelos.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const moverModelo = (i: number, d: -1 | 1) => {
    const l = [...cfg.modelos];
    const j = i + d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    set("modelos", l);
  };
  const addModelo = () => {
    const n = cfg.modelos.length + 1;
    set("modelos", [...cfg.modelos, { nome: `Modelo ${String(n).padStart(2, "0")}`, descricao: "", imagemUrl: null }]);
  };

  const salvar = async () => {
    const nomes = cfg.modelos.map((m) => m.nome.trim());
    if (nomes.some((n) => !n)) return toast({ title: "Modelo sem nome", description: "Preencha o nome de todos os modelos.", variant: "destructive" });
    if (new Set(nomes).size !== nomes.length) return toast({ title: "Nomes repetidos", description: "Cada modelo precisa de um nome diferente.", variant: "destructive" });
    const semTexto = cfg.modelos.find((m) => m.confirmacaoAtiva && !m.confirmacaoTexto?.trim());
    if (semTexto) return toast({ title: "Pergunta sem texto", description: `Escreva o texto da pergunta de confirmação do ${semTexto.nome.trim()} ou desligue a opção.`, variant: "destructive" });
    if (!cfg.planilhaId?.trim()) return toast({ title: "Planilha", description: "Informe o ID da planilha de destino.", variant: "destructive" });
    if (cfg.armazenamento === "onedrive" && !od?.conectado) {
      return toast({ title: "OneDrive", description: "Conecte uma conta do OneDrive antes de salvar com essa opção.", variant: "destructive" });
    }
    setSalvando(true);
    try {
      // Imóvel criado com esta página aberta: o modelo dele entrou no banco depois que
      // ela carregou. Mantém esses modelos para o salvar não apagá-los.
      const novos = (await getAdminLeadFormConfig()).modelos.filter((m) =>
        m.imovelId && !idsCarregados.current.has(m.imovelId) && !cfg.modelos.some((x) => x.imovelId === m.imovelId));
      const modelos = [...cfg.modelos, ...novos].map((m) => ({ ...m, nome: m.nome.trim(), descricao: m.descricao.trim(), confirmacaoTexto: m.confirmacaoTexto?.trim() || "" }));
      await saveLeadFormConfig({ ...cfg, modelos });
      idsCarregados.current = new Set(modelos.map((m) => m.imovelId).filter(Boolean) as string[]);
      if (novos.length) setCfg((c) => ({ ...c, modelos }));
      setAlterado(false);
      toast({ title: "Formulário salvo", description: "As mudanças já aparecem no formulário." });
    } catch (e) {
      toast({ title: "Erro ao salvar", description: (e as Error).message, variant: "destructive" });
    } finally {
      setSalvando(false);
    }
  };

  const enviarFoto = async (file: File | undefined, alvo: number | "logo") => {
    if (!file) return;
    setEnviandoFoto(alvo);
    try {
      const url = await uploadImagemFormulario(file, alvo === "logo" ? "logo" : "modelo");
      if (alvo === "logo") set("logoUrl", url);
      else setModelo(alvo, { imagemUrl: url });
    } catch (e) {
      toast({ title: "Erro no envio da imagem", description: (e as Error).message, variant: "destructive" });
    } finally {
      setEnviandoFoto(null);
    }
  };

  const abrirCatalogo = async (i: number) => {
    setEscolhendoPara(i);
    if (!catalogo) {
      try { setCatalogo(await getFotosDoCatalogo()); }
      catch (e) { toast({ title: "Erro", description: (e as Error).message, variant: "destructive" }); setCatalogo([]); }
    }
  };

  const sair = async () => { await signOut(); navigate("/admin/login"); };

  if (authLoading || !user) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="header-caixa">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center"><Home className="w-6 h-6 text-accent-foreground" /></div>
              <div><span className="font-bold text-lg">Admin</span><span className="text-xs opacity-80 block">Painel de Controle</span></div>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/" target="_blank">
                <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                  <Eye className="w-4 h-4" /><span className="hidden md:inline ml-2">Ver Site</span>
                </Button>
              </Link>
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={sair}>
                <LogOut className="w-4 h-4" /><span className="hidden md:inline ml-2">Sair</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="bg-card border-b">
        <div className="container mx-auto px-4">
          <nav className="flex gap-1 overflow-x-auto">
            <AbaAdmin to="/admin">Imóveis</AbaAdmin>
            <AbaAdmin to="/admin/settings">Configurações</AbaAdmin>
            <AbaAdmin to="/admin/formulario" ativa>Formulário</AbaAdmin>
            <AbaAdmin to="/admin/profile">Minha Conta</AbaAdmin>
            <AbaAdmin to="/admin/visitors">Visitantes</AbaAdmin>
          </nav>
        </div>
      </div>

      <main className="container mx-auto px-4 py-6">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-bold mb-2">Formulário de Simulação</h1>
          <p className="text-sm text-muted-foreground mb-6">
            As respostas vão direto para a planilha Google, no mesmo formato do formulário antigo.
          </p>

          {carregando ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : (
            <>
              <Secao titulo="Alertas e backup" desc="Simulações que não entraram na planilha (ficam guardadas aqui para você não perder o cliente), avisos do OneDrive e o backup semanal.">
                <AlertasSistema />
              </Secao>

              <Secao titulo="Link e status">
                <div className="flex flex-wrap items-center gap-2">
                  <Input readOnly value={linkFormulario} className="flex-1 min-w-[220px]" />
                  <Button variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(linkFormulario); toast({ title: "Link copiado" }); }}>
                    <Copy className="w-4 h-4 mr-1" /> Copiar
                  </Button>
                  <a href="/simulacao" target="_blank" rel="noreferrer">
                    <Button variant="outline" size="sm"><ExternalLink className="w-4 h-4 mr-1" /> Abrir</Button>
                  </a>
                </div>
                <p className="text-xs text-muted-foreground">
                  Para o botão “Simular Financiamento” do site abrir este formulário, use <strong>/simulacao</strong> como link do botão em Configurações.
                </p>
                <div className="flex items-center justify-between gap-4 border rounded-lg p-3">
                  <div>
                    <Label className="text-base">Recebendo respostas</Label>
                    <p className="text-xs text-muted-foreground">Desligado, o formulário mostra a mensagem de “fechado”.</p>
                  </div>
                  <Switch checked={cfg.aceitandoRespostas} onCheckedChange={(v) => set("aceitandoRespostas", v)} />
                </div>
              </Secao>

              <Secao titulo="Funil do formulário" desc="Quantas pessoas chegaram em cada pergunta. Mostra onde o cliente desiste. Não guarda respostas nem dados pessoais.">
                <FunilSimulacao />
              </Secao>

              <Secao titulo="Modelos (pergunta 2)" desc="Fotos e nomes que aparecem em “Qual modelo deseja simular?”. O nome do modelo é o que vai para a planilha — use o mesmo nome do painel de simulação (ex.: Modelo 01). Imóvel novo no catálogo entra aqui sozinho; imóvel inativo some do formulário.">
                <div className="grid sm:grid-cols-2 gap-4">
                  {cfg.modelos.map((m, i) => (
                    <div key={i} className="border rounded-lg p-3 space-y-2">
                      <div className="aspect-square rounded-md overflow-hidden bg-white border flex items-center justify-center relative">
                        {enviandoFoto === i ? (
                          <Loader2 className="w-6 h-6 animate-spin text-primary" />
                        ) : m.imagemUrl ? (
                          <img src={m.imagemUrl} alt={m.nome} className="w-full h-full object-contain bg-white" />
                        ) : (
                          <ImageIcon className="w-8 h-8 text-muted-foreground" />
                        )}
                        <span className="absolute top-1 left-1 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded">
                          {String.fromCharCode(65 + i)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <Button type="button" variant="outline" size="sm" onClick={() => { alvoFoto.current = i; fotoRef.current?.click(); }} disabled={enviandoFoto !== null}>
                          <Upload className="w-3.5 h-3.5 mr-1" /> Enviar foto
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={() => abrirCatalogo(i)}>
                          <Images className="w-3.5 h-3.5 mr-1" /> Do catálogo
                        </Button>
                        {m.imagemUrl && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setModelo(i, { imagemUrl: null })} title="Remover foto">
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                      <div>
                        <Label className="text-xs">Imóvel do catálogo</Label>
                        <select
                          className="w-full h-9 rounded-md border border-input bg-background px-2 text-sm"
                          value={m.imovelId || ""}
                          onChange={(e) => setModelo(i, { imovelId: e.target.value || undefined })}
                        >
                          <option value="">Nenhum (aparece sempre)</option>
                          {imoveis.map((im) => (
                            <option key={im.id} value={im.id}>{im.titulo}{im.ativo ? "" : " (inativo)"}</option>
                          ))}
                        </select>
                        {(() => {
                          if (!m.imovelId) return null;
                          const im = imoveis.find((x) => x.id === m.imovelId);
                          if (!im) return imoveis.length ? <p className="text-[11px] text-amber-600 mt-1">Imóvel não encontrado (foi apagado?).</p> : null;
                          return im.ativo
                            ? <p className="text-[11px] text-green-700 mt-1">Ativo no catálogo: aparece no formulário.{!m.imagemUrl && " Sem foto aqui, usa a foto do imóvel."}</p>
                            : <p className="text-[11px] text-amber-600 mt-1">Inativo no catálogo: <strong>não aparece</strong> no formulário.</p>;
                        })()}
                      </div>
                      <div>
                        <Label className="text-xs">Nome (vai para a planilha)</Label>
                        <Input value={m.nome} onChange={(e) => setModelo(i, { nome: e.target.value })} />
                      </div>
                      <div>
                        <Label className="text-xs">Descrição curta</Label>
                        <Textarea rows={2} value={m.descricao} onChange={(e) => setModelo(i, { descricao: e.target.value })} placeholder="Ex.: 2 Quartos, 1 Banheiro" />
                      </div>
                      <div className="rounded-md border p-2 space-y-2">
                        <label className="flex items-center justify-between gap-2 text-xs font-medium">
                          Pergunta de confirmação (Sim / Não)
                          <Switch checked={!!m.confirmacaoAtiva} onCheckedChange={(v) => setModelo(i, { confirmacaoAtiva: v })} />
                        </label>
                        {m.confirmacaoAtiva && (
                          <>
                            <Textarea rows={3} value={m.confirmacaoTexto || ""} onChange={(e) => setModelo(i, { confirmacaoTexto: e.target.value })}
                              placeholder="Ex.: Este modelo precisa de um lote com no mínimo 10 m de frente. Deseja continuar?" />
                            <p className="text-[11px] text-muted-foreground">Mostrada ao cliente depois de escolher este modelo. <strong>Sim</strong> segue o formulário; <strong>Não</strong> volta para a escolha do modelo. A 1ª linha é a pergunta; as linhas de baixo aparecem como explicação. Use **texto** para negrito.</p>
                          </>
                        )}
                      </div>
                      <div className="flex justify-between">
                        <div className="flex gap-1">
                          <Button type="button" variant="ghost" size="icon" disabled={i === 0} onClick={() => moverModelo(i, -1)} title="Subir"><ArrowUp className="w-4 h-4" /></Button>
                          <Button type="button" variant="ghost" size="icon" disabled={i === cfg.modelos.length - 1} onClick={() => moverModelo(i, 1)} title="Descer"><ArrowDown className="w-4 h-4" /></Button>
                        </div>
                        <Button type="button" variant="ghost" size="sm" className="text-destructive"
                          onClick={() => { if (confirm(`Remover ${m.nome} do formulário?`)) set("modelos", cfg.modelos.filter((_, j) => j !== i)); }}>
                          <Trash2 className="w-4 h-4 mr-1" /> Remover
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Button type="button" variant="outline" onClick={addModelo} disabled={cfg.modelos.length >= 26}>
                  <Plus className="w-4 h-4 mr-1" /> Adicionar modelo
                </Button>
                <input ref={fotoRef} type="file" accept="image/*" className="hidden"
                  onChange={(e) => { enviarFoto(e.target.files?.[0], alvoFoto.current); e.target.value = ""; }} />
                <div>
                  <Label>Texto da pergunta dos modelos</Label>
                  <Textarea rows={3} value={cfg.modeloTexto} onChange={(e) => set("modeloTexto", e.target.value)} />
                </div>
              </Secao>

              <Secao titulo="Aparência">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-60 h-28 border rounded-md flex items-center justify-center bg-white">
                    {enviandoFoto === "logo" ? <Loader2 className="w-5 h-5 animate-spin" /> :
                      <img src={cfg.logoUrl || LOGO_PADRAO} alt="Logo" className="max-h-24 max-w-[13.5rem] object-contain" />}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => logoRef.current?.click()} disabled={enviandoFoto !== null}>
                      <Upload className="w-4 h-4 mr-1" /> Trocar logo
                    </Button>
                    {cfg.logoUrl && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => set("logoUrl", null)}>
                        <RotateCcw className="w-4 h-4 mr-1" /> Voltar para CAIXA Aqui
                      </Button>
                    )}
                  </div>
                  <input ref={logoRef} type="file" accept="image/*" className="hidden"
                    onChange={(e) => { enviarFoto(e.target.files?.[0], "logo"); e.target.value = ""; }} />
                </div>
                <div className="flex items-center gap-3">
                  <Label htmlFor="cor">Cor principal</Label>
                  <input id="cor" type="color" value={cfg.corPrincipal} onChange={(e) => set("corPrincipal", e.target.value)} className="h-9 w-14 rounded border" />
                  <Input value={cfg.corPrincipal} onChange={(e) => set("corPrincipal", e.target.value)} className="w-32" />
                </div>
                <div>
                  <Label>Cidade (pergunta do lote)</Label>
                  <Input value={cfg.cidade} onChange={(e) => set("cidade", e.target.value)} />
                </div>
              </Secao>

              <Secao titulo="Textos" desc="Use **texto** para deixar em negrito.">
                <div><Label>Boas-vindas — título</Label><Textarea rows={3} value={cfg.boasVindasTitulo} onChange={(e) => set("boasVindasTitulo", e.target.value)} /></div>
                <div><Label>Boas-vindas — texto</Label><Textarea rows={3} value={cfg.boasVindasTexto} onChange={(e) => set("boasVindasTexto", e.target.value)} /></div>
                <div><Label>Final — título</Label><Input value={cfg.finalTitulo} onChange={(e) => set("finalTitulo", e.target.value)} /></div>
                <div><Label>Final — texto</Label><Textarea rows={2} value={cfg.finalTexto} onChange={(e) => set("finalTexto", e.target.value)} /></div>
                <div><Label>Formulário fechado — título</Label><Input value={cfg.fechadoTitulo} onChange={(e) => set("fechadoTitulo", e.target.value)} /></div>
                <div><Label>Formulário fechado — texto</Label><Textarea rows={2} value={cfg.fechadoTexto} onChange={(e) => set("fechadoTexto", e.target.value)} /></div>
              </Secao>

              <Secao titulo="Comprovantes de renda" desc="Onde guardar os arquivos enviados no formulário. Na planilha vai um link para os comprovantes de cada cliente.">
                <div className="grid sm:grid-cols-2 gap-2">
                  {([
                    ["onedrive", "OneDrive (pasta da empresa)", "Não usa o armazenamento do Supabase. Cada arquivo é salvo com o nome do cliente."],
                    ["supabase", "Supabase (privado)", "Funciona sem configurar nada extra."],
                  ] as const).map(([v, t, d]) => (
                    <button key={v} type="button" onClick={() => set("armazenamento", v)}
                      className={`text-left border rounded-lg p-3 ${cfg.armazenamento === v ? "border-primary ring-1 ring-primary bg-primary/5" : ""}`}>
                      <span className="font-medium block">{t}</span>
                      <span className="text-xs text-muted-foreground">{d}</span>
                    </button>
                  ))}
                </div>
                {cfg.armazenamento === "onedrive" && (
                  <>
                    <div className="border rounded-lg p-3 space-y-2">
                      {!od ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Verificando conexão…</div>
                      ) : od.erro ? (
                        <p className="text-sm text-destructive">{od.erro}</p>
                      ) : od.conectado ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm">
                            <CheckCircle2 className="w-5 h-5 text-green-600" />
                            <span>Conectado como <strong>{od.conta}</strong></span>
                          </div>
                          <div className="flex gap-2">
                            <Button type="button" variant="outline" size="sm" onClick={conectar} disabled={conectandoOd}>Trocar conta</Button>
                            <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={desconectar}>Desconectar</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm text-muted-foreground">
                            {od.configurado ? "Nenhuma conta conectada." : "Falta cadastrar os segredos MS_CLIENT_ID, MS_CLIENT_SECRET e MS_TENANT_ID no Supabase."}
                          </span>
                          <Button type="button" size="sm" onClick={conectar} disabled={!od.configurado || conectandoOd}>
                            {conectandoOd ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Cloud className="w-4 h-4 mr-1" />}
                            Conectar OneDrive
                          </Button>
                        </div>
                      )}
                      {retornoOd && !retornoOd.ok && !od?.conectado && (
                        <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
                          <p className="font-medium text-destructive">A Microsoft recusou a conexão</p>
                          <p className="text-destructive/90 break-words">{retornoOd.msg}</p>
                        </div>
                      )}
                      {retornoOd?.ok && od?.conectado && (
                        <p className="text-sm text-green-700">Conexão feita. Clique em <strong>Salvar formulário</strong> para passar a usar o OneDrive.</p>
                      )}
                      {od && !od.erro && !od.conectado && (
                        <>
                          <p className="text-xs text-muted-foreground">
                            Endereço de retorno para cadastrar no aplicativo do Microsoft Entra: <code className="break-all">{od.redirectUri}</code>
                          </p>
                          {od.configurado && (
                            <Button type="button" variant="outline" size="sm" onClick={rodarDiagnostico} disabled={diag === "carregando"}>
                              {diag === "carregando" ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : null}
                              Testar segredos
                            </Button>
                          )}
                        </>
                      )}
                      {diag && diag !== "carregando" && !od?.conectado && (
                        "falha" in diag ? (
                          <p className="text-sm text-destructive">{diag.falha}</p>
                        ) : (
                          <ul className="text-sm space-y-1">
                            {[
                              [diag.teste.aceito, diag.teste.aceito ? "A Microsoft aceitou o app e o segredo" : `Teste com a Microsoft: ${diag.teste.erro}`],
                              [diag.clientIdValido, `MS_CLIENT_ID ${diag.clientIdValido ? `ok (${diag.clientId})` : "vazio ou em formato errado"}`],
                              [diag.tenantPreenchido && diag.tenantValido, diag.tenantPreenchido ? (diag.tenantValido ? "MS_TENANT_ID ok" : "MS_TENANT_ID em formato errado") : "MS_TENANT_ID vazio"],
                              [diag.segredoPreenchido && !diag.segredoPareceId, !diag.segredoPreenchido ? "MS_CLIENT_SECRET vazio"
                                : diag.segredoPareceId ? "MS_CLIENT_SECRET parece ser o “ID do segredo” — cole a coluna “Valor”"
                                : `MS_CLIENT_SECRET com ${diag.segredoTamanho} caracteres${diag.segredoTamanho < 30 ? " (curto demais: o Valor costuma ter ~40)" : ""}`],
                              [!diag.segredoTemEspacos && !diag.segredoTemAspas, diag.segredoTemEspacos ? "MS_CLIENT_SECRET tem espaços ou quebras de linha — cole de novo sem eles"
                                : diag.segredoTemAspas ? "MS_CLIENT_SECRET tem aspas — cole sem as aspas" : "Sem espaços ou aspas sobrando"],
                            ].map(([ok, texto], i) => (
                              <li key={i} className={`flex gap-2 ${ok ? "text-green-700" : "text-destructive"}`}>
                                <span>{ok ? "✓" : "✗"}</span><span className="break-words">{texto as string}</span>
                              </li>
                            ))}
                          </ul>
                        )
                      )}
                    </div>
                    <div>
                      <Label>Pasta no OneDrive</Label>
                      <Input value={cfg.onedrivePasta || ""} onChange={(e) => set("onedrivePasta", e.target.value)} placeholder="Comprovantes Simulação" />
                      <p className="text-xs text-muted-foreground mt-1">Será criada se não existir. Os arquivos ficam todos nela, com o nome do cliente — ex.: Comprovantes Simulação/Maria Silva.pdf (vários arquivos: Maria Silva - 1.pdf, Maria Silva - 2.jpg)</p>
                    </div>
                    <div>
                      <Label>Quem pode abrir o link da planilha</Label>
                      <div className="flex flex-wrap gap-2 mt-1">
                        <Button type="button" size="sm" variant={cfg.onedriveLink !== "anonymous" ? "default" : "outline"} onClick={() => set("onedriveLink", "organization")}>
                          Só pessoas da empresa (recomendado)
                        </Button>
                        <Button type="button" size="sm" variant={cfg.onedriveLink === "anonymous" ? "default" : "outline"} onClick={() => set("onedriveLink", "anonymous")}>
                          Qualquer pessoa com o link
                        </Button>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground border-l-2 pl-2">
                      Usa o aplicativo Microsoft próprio do catálogo (permissões delegadas Files.ReadWrite, offline_access e User.Read).
                      O sistema só acessa o OneDrive da conta conectada.
                    </p>
                  </>
                )}
              </Secao>

              <Secao titulo="Planilha de destino" desc="Planilha Google que recebe as respostas. A conta de serviço precisa ter acesso de edição a ela.">
                <div>
                  <Label>ID da planilha</Label>
                  <Input value={cfg.planilhaId || ""} onChange={(e) => {
                    const v = e.target.value.trim();
                    const m = v.match(/\/d\/([\w-]+)/); // aceita colar o link inteiro
                    set("planilhaId", m ? m[1] : v);
                  }} placeholder="Cole o link ou o ID da planilha" />
                </div>
                <div>
                  <Label>Aba</Label>
                  <Input value={cfg.planilhaAba || ""} onChange={(e) => set("planilhaAba", e.target.value)} placeholder="Clientes" />
                </div>
              </Secao>
            </>
          )}
        </div>
      </main>

      {/* barra fixa de salvar */}
      <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 z-20">
        <div className="container mx-auto px-4 flex items-center justify-end gap-3">
          {alterado && <span className="text-sm text-muted-foreground">Alterações não salvas</span>}
          <Button onClick={salvar} disabled={salvando || carregando || !alterado}>
            {salvando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Salvar formulário
          </Button>
        </div>
      </div>

      <Dialog open={escolhendoPara !== null} onOpenChange={(o) => !o && setEscolhendoPara(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Escolher foto do catálogo</DialogTitle></DialogHeader>
          {!catalogo ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>
          ) : catalogo.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma foto encontrada no catálogo.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {catalogo.map((f) => (
                <button key={f.url} type="button" className="text-left border rounded-md overflow-hidden hover:ring-2 hover:ring-primary"
                  onClick={() => { if (escolhendoPara !== null) setModelo(escolhendoPara, { imagemUrl: f.url }); setEscolhendoPara(null); }}>
                  <img src={f.url} alt={f.titulo} className="w-full aspect-[4/3] object-cover" loading="lazy" />
                  <span className="block text-xs p-1.5 truncate">{f.titulo}</span>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminFormulario;
