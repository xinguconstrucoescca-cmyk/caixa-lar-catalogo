import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Home, LogOut, Eye, User, Loader2, RefreshCw, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { getTopIps, getAllVisits, clearVisitorLogs, IpStat, VisitRow } from "@/services/visitorService";

const PAGE_SIZE = 100;

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

const AdminVisitors = () => {
  const { user, isAdmin, isLoading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [topIps, setTopIps] = useState<IpStat[]>([]);
  const [allVisits, setAllVisits] = useState<VisitRow[]>([]);
  const [totalVisits, setTotalVisits] = useState(0);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isClearOpen, setIsClearOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) navigate("/admin/login");
  }, [user, isAdmin, authLoading, navigate]);

  const loadData = async (p = page) => {
    setIsLoading(true);
    const [tops, visits] = await Promise.all([
      getTopIps(50),
      getAllVisits(p, PAGE_SIZE),
    ]);
    setTopIps(tops);
    setAllVisits(visits.rows);
    setTotalVisits(visits.total);
    setIsLoading(false);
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
      toast({ title: "Logs apagados", description: "Todos os registros de visitas foram removidos." });
      setTopIps([]);
      setAllVisits([]);
      setTotalVisits(0);
      setPage(0);
    } else {
      toast({ title: "Erro", description: "Não foi possível apagar os logs.", variant: "destructive" });
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/admin/login");
  };

  const totalPages = Math.ceil(totalVisits / PAGE_SIZE);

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
                  <Eye className="w-4 h-4" />
                  <span className="hidden md:inline ml-2">Ver Site</span>
                </Button>
              </Link>
              <Link to="/admin/profile">
                <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                  <User className="w-4 h-4" />
                  <span className="hidden md:inline ml-2">Conta</span>
                </Button>
              </Link>
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={handleLogout}>
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline ml-2">Sair</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-card border-b">
        <div className="container mx-auto px-4">
          <nav className="flex gap-1 overflow-x-auto">
            <Link to="/admin" className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent">
              Imóveis
            </Link>
            <Link to="/admin/settings" className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent">
              Configurações
            </Link>
            <Link to="/admin/profile" className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent">
              Minha Conta
            </Link>
            <button className="px-4 py-3 text-sm font-medium border-b-2 border-primary text-primary">
              Visitantes
            </button>
          </nav>
        </div>
      </div>

      <main className="container mx-auto px-4 py-6 space-y-8">
        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold">{totalVisits.toLocaleString("pt-BR")}</p>
            <p className="text-sm text-muted-foreground">Total de Visitas</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold">{topIps.length}</p>
            <p className="text-sm text-muted-foreground">IPs Únicos</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm col-span-2 md:col-span-1 flex items-center gap-3">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => loadData(0)}>
              <RefreshCw className="w-4 h-4" /> Atualizar
            </Button>
            <Button variant="destructive" size="sm" className="gap-2" onClick={() => setIsClearOpen(true)}>
              <Trash2 className="w-4 h-4" /> Limpar Logs
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Top IPs */}
            <section>
              <h2 className="text-lg font-semibold mb-3">IPs com Mais Acessos (Top 50)</h2>
              <div className="bg-card rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">#</TableHead>
                        <TableHead>Endereço IP</TableHead>
                        <TableHead className="text-right">Visitas</TableHead>
                        <TableHead className="text-right hidden sm:table-cell">Último Acesso</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {topIps.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                            Nenhum dado registrado ainda.
                          </TableCell>
                        </TableRow>
                      ) : (
                        topIps.map((row, i) => (
                          <TableRow key={row.ip}>
                            <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                            <TableCell className="font-mono text-sm">{row.ip}</TableCell>
                            <TableCell className="text-right">
                              <Badge variant={i === 0 ? "default" : "secondary"}>
                                {Number(row.total).toLocaleString("pt-BR")}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right hidden sm:table-cell text-sm text-muted-foreground">
                              {fmt(row.last_seen)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </section>

            {/* All Visits */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold">Todos os Acessos</h2>
                <span className="text-sm text-muted-foreground">
                  {totalVisits.toLocaleString("pt-BR")} registros
                </span>
              </div>
              <div className="bg-card rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>IP</TableHead>
                        <TableHead className="hidden sm:table-cell">Página</TableHead>
                        <TableHead className="text-right">Data / Hora</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allVisits.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                            Nenhum acesso registrado.
                          </TableCell>
                        </TableRow>
                      ) : (
                        allVisits.map((row) => (
                          <TableRow key={row.id}>
                            <TableCell className="font-mono text-sm">{row.ip}</TableCell>
                            <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">{row.path}</TableCell>
                            <TableCell className="text-right text-sm text-muted-foreground whitespace-nowrap">
                              {fmt(row.visited_at)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t">
                    <span className="text-sm text-muted-foreground">
                      Página {page + 1} de {totalPages}
                    </span>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      {/* Clear confirmation */}
      <AlertDialog open={isClearOpen} onOpenChange={setIsClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar todos os logs?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso removerá permanentemente todos os {totalVisits.toLocaleString("pt-BR")} registros de visita. Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleClear} disabled={isClearing} className="bg-destructive hover:bg-destructive/90">
              {isClearing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Apagar tudo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminVisitors;
