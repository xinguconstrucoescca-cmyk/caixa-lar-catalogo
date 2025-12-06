import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Home, LogOut, Eye, Save, User, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

const AdminProfile = () => {
  const [name, setName] = useState("Administrador");
  const [email, setEmail] = useState("admin@exemplo.com");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const isAuthenticated = localStorage.getItem("admin_authenticated");
    if (!isAuthenticated) {
      navigate("/admin/login");
    }

    // Load saved profile data
    const savedName = localStorage.getItem("admin_name");
    const savedEmail = localStorage.getItem("admin_email");
    if (savedName) setName(savedName);
    if (savedEmail) setEmail(savedEmail);
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("admin_authenticated");
    toast({
      title: "Logout realizado",
      description: "Você saiu do painel administrativo.",
    });
    navigate("/admin/login");
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);

    setTimeout(() => {
      localStorage.setItem("admin_name", name);
      localStorage.setItem("admin_email", email);
      toast({
        title: "Perfil atualizado",
        description: "Suas informações foram salvas com sucesso.",
      });
      setIsSavingProfile(false);
    }, 500);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword) {
      toast({
        title: "Erro",
        description: "Digite a senha atual.",
        variant: "destructive",
      });
      return;
    }

    if (currentPassword !== "admin123") {
      toast({
        title: "Erro",
        description: "Senha atual incorreta.",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Erro",
        description: "A nova senha deve ter pelo menos 6 caracteres.",
        variant: "destructive",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: "Erro",
        description: "As senhas não coincidem.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingPassword(true);

    setTimeout(() => {
      // In a real app, this would update the password in the backend
      toast({
        title: "Senha alterada",
        description: "Sua senha foi atualizada com sucesso.",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setIsSavingPassword(false);
    }, 500);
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
            <Link
              to="/admin"
              className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent"
            >
              Imóveis
            </Link>
            <Link
              to="/admin/settings"
              className="px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground border-b-2 border-transparent"
            >
              Configurações
            </Link>
            <button className="px-4 py-3 text-sm font-medium border-b-2 border-primary text-primary">
              Minha Conta
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="max-w-2xl space-y-6">
          <h1 className="text-2xl font-bold">Minha Conta</h1>

          {/* Profile Info */}
          <div className="bg-card rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <User className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold">Informações do Perfil</h2>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                />
              </div>

              <Button type="submit" disabled={isSavingProfile}>
                <Save className="w-4 h-4 mr-2" />
                {isSavingProfile ? "Salvando..." : "Salvar Perfil"}
              </Button>
            </form>
          </div>

          {/* Change Password */}
          <div className="bg-card rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <Lock className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold">Alterar Senha</h2>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">Senha Atual</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Digite a senha atual"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="newPassword">Nova Senha</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a nova senha"
                />
              </div>

              <Button type="submit" disabled={isSavingPassword}>
                <Lock className="w-4 h-4 mr-2" />
                {isSavingPassword ? "Alterando..." : "Alterar Senha"}
              </Button>
            </form>
          </div>

          {/* Demo Info */}
          <div className="bg-muted rounded-xl p-6">
            <h3 className="font-medium mb-2">Modo Demonstração</h3>
            <p className="text-sm text-muted-foreground">
              Este é um ambiente de demonstração. A senha atual é <code className="bg-background px-1 rounded">admin123</code>. 
              Em produção, conecte a autenticação a um backend seguro.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminProfile;
