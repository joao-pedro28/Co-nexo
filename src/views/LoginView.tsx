import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Role } from '../types';
import { CoNexoLogo } from '../components/CoNexoLogo';
import { Button, Card, Input, Label, Badge } from '../components/ui';
import {
  Lock, Mail, Eye, EyeOff, ArrowRight,
  UserCheck, Briefcase, GraduationCap, BarChart3, Shield, AlertCircle, Sun, Moon
} from 'lucide-react';

interface DemoAccount {
  role: Role;
  name: string;
  subtitle: string;
  email: string;
  senha: string;
  badge: string;
  icon: React.ReactNode;
}

export const LoginView: React.FC = () => {
  const { login, theme, toggleTheme } = useApp();

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrar, setLembrar] = useState(true);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!email.trim() || !senha.trim()) {
      setErro('Informe seu e-mail institucional e senha para continuar.');
      return;
    }

    const res = login(email, senha, lembrar);
    if (!res.success) {
      setErro(res.message || 'Credenciais inválidas.');
    }
  };

  const handleDemoAccess = (account: DemoAccount) => {
    setEmail(account.email);
    setSenha(account.senha);
    setErro(null);
    const res = login(account.email, account.senha, true);
    if (!res.success) {
      setErro(res.message || 'Não foi possível acessar esta conta de demonstração.');
    }
  };

  const demoAccounts: DemoAccount[] = [
    {
      role: 'superadmin',
      name: 'Diretoria · Super Admin',
      subtitle: 'Controle total, operadores e auditoria',
      email: 'admin@conexo.senac.br',
      senha: 'admin',
      badge: 'Admin',
      icon: <Shield className="w-4 h-4" strokeWidth={1.75} />,
    },
    {
      role: 'regis',
      name: 'Régis Santos',
      subtitle: 'KPIs, metas e bloqueios de agenda',
      email: 'regis@conexo.senac.br',
      senha: 'regis',
      badge: 'Gestão',
      icon: <BarChart3 className="w-4 h-4" strokeWidth={1.75} />,
    },
    {
      role: 'max',
      name: 'Max · Recepção',
      subtitle: 'Grade, passivos, WhatsApp e SIG',
      email: 'max@conexo.senac.br',
      senha: 'max',
      badge: 'Operação',
      icon: <UserCheck className="w-4 h-4" strokeWidth={1.75} />,
    },
    {
      role: 'aline',
      name: 'Aline Silva',
      subtitle: 'Tarde · Prontuário e diagnósticos',
      email: 'aline@conexo.senac.br',
      senha: 'aline',
      badge: 'Mentora',
      icon: <Briefcase className="w-4 h-4" strokeWidth={1.75} />,
    },
    {
      role: 'laize',
      name: 'Laize Oliveira',
      subtitle: 'Noite · Negócios e vendas',
      email: 'laize@conexo.senac.br',
      senha: 'laize',
      badge: 'Mentora',
      icon: <Briefcase className="w-4 h-4" strokeWidth={1.75} />,
    },
    {
      role: 'arthur',
      name: 'Arthur Santana',
      subtitle: 'Agenda, tarefas, MEI e materiais',
      email: 'arthur@marmitaria.com',
      senha: 'arthur',
      badge: 'Aluno',
      icon: <GraduationCap className="w-4 h-4" strokeWidth={1.75} />,
    },
  ];

  return (
    <div className="min-h-screen bg-canvas text-foreground flex flex-col justify-between px-4 py-6 sm:py-8">
      {/* Barra superior discreta */}
      <header className="w-full max-w-4xl mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-semibold tracking-wider text-foreground-muted uppercase truncate">
            SENAC Bahia · Santo Antônio de Jesus (SAJ)
          </span>
        </div>

        <Button variant="outline" size="xs" onClick={toggleTheme}>
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Claro</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Escuro</span>
            </>
          )}
        </Button>
      </header>

      {/* Área central em 2 colunas no desktop, empilhada no mobile */}
      <main className="w-full max-w-4xl mx-auto my-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Card de Login */}
        <Card className="lg:col-span-6 p-6 sm:p-7">
          <div className="mb-6">
            <CoNexoLogo size="lg" withTagline />
            <h1 className="text-lg font-semibold text-foreground mt-5">
              Acesse o Portal Co.Nexo
            </h1>
            <p className="text-xs text-foreground-secondary mt-1">
              Gestão integrada de mentorias, prontuários e governança acadêmica.
            </p>
          </div>

          {erro && (
            <div className="mb-4 p-3 rounded-control bg-danger-bg border border-danger-border flex items-start gap-2 text-xs text-danger-text">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>{erro}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="login-email">E-mail institucional</Label>
              <div className="relative">
                <Mail className="w-4 h-4 text-foreground-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="exemplo@conexo.senac.br"
                  className="pl-9"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="login-password">Senha de acesso</Label>
              <div className="relative">
                <Lock className="w-4 h-4 text-foreground-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
                <Input
                  id="login-password"
                  type={mostrarSenha ? 'text' : 'password'}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Digite sua senha"
                  className="pl-9 pr-9"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-foreground-muted hover:text-foreground cursor-pointer"
                >
                  {mostrarSenha ? (
                    <EyeOff className="w-4 h-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer text-foreground-secondary">
                <input
                  type="checkbox"
                  checked={lembrar}
                  onChange={(e) => setLembrar(e.target.checked)}
                  className="rounded border-border-strong accent-accent"
                />
                <span>Manter conectado</span>
              </label>
              <span className="text-foreground-muted">Suporte via Coordenação SAJ</span>
            </div>

            <Button type="submit" variant="primary" size="md" className="w-full mt-2">
              <span>Entrar no Sistema</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Button>
          </form>
        </Card>

        {/* Painel de Acesso Rápido (Demo) */}
        <Card className="lg:col-span-6 p-6 sm:p-7">
          <div className="pb-4 border-b border-border-subtle">
            <h2 className="text-sm font-semibold text-foreground">
              Acesso Rápido de Demonstração
            </h2>
            <p className="text-xs text-foreground-secondary mt-0.5">
              Selecione um perfil operacional para explorar o sistema com um clique.
            </p>
          </div>

          <div className="mt-4 divide-y divide-border-subtle border border-border-subtle rounded-card overflow-hidden bg-surface">
            {demoAccounts.map((acc) => (
              <button
                key={acc.role}
                type="button"
                onClick={() => handleDemoAccess(acc)}
                className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-subtle transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-control bg-subtle border border-border-subtle flex items-center justify-center text-foreground-secondary group-hover:text-accent-soft-text group-hover:border-accent-soft-border transition-colors shrink-0">
                    {acc.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-foreground truncate">
                      {acc.name}
                    </div>
                    <div className="text-[11px] text-foreground-muted truncate">
                      {acc.subtitle}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={acc.role === 'superadmin' || acc.role === 'regis' ? 'accent' : 'neutral'}>
                    {acc.badge}
                  </Badge>
                  <ArrowRight className="w-3.5 h-3.5 text-foreground-muted group-hover:text-foreground group-hover:translate-x-0.5 transition-all" strokeWidth={1.75} />
                </div>
              </button>
            ))}
          </div>
        </Card>
      </main>

      {/* Rodapé */}
      <footer className="w-full max-w-4xl mx-auto text-center text-[11px] text-foreground-muted">
        Co.Nexo · Programa Oficial de Empreendedorismo SENAC Bahia · Unidade SAJ
      </footer>
    </div>
  );
};
