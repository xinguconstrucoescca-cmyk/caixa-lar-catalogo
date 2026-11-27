import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Home, LogOut, Eye, User, Loader2, RefreshCw, Trash2,
  ChevronLeft, ChevronRight, Ban, ShieldOff, Monitor, Smartphone, Tablet,
  Clock, Users, Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import {
  getTopIps, getAllVisits, clearVisitorLogs,
  getBlockedIps, blockIp, unblockIp,
  getTopProperties, getPropertyVisitorDurations,
  IpStat, VisitRow, BlockedIp, PropertyStat, PropertyVisitorStat,
} from "@/services/visitorService";

const PAGE_SIZE = 100;
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

// Formata segundos em "Xh Ym", "Xm Ys" ou "Xs"
const fmtDuration = (s: number) => {
  if (!s || s <= 0) return "—";
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m === 0) return `${sec}s`;
  if (m < 60) return `${m}m ${sec}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
};

const DeviceIcon = ({ type }: { type?: string }) => {
  if (type === "mobile") return <Smartphone className="w-3.5 h-3.5" />;
  if (type === "tablet") return <Tablet className="w-3.5 h-3.5" />;
  return <Monitor className="w-3.5 h-3.5" />;
};

const referrerLabel = (ref?: string) => {
  if (!ref) return "Direto";
  try {
    const host = new URL(ref).hostname.replace("www.", "");
    if (host.includes("google")) return "Google";
    if (host.includes("facebook") || host.includes("fb.")) return "Facebook";
    if (host.includes("instagram")) return "Instagram";
    if (host.includes("whatsapp")) return "WhatsApp";
    return host;
  } catch {
    return ref.slice(0, 30);
  }
};

type Tab = "models" | "top" | "all" | "blocked";

const AdminVisitors = () => {
  const { user, isAdmin, isLoading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [tab, setTab] = useState<Tab>("models");
  const [topIps, setTopIps] = useState<IpStat[]>([]);
  const [allVisits, setAllVisits] = useState<VisitRow[]>([]);
  const [totalVisits, setTotalVisits] = useState(0);
  const [blockedIps, setBlockedIps] = useState<BlockedIp[]>([]);
  const [properties, setProperties] = useState<PropertyStat[]>([]);

  // Dialog: usuários de um modelo específico
  const [selectedProp, setSelectedProp] = useState<PropertyStat | null>(null);
  const [propVisitors, setPropVisitors] = useState<PropertyVisitorStat[]>([]);
  const [loadingVisitors, setLoadingVisitors] = useState(false);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isClearOpen, setIsClearOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  // Block IP dialog
  const [blockTarget, setBlockTarget] = useState<string | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [isBlocking, setIsBlocking] = useState(false);

  // Unblock confirmation
  const [unblockTarget, setUnblockTarget] = useState<BlockedIp | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) navigate("/admin/login");
  }, [user, isAdmin, authLoading, navigate]);

  const loadData = async (p = page) => {
    setIsLoading(true);
    const [tops, visits, blocked, props] = await Promise.all([
      getTopIps(50),
      getAllVisits(p, PAGE_SIZE),
      getBlockedIps(),
      getTopProperties(50),
    ]);
    setTopIps(tops);
    setAllVisits(visits.rows);
    setTotalVisits(visits.total);
    setBlockedIps(blocked);
    setProperties(props);
    setIsLoading(false);
  };

  const openProperty = async (prop: PropertyStat) => {
    setSelectedProp(prop);
    setLoadingVisitors(true);
    const visitors = await getPropertyVisitorDurations(prop.property_id);
    setPropVisitors(visitors);
    setLoadingVisitors(false);
  };

  useEffect(() => {
    if (user && isAdmin) loadData(page);
  }, [user, isAdmin, page]);

  const handleClear = async () => {
    setIsClearing(true);
    const ok = await clearVisitorLogs();
    setIsClearing(false);
    setIsClearOpen(false);
    if (ok) {
      toast({ title: "Logs apagados", description: "Todos os registros foram removidos." });
      setTopIps([]); setAllVisits([]); setTotalVisits(0); setPage(0);
    } else {
      toast({ title: "Erro", description: "Não foi possível apagar.", variant: "destructive" });
    }
  };

  const handleBlock = async () => {
    if (!blockTarget) return;
    setIsBlocking(true);
    const ok = await blockIp(blockTarget, blockReason || undefined);
    setIsBlocking(false);
    if (ok) {
      toast({ title: "IP bloqueado", description: `${blockTarget} foi bloqueado.` });
      const blocked = await getBlockedIps();
      setBlockedIps(blocked);
    } else {
      toast({ title: "Erro", description: "IP já bloqueado ou erro ao salvar.", variant: "destructive" });
    }
    setBlockTarget(null);
    setBlockReason("");
  };

  const handleUnblock = async () => {
    if (!unblockTarget) return;
    const ok = await unblockIp(unblockTarget.id);
    if (ok) {
      toast({ title: "IP desbloqueado", description: `${unblockTarget.ip} foi liberado.` });
      setBlockedIps((prev) => prev.filter((b) => b.id !== unblockTarget.id));
    } else {
      toast({ title: "Erro", variant: "destructive" });
    }
    setUnblockTarget(null);
  };

  const handleLogout = async () => { await signOut(); navigate("/admin/login"); };
  const totalPages = Math.ceil(totalVisits / PAGE_SIZE);
  const blockedSet = new Set(blockedIps.map((b) => b.ip));

  if (authLoading || (!user && !authLoading)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="header-caixa">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center">
                <Home className="w-6 h-6 text-accent-foreground" />
              </div>
              <div>
                <span className="font-bold text-lg">Admin</span>
                <span className="text-xs opacity-80 block">Painel de Controle</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/" target="_blank">
                <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                  <Eye className="w-4 h-4" /><span className="hidden md:inline ml-2">Ver Site</span>
                </Button>
              </Link>
              <Link to="/admin/profile">
                <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                  <User className="w-4 h-4" /><span className="hidden md:inline ml-2">Conta</span>
                </Button>
              </Link>
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={handleLogout}>
                <LogOut className="w-4 h-4" /><span className="hidden md:inline ml-2">Sair</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Nav */}
      <div className="bg-card border-b">
        <div className="container mx-auto px-4">
          <nav className="flex gap-1 overflow-x-auto">
            {[
              { to: "/admin", label: "Imóveis" },
              { to: "/admin/settings", label: "Configurações" },
              { to: "/admin/formulario", label: "Formulário" },
              { to: "/admin/profile", label: "Minha Conta" },
            ].map(({ to, label }) => (
              <Link key={to} to={to} className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent">
                {label}
              </Link>
            ))}
            <button className="px-4 py-3 text-sm font-medium border-b-2 border-primary text-primary">
              Visitantes
            </button>
          </nav>
        </div>
      </div>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold">{totalVisits.toLocaleString("pt-BR")}</p>
            <p className="text-sm text-muted-foreground">Total de Visitas</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold">{topIps.length}</p>
            <p className="text-sm text-muted-foreground">IPs Únicos</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold text-orange-500">
              {allVisits.filter((v) => v.is_proxy).length}
            </p>
            <p className="text-sm text-muted-foreground">VPN / Proxy</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold text-destructive">{blockedIps.length}</p>
            <p className="text-sm text-muted-foreground">IPs Bloqueados</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm flex items-center gap-2 col-span-2 md:col-span-5">
            <Button variant="outline" size="sm" className="gap-1" onClick={() => loadData(0)}>
              <RefreshCw className="w-3.5 h-3.5" /> Atualizar
            </Button>
            <Button variant="destructive" size="sm" className="gap-1" onClick={() => setIsClearOpen(true)}>
              <Trash2 className="w-3.5 h-3.5" /> Limpar
            </Button>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex gap-1 border-b overflow-x-auto">
          {(["models", "top", "all", "blocked"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${tab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
            >
              {t === "models"
                ? "Modelos Mais Acessados"
                : t === "top"
                ? "Top IPs"
                : t === "all"
                ? "Todos os Acessos"
                : `Bloqueados (${blockedIps.length})`}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* ── MODELOS MAIS ACESSADOS ──────────────────────────────── */}
            {tab === "models" && (
              <div className="bg-card rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>Modelo</TableHead>
                        <TableHead className="text-right">Visualizações</TableHead>
                        <TableHead className="hidden sm:table-cell text-right">Visitantes</TableHead>
                        <TableHead className="hidden md:table-cell text-right">Tempo médio</TableHead>
                        <TableHead className="hidden md:table-cell text-right">Tempo total</TableHead>
                        <TableHead className="text-right">Usuários</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {properties.length === 0 ? (
                        <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Nenhum acesso a modelos ainda.</TableCell></TableRow>
                      ) : properties.map((p, i) => (
                        <TableRow key={p.path}>
                          <TableCell className="text-muted-foreground text-xs">{i + 1}</TableCell>
                          <TableCell>
                            <span className="flex items-center gap-2 font-medium">
                              <Building2 className="w-4 h-4 text-primary shrink-0" />
                              <Link to={`/imovel/${p.property_id}`} target="_blank" className="hover:underline">
                                {p.title || <span className="font-mono text-xs text-muted-foreground">{p.path}</span>}
                              </Link>
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge variant={i === 0 ? "default" : "secondary"}>{p.total_views.toLocaleString("pt-BR")}</Badge>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-right text-sm text-muted-foreground">
                            <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" />{p.unique_visitors.toLocaleString("pt-BR")}</span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-right text-sm text-muted-foreground">
                            <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{fmtDuration(p.avg_seconds)}</span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-right text-sm text-muted-foreground">{fmtDuration(p.total_seconds)}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => openProperty(p)}>
                              <Eye className="w-3.5 h-3.5" /> Ver
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ── TOP IPs ─────────────────────────────────────────────── */}
            {tab === "top" && (
              <div className="bg-card rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-8">#</TableHead>
                        <TableHead>IP</TableHead>
                        <TableHead className="hidden md:table-cell">Cidade / Estado</TableHead>
                        <TableHead className="hidden lg:table-cell">País</TableHead>
                        <TableHead className="text-right">Visitas</TableHead>
                        <TableHead className="hidden sm:table-cell text-right">Último Acesso</TableHead>
                        <TableHead className="text-right">Ação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {topIps.length === 0 ? (
                        <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Nenhum dado ainda.</TableCell></TableRow>
                      ) : topIps.map((row, i) => (
                        <TableRow key={row.ip} className={blockedSet.has(row.ip) ? "opacity-40" : ""}>
                          <TableCell className="text-muted-foreground text-xs">{i + 1}</TableCell>
                          <TableCell className="font-mono text-sm">{row.ip}</TableCell>
                          <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                            {[row.city, row.region].filter(Boolean).join(", ") || "—"}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">{row.country || "—"}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant={i === 0 ? "default" : "secondary"}>{Number(row.total).toLocaleString("pt-BR")}</Badge>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-right text-xs text-muted-foreground">{fmt(row.last_seen)}</TableCell>
                          <TableCell className="text-right">
                            {blockedSet.has(row.ip) ? (
                              <Badge variant="destructive" className="text-xs">Bloqueado</Badge>
                            ) : (
                              <Button variant="ghost" size="sm" className="h-7 text-destructive hover:text-destructive" onClick={() => setBlockTarget(row.ip)}>
                                <Ban className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ── ALL VISITS ──────────────────────────────────────────── */}
            {tab === "all" && (
              <div className="bg-card rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>IP</TableHead>
                        <TableHead className="hidden sm:table-cell">Dispositivo</TableHead>
                        <TableHead className="hidden md:table-cell">Cidade / CEP</TableHead>
                        <TableHead className="hidden lg:table-cell">Origem</TableHead>
                        <TableHead className="hidden lg:table-cell">Idioma</TableHead>
                        <TableHead className="hidden sm:table-cell">Página</TableHead>
                        <TableHead className="text-right">Data / Hora</TableHead>
                        <TableHead className="text-right">Ação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allVisits.length === 0 ? (
                        <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Sem registros.</TableCell></TableRow>
                      ) : allVisits.map((row) => (
                        <TableRow key={row.id} className={blockedSet.has(row.ip) ? "opacity-40" : ""}>
                          <TableCell className="font-mono text-xs">
                            <span className="flex items-center gap-1">
                              {row.ip}
                              {row.is_proxy && (
                                <Badge variant="destructive" className="text-[10px] px-1 py-0">VPN/Proxy</Badge>
                              )}
                            </span>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <DeviceIcon type={row.device_type} />
                              {row.device_type || "—"}
                            </span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                            {[row.city, row.region].filter(Boolean).join(", ") || "—"}
                            {row.zip_code && <span className="block text-[10px] opacity-60">CEP {row.zip_code}</span>}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                            {referrerLabel(row.referrer)}
                          </TableCell>
                          <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">{row.language || "—"}</TableCell>
                          <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">{row.path}</TableCell>
                          <TableCell className="text-right text-xs text-muted-foreground whitespace-nowrap">{fmt(row.visited_at)}</TableCell>
                          <TableCell className="text-right">
                            {!blockedSet.has(row.ip) && (
                              <Button variant="ghost" size="sm" className="h-7 text-destructive hover:text-destructive" onClick={() => setBlockTarget(row.ip)}>
                                <Ban className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t">
                    <span className="text-sm text-muted-foreground">Página {page + 1} de {totalPages} · {totalVisits.toLocaleString("pt-BR")} registros</span>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="w-4 h-4" /></Button>
                      <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}><ChevronRight className="w-4 h-4" /></Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── BLOCKED IPs ─────────────────────────────────────────── */}
            {tab === "blocked" && (
              <div className="bg-card rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>IP Bloqueado</TableHead>
                        <TableHead className="hidden sm:table-cell">Motivo</TableHead>
                        <TableHead className="hidden sm:table-cell text-right">Bloqueado em</TableHead>
                        <TableHead className="text-right">Ação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {blockedIps.length === 0 ? (
                        <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">Nenhum IP bloqueado.</TableCell></TableRow>
                      ) : blockedIps.map((b) => (
                        <TableRow key={b.id}>
                          <TableCell className="font-mono text-sm">{b.ip}</TableCell>
                          <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">{b.reason || "—"}</TableCell>
                          <TableCell className="hidden sm:table-cell text-right text-xs text-muted-foreground">{fmt(b.blocked_at)}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={() => setUnblockTarget(b)}>
                              <ShieldOff className="w-3.5 h-3.5" /> Desbloquear
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Usuários por modelo (tempo de permanência) */}
      <Dialog open={!!selectedProp} onOpenChange={(o) => { if (!o) { setSelectedProp(null); setPropVisitors([]); } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              {selectedProp?.title || "Modelo"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <div className="grid grid-cols-3 gap-3 mb-4 text-center">
              <div className="bg-muted rounded-lg p-2">
                <p className="text-lg font-bold">{selectedProp?.total_views.toLocaleString("pt-BR")}</p>
                <p className="text-[11px] text-muted-foreground">Visualizações</p>
              </div>
              <div className="bg-muted rounded-lg p-2">
                <p className="text-lg font-bold">{selectedProp?.unique_visitors.toLocaleString("pt-BR")}</p>
                <p className="text-[11px] text-muted-foreground">Visitantes</p>
              </div>
              <div className="bg-muted rounded-lg p-2">
                <p className="text-lg font-bold">{fmtDuration(selectedProp?.avg_seconds || 0)}</p>
                <p className="text-[11px] text-muted-foreground">Tempo médio</p>
              </div>
            </div>

            {loadingVisitors ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="max-h-[50vh] overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>IP</TableHead>
                      <TableHead className="hidden sm:table-cell">Cidade</TableHead>
                      <TableHead className="text-right">Acessos</TableHead>
                      <TableHead className="text-right">Tempo total</TableHead>
                      <TableHead className="hidden sm:table-cell text-right">Último acesso</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {propVisitors.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">Sem dados de usuários.</TableCell></TableRow>
                    ) : propVisitors.map((v) => (
                      <TableRow key={v.ip}>
                        <TableCell className="font-mono text-xs">{v.ip}</TableCell>
                        <TableCell className="hidden sm:table-cell text-xs text-muted-foreground">
                          {[v.city, v.region].filter(Boolean).join(", ") || "—"}
                        </TableCell>
                        <TableCell className="text-right text-sm">{v.views}</TableCell>
                        <TableCell className="text-right text-sm font-medium">
                          <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-muted-foreground" />{fmtDuration(v.total_seconds)}</span>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-right text-xs text-muted-foreground whitespace-nowrap">{fmt(v.last_seen)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Block IP dialog */}
      <Dialog open={!!blockTarget} onOpenChange={(o) => { if (!o) { setBlockTarget(null); setBlockReason(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bloquear IP {blockTarget}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">
              Este IP não conseguirá mais visualizar o catálogo. Você pode desbloquear a qualquer momento na aba Bloqueados.
            </p>
            <Input
              placeholder="Motivo (opcional)"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setBlockTarget(null); setBlockReason(""); }}>Cancelar</Button>
            <Button variant="destructive" onClick={handleBlock} disabled={isBlocking}>
              {isBlocking && <Loader2 className="w-4 h-4 animate-spin mr-2" />} Bloquear
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unblock confirmation */}
      <AlertDialog open={!!unblockTarget} onOpenChange={(o) => { if (!o) setUnblockTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desbloquear {unblockTarget?.ip}?</AlertDialogTitle>
            <AlertDialogDescription>O IP voltará a ter acesso ao site normalmente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleUnblock}>Desbloquear</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear logs confirmation */}
      <AlertDialog open={isClearOpen} onOpenChange={setIsClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar todos os logs?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove permanentemente {totalVisits.toLocaleString("pt-BR")} registros. IPs bloqueados não são afetados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleClear} disabled={isClearing} className="bg-destructive hover:bg-destructive/90">
              {isClearing && <Loader2 className="w-4 h-4 animate-spin mr-2" />} Apagar tudo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminVisitors;
