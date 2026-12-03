import React from 'react';
import { useApp } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { Toast } from './components/Toast';
import { Badge, Button, ErrorBoundary, TooltipProvider } from './components/ui';
import { LoginView } from './views/LoginView';
import { SuperAdminView } from './views/SuperAdminView';
import { MaxView } from './views/MaxView';
import { AlineView } from './views/AlineView';
import { ArthurView } from './views/ArthurView';
import { RegisView } from './views/RegisView';
import { Menu, Sun, Moon, LogOut } from 'lucide-react';

export const App: React.FC = () => {
  const {
    role, currentUser, logout,
    theme, toggleTheme,
    toggleMobileMenu
  } = useApp();

  if (!role) {
    return (
      <TooltipProvider>
        <ErrorBoundary>
          <LoginView />
          <Toast />
        </ErrorBoundary>
      </TooltipProvider>
    );
  }

  const profileLabels: Record<string, string> = {
    superadmin: 'Super Admin',
    regis: 'Régis · Gestão',
    max: 'Max · Recepção',
    aline: 'Aline Silva',
    laize: 'Laize Oliveira',
    arthur: 'Arthur Santana',
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-canvas text-foreground flex">
        <Sidebar />

        <div className="md:pl-16 flex flex-col min-h-screen w-full min-w-0">
          {/* Topbar discreta estilo Linear/Vercel */}
          <header className="sticky top-0 z-30 h-14 bg-surface/90 backdrop-blur-sm border-b border-border-subtle px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Button
                variant="outline"
                size="icon"
                onClick={toggleMobileMenu}
                className="md:hidden shrink-0"
                aria-label="Abrir menu lateral"
              >
                <Menu className="w-4 h-4" strokeWidth={1.75} />
              </Button>

              <div className="flex items-center gap-2 min-w-0">
                <span className="font-extrabold text-sm font-brand tracking-tight shrink-0">
                  <span className="text-brand-lime">co.</span>
                  <span className="text-brand-navy">nexo</span>
                </span>
                <span className="text-border-strong hidden sm:inline">/</span>
                <span className="text-xs font-medium text-foreground-secondary hidden sm:inline truncate">
                  SENAC SAJ
                </span>
                <span className="text-xs text-foreground-muted hidden lg:inline truncate">
                  — Gestão Integrada de Mentorias
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Badge variant={role === 'superadmin' || role === 'regis' ? 'accent' : 'neutral'}>
                {role === 'arthur' && currentUser?.nome ? currentUser.nome : (profileLabels[role] || role)}
              </Badge>

              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Mudar para Tema Claro' : 'Mudar para Tema Escuro'}
                aria-label="Alternar tema"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" strokeWidth={1.75} />
                ) : (
                  <Moon className="w-4 h-4" strokeWidth={1.75} />
                )}
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={logout}
                title="Sair / Trocar Perfil"
                aria-label="Sair"
                className="hover:text-danger-text hover:bg-danger-bg"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.75} />
              </Button>
            </div>
          </header>

          {/* Área principal */}
          <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto min-w-0">
            <ErrorBoundary>
              {role === 'superadmin' && <SuperAdminView />}
              {role === 'regis' && <RegisView />}
              {role === 'max' && <MaxView />}
              {(role === 'aline' || role === 'laize') && <AlineView />}
              {role === 'arthur' && <ArthurView />}
            </ErrorBoundary>
          </main>

          <Toast />

          {/* Rodapé minimalista */}
          <footer className="border-t border-border-subtle py-3.5 px-4 sm:px-6 text-xs text-foreground-muted">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-center sm:text-left">
              <div className="flex items-center gap-2">
                <span className="font-extrabold font-brand text-brand-navy">
                  <span className="text-brand-lime">co.</span>nexo
                </span>
                <span>·</span>
                <span className="text-foreground-secondary">SENAC Bahia · Santo Antônio de Jesus (SAJ)</span>
              </div>
              <span className="text-[11px]">
                Sistema de Governança Acadêmica e Mentorias de Negócios
              </span>
            </div>
          </footer>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default App;
