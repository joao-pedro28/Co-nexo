import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CoNexoLogo } from './CoNexoLogo';
import { Tooltip } from './ui';
import { cn } from '../lib/utils';
import {
  Calendar, MessageSquare, Users, BookOpen,
  HelpCircle, FileText, FileCheck,
  MessageCircle, BarChart3, TrendingUp, Clock,
  LogOut, Sun, Moon, Pin, PinOff, Shield, Eye,
  AlertCircle, DollarSign, X, PieChart
} from 'lucide-react';

interface TabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export const Sidebar: React.FC = () => {
  const {
    role, logout,
    activeTab, setActiveTab,
    theme, toggleTheme,
    isMobileMenuOpen, setIsMobileMenuOpen
  } = useApp();

  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const isExpanded = isPinned || isHovered || isMobileMenuOpen;

  const profileNames: Record<string, string> = {
    superadmin: 'Super Admin',
    regis: 'Gestão',
    max: 'Recepção',
    aline: 'Aline Silva',
    laize: 'Laize Oliveira',
    arthur: 'Mentorado'
  };

  const currentProfileName = role ? profileNames[role] || '' : '';

  const roleTabs: Record<string, TabItem[]> = {
    superadmin: [
      { id: 'operadores', label: 'Gestão de Usuários', icon: <Users className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'auditoria', label: 'Logs de Auditoria', icon: <Clock className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'simulador', label: 'Simulador de Perfis', icon: <Eye className="w-4 h-4" strokeWidth={1.75} /> },
    ],
    regis: [
      { id: 'kpis', label: 'Dashboard Executivo', icon: <BarChart3 className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'metricas_bi', label: 'Métricas (BI)', icon: <PieChart className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'funil', label: 'Funil do Programa', icon: <TrendingUp className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'calendario_abertura', label: 'Abertura & Bloqueios', icon: <Calendar className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'anti_limbo', label: 'Fila Anti-Limbo (30/60d)', icon: <Clock className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'usuarios', label: 'Usuários & Acessos', icon: <Users className="w-4 h-4" strokeWidth={1.75} /> },
    ],
    max: [
      { id: 'agenda', label: 'Grade de Atendimentos', icon: <Calendar className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'passivos', label: 'Lista de Passivos (>15d)', icon: <AlertCircle className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'lembretes', label: 'Lembretes WhatsApp', icon: <MessageSquare className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'alunos', label: 'Alunos & Cadastros', icon: <Users className="w-4 h-4" strokeWidth={1.75} /> },
    ],
    aline: [
      { id: 'prontuario', label: 'Prontuário & Diagnóstico', icon: <BookOpen className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'triagem', label: 'Entrevista de Triagem', icon: <FileText className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'grade', label: 'Minha Grade', icon: <Calendar className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'duvidas', label: 'Dúvidas dos Alunos', icon: <HelpCircle className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'materiais', label: 'Materiais de Apoio', icon: <FileCheck className="w-4 h-4" strokeWidth={1.75} /> },
    ],
    laize: [
      { id: 'prontuario', label: 'Prontuário & Diagnóstico', icon: <BookOpen className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'triagem', label: 'Entrevista de Triagem', icon: <FileText className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'grade', label: 'Minha Grade', icon: <Calendar className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'duvidas', label: 'Dúvidas dos Alunos', icon: <HelpCircle className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'materiais', label: 'Materiais de Apoio', icon: <FileCheck className="w-4 h-4" strokeWidth={1.75} /> },
    ],
    arthur: [
      { id: 'proximo', label: 'Agendamento', icon: <Calendar className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'diario', label: 'Minhas Tarefas & PDF', icon: <FileCheck className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'ferramentas', label: 'Ferramentas Práticas', icon: <DollarSign className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'duvidas', label: 'Dúvidas', icon: <MessageCircle className="w-4 h-4" strokeWidth={1.75} /> },
      { id: 'materiais', label: 'Materiais', icon: <BookOpen className="w-4 h-4" strokeWidth={1.75} /> },
    ],
  };

  const currentTabs = role ? roleTabs[role] || [] : [];

