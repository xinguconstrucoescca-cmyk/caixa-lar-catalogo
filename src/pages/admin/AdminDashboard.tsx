import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Home,
  Plus,
  Settings,
  LogOut,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { properties as initialProperties, Property, simulationConfig } from "@/data/properties";
import { useToast } from "@/hooks/use-toast";

const AdminDashboard = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [propertyList, setPropertyList] = useState<Property[]>(initialProperties);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const isAuthenticated = localStorage.getItem("admin_authenticated");
    if (!isAuthenticated) {
      navigate("/admin/login");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("admin_authenticated");
    toast({
      title: "Logout realizado",
      description: "Você saiu do painel administrativo.",
    });
    navigate("/admin/login");
  };

  const filteredProperties = propertyList.filter(
    (p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleStatus = (id: string) => {
    setPropertyList((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, status: p.status === "active" ? "inactive" : "active" }
          : p
      )
    );
    toast({
      title: "Status atualizado",
      description: "O status do imóvel foi alterado com sucesso.",
    });
  };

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
              <Button
                variant="ghost"
                size="sm"
                className="text-primary-foreground hover:bg-primary-foreground/10"
                onClick={handleLogout}
              >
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
            <button className="px-4 py-3 text-sm font-medium border-b-2 border-primary text-primary">
              Imóveis
            </button>
            <Link
              to="/admin/settings"
              className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent"
            >
              Configurações
            </Link>
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="container mx-auto px-4 py-6">
        {/* Actions Bar */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por título ou localização..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Novo Imóvel
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold text-foreground">{propertyList.length}</p>
            <p className="text-sm text-muted-foreground">Total de Imóveis</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold text-foreground">
              {propertyList.filter((p) => p.status === "active").length}
            </p>
            <p className="text-sm text-muted-foreground">Ativos</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-2xl font-bold text-foreground">
              {propertyList.filter((p) => p.status === "inactive").length}
            </p>
            <p className="text-sm text-muted-foreground">Inativos</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-sm">
            <p className="text-sm font-medium text-foreground truncate">
              {simulationConfig.defaultLabel}
            </p>
            <p className="text-sm text-muted-foreground">Botão Simulação</p>
          </div>
        </div>

        {/* Properties Table */}
        <div className="bg-card rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">Imagem</TableHead>
                  <TableHead>Título</TableHead>
                  <TableHead className="hidden md:table-cell">Localização</TableHead>
                  <TableHead className="hidden sm:table-cell">Quartos</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProperties.map((property) => (
                  <TableRow key={property.id}>
                    <TableCell>
                      <img
                        src={property.mainImage}
                        alt={property.title}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                    </TableCell>
                    <TableCell className="font-medium">{property.title}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">
                      {property.location}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{property.bedrooms}</TableCell>
                    <TableCell>
                      <Badge
                        variant={property.status === "active" ? "default" : "secondary"}
                        className={property.status === "active" ? "bg-green-500" : ""}
                      >
                        {property.status === "active" ? "Ativo" : "Inativo"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleStatus(property.id)}
                          title={property.status === "active" ? "Desativar" : "Ativar"}
                        >
                          {property.status === "active" ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </Button>
                        <Button variant="ghost" size="icon" title="Editar">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredProperties.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Nenhum imóvel encontrado.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