  return (
    <>
      {isMobileMenuOpen && (
        <div
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={cn(
          'fixed top-0 left-0 z-50 h-screen flex flex-col justify-between',
          'bg-surface border-r border-border-subtle text-foreground',
          'transition-[width,transform] duration-200 ease-out',
          isExpanded ? 'w-60' : 'w-16',
          isMobileMenuOpen
            ? 'translate-x-0 w-64 max-w-[82vw]'
            : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Topo: Marca e Perfil */}
        <div className="h-14 px-3 border-b border-border-subtle flex items-center justify-between gap-2 shrink-0">
          <div className={cn('flex items-center min-w-0', !isExpanded && 'w-full justify-center')}>
            {isExpanded ? (
              <CoNexoLogo size="sm" />
            ) : (
              <span className="font-extrabold text-lg font-brand tracking-tight text-brand-lime select-none">
                co.
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(false)}
            className="md:hidden p-1.5 rounded-control text-foreground-muted hover:text-foreground hover:bg-subtle cursor-pointer"
            aria-label="Fechar menu"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Badge de perfil ativo */}
        <div className={cn('px-3 pt-3 pb-1', !isExpanded && 'flex justify-center')}>
          {isExpanded ? (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-control bg-subtle border border-border-subtle">
              {role === 'superadmin' && (
                <Shield className="w-3.5 h-3.5 text-accent-soft-text shrink-0" strokeWidth={1.75} />
              )}
              <span className="text-[11px] font-medium text-foreground-secondary truncate">
                {currentProfileName}
              </span>
            </div>
          ) : (
            <Tooltip content={`Perfil: ${currentProfileName}`}>
              <div className="w-9 h-7 rounded-control bg-subtle border border-border-subtle flex items-center justify-center text-[10px] font-semibold text-foreground-secondary uppercase">
                {role === 'superadmin' ? 'ADM' : currentProfileName.slice(0, 3)}
              </div>
            </Tooltip>
          )}
        </div>

        {/* Navegação */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1" aria-label="Navegação principal">
          {currentTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <Tooltip key={tab.id} content={tab.label} disabled={isExpanded}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center gap-2.5 h-9 px-2.5 rounded-control text-xs font-medium transition-colors duration-150 cursor-pointer',
                    isActive
                      ? 'bg-accent text-accent-foreground'
                      : 'text-foreground-secondary hover:text-foreground hover:bg-subtle',
                    !isExpanded && 'justify-center px-0'
                  )}
                >
                  <span className="shrink-0">{tab.icon}</span>
                  {isExpanded && <span className="truncate">{tab.label}</span>}
                </button>
              </Tooltip>
            );
          })}
        </nav>

        {/* Rodapé da Sidebar */}
        <div className="p-2.5 border-t border-border-subtle space-y-1 shrink-0">
          <Tooltip content={theme === 'dark' ? 'Tema Claro' : 'Tema Escuro'} disabled={isExpanded}>
            <button
              type="button"
              onClick={toggleTheme}
              className={cn(
                'w-full flex items-center gap-2.5 h-8 px-2.5 rounded-control text-xs font-medium text-foreground-secondary hover:text-foreground hover:bg-subtle transition-colors cursor-pointer',
                !isExpanded && 'justify-center px-0'
              )}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              ) : (
                <Moon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              )}
              {isExpanded && <span className="truncate">{theme === 'dark' ? 'Tema Claro' : 'Tema Escuro'}</span>}
            </button>
          </Tooltip>

          <Tooltip content="Sair / Trocar Perfil" disabled={isExpanded}>
            <button
              type="button"
              onClick={() => {
                logout();
                setIsMobileMenuOpen(false);
              }}
              className={cn(
                'w-full flex items-center gap-2.5 h-8 px-2.5 rounded-control text-xs font-medium text-foreground-secondary hover:text-danger-text hover:bg-danger-bg transition-colors cursor-pointer',
                !isExpanded && 'justify-center px-0'
              )}
            >
              <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              {isExpanded && <span className="truncate">Sair da Conta</span>}
            </button>
          </Tooltip>

          <button
            type="button"
            onClick={() => setIsPinned(!isPinned)}
            title={isPinned ? 'Desafixar menu' : 'Fixar menu aberto'}
            className={cn(
              'hidden md:flex w-full items-center gap-2 h-7 px-2.5 rounded-control text-[11px] font-medium text-foreground-muted hover:text-foreground hover:bg-subtle transition-colors cursor-pointer',
              !isExpanded ? 'justify-center px-0' : 'justify-between'
            )}
          >
            {isExpanded && <span className="truncate">{isPinned ? 'Menu fixado' : 'Auto-retração'}</span>}
            {isPinned ? (
              <Pin className="w-3.5 h-3.5 text-accent-soft-text shrink-0" strokeWidth={1.75} />
            ) : (
              <PinOff className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </aside>
    </>
  );
};
