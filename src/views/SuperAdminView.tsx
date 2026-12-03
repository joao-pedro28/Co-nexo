import React, { useState, useRef } from 'react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import { useApp } from '../context/AppContext';
import { Role } from '../types';
import {
  Badge, Button, Card, CardContent, CardHeader, CardTitle, CardDescription,
  ConfirmDialog, Dialog, EmptyState, Input, Label, PageHeader, Select, StatCard
} from '../components/ui';
import { cn, formatarStatusSIG, formatarRole } from '../lib/utils';
import {
  Users, Activity, Database, RefreshCw, Download, Upload, Eye,
  UserPlus, CheckCircle2, XCircle, Search, Clock, AlertTriangle,
  Layers, ChevronRight
} from 'lucide-react';
import { toast } from 'sonner';

type EstratTipo = 'operadores' | 'empreendedores' | 'desligamentos' | 'pendencias' | 'trilha' | 'mei' | 'assiduidade' | null;

export const SuperAdminView: React.FC = () => {
  const {
    usuarios, auditoria, alunos,
    alternarStatusUsuario, adicionarUsuario, simularRole,
    removerUsuarioPreservandoDados, restaurarUsuarioRemovido,
    exportarBackupCloud, restaurarBackupCloud, resetarDadosDemo,
    activeTab, setActiveTab
  } = useApp();

  const [listRef] = useAutoAnimate<HTMLTableSectionElement>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [buscaUsuario, setBuscaUsuario] = useState('');
  const [filtroTipoUsuario, setFiltroTipoUsuario] = useState<'todos' | 'equipe' | 'mentorados'>('todos');
  const [filtroRoleAuditoria, setFiltroRoleAuditoria] = useState<string>('todos');
  const [buscaAuditoria, setBuscaAuditoria] = useState('');
  const [modalNovoUsuario, setModalNovoUsuario] = useState(false);
  const [mostrarRemovidos, setMostrarRemovidos] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [usuarioParaRemover, setUsuarioParaRemover] = useState<{ id: string; nome: string } | null>(null);

  const [novoNome, setNovoNome] = useState('');
  const [novoEmail, setNovoEmail] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [novoCargo, setNovoCargo] = useState('');
  const [novoRole, setNovoRole] = useState<Role>('max');

  const [modalEstrat, setModalEstrat] = useState<{
    aberta: boolean;
    tipo: EstratTipo;
    titulo: string;
    subtitulo: string;
  }>({ aberta: false, tipo: null, titulo: '', subtitulo: '' });
  const [buscaEstrat, setBuscaEstrat] = useState('');
  const [filtroCatEstrat, setFiltroCatEstrat] = useState<string>('todos');

  // Métricas Globais
  const operadoresAtivosList = usuarios.filter((u) => !u.removido);
  const operadoresRemovidosList = usuarios.filter((u) => u.removido);
  const totalUsuariosAtivos = operadoresAtivosList.filter((u) => u.ativo).length;
  const totalAlunosAtivos = alunos.filter(
    (a) => a.statusPrograma !== 'Desligado' && a.statusPrograma !== 'Concluído' && a.statusPrograma !== 'MEI Formalizado'
  ).length;
  const totalDesligados = alunos.filter((a) => a.statusPrograma === 'Desligado').length;
  const pendenciasSIG = alunos.filter((a) => a.statusSincronizacaoSIG !== 'sincronizado').length;

  // Classificação mutuamente exclusiva de Trilhas (sem dupla contagem)
  const getTrilhaGrupo = (a: typeof alunos[number]): 'trilha1' | 'trilha2' | null => {
    if (a.trilha === 'Trilha 1: Estruturando o Plano do Negócio') return 'trilha1';
    if (a.trilha === 'Trilha 2: Empreendendo um Pequeno Negócio') return 'trilha2';
    if (!a.trilha) {
      if (a.statusPrograma.includes('1') || a.statusPrograma.includes('2') || a.statusPrograma.includes('3')) return 'trilha1';
      if (a.statusPrograma.includes('4') || a.statusPrograma.includes('5') || a.statusPrograma.includes('6')) return 'trilha2';
    }
    return null;
  };

  const estratTrilha = {
    trilha1: alunos.filter((a) => getTrilhaGrupo(a) === 'trilha1').length,
    trilha2: alunos.filter((a) => getTrilhaGrupo(a) === 'trilha2').length,
  };

  const estratMei = {
    formalizados: alunos.filter((a) => a.statusMei === 'MEI Aberto e Ativo' || a.statusPrograma === 'MEI Formalizado').length,
    emAnalise: alunos.filter((a) => a.statusMei === 'Em Análise / Documentação').length,
    informais: alunos.filter((a) => a.statusMei === 'Informal / Sem CNPJ' || !a.statusMei).length,
  };

  const estratAssiduidade = {
    semFaltas: alunos.filter((a) => a.totalFaltas === 0 && a.statusPrograma !== 'Desligado').length,
    emRisco: alunos.filter((a) => (a.totalFaltas === 1 || a.totalReagendamentos >= 2) && a.statusPrograma !== 'Desligado').length,
    desligados: totalDesligados,
  };

  const usuariosFiltrados = operadoresAtivosList.filter((u) => {
    if (filtroTipoUsuario === 'equipe' && u.role === 'arthur') return false;
    if (filtroTipoUsuario === 'mentorados' && u.role !== 'arthur') return false;
    const q = buscaUsuario.toLowerCase();
    return (
      !q ||
      u.nome.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.cargo.toLowerCase().includes(q)
    );
  });

  const logsFiltrados = auditoria.filter((log) => {
    const matchRole =
      filtroRoleAuditoria === 'todos'
        ? true
        : filtroRoleAuditoria === 'aline'
        ? log.role === 'aline' || log.role === 'laize'
        : filtroRoleAuditoria === 'aline_only'
        ? log.role === 'aline'
        : log.role === filtroRoleAuditoria;
    if (!matchRole) return false;
    const q = buscaAuditoria.trim().toLowerCase();
    if (!q) return true;
    return (
      log.usuarioNome.toLowerCase().includes(q) ||
      log.acao.toLowerCase().includes(q) ||
      log.detalhes.toLowerCase().includes(q)
    );
  });

  const handleCriarUsuario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome.trim() || !novoEmail.trim() || !novaSenha.trim() || !novoCargo.trim() || !novoRole) {
      toast.error('Preencha todos os campos obrigatórios.');
      return;
    }

    const emailNormalizado = novoEmail.trim().toLowerCase();
    const emailDuplicado = usuarios.some((u) => u.email.trim().toLowerCase() === emailNormalizado);
    if (emailDuplicado) {
      toast.error('Já existe um operador cadastrado com este e-mail institucional.');
      return;
    }

    if (novaSenha.trim().length < 4) {
      toast.error('A senha temporária deve conter no mínimo 4 caracteres.');
      return;
    }

    adicionarUsuario({
      nome: novoNome.trim(),
      email: novoEmail.trim(),
      senha: novaSenha,
      cargo: novoCargo.trim(),
      role: novoRole,
      ativo: true,
    });

    setNovoNome('');
    setNovoEmail('');
    setNovaSenha('');
    setNovoCargo('');
    setModalNovoUsuario(false);
  };

  const handleImportarBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = restaurarBackupCloud(String(reader.result || ''));
      if (!ok) {
        toast.error('Arquivo de backup inválido. Selecione um JSON exportado pelo Co.Nexo.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const openEstrat = (tipo: EstratTipo, titulo: string, subtitulo: string) => {
    setBuscaEstrat('');
    setFiltroCatEstrat('todos');
    setModalEstrat({ aberta: true, tipo, titulo, subtitulo });
  };

  const getEstratItems = () => {
    const q = buscaEstrat.toLowerCase();
    if (modalEstrat.tipo === 'operadores') {
      return operadoresAtivosList
        .filter((u) => u.nome.toLowerCase().includes(q) || u.cargo.toLowerCase().includes(q))
        .map((u) => ({
          id: u.id,
          title: u.nome,
          subtitle: `${u.cargo} · ${u.email}`,
          status: u.ativo ? 'Ativo' : 'Inativo',
          variant: (u.ativo ? 'success' : 'danger') as 'success' | 'danger' | 'warning' | 'neutral' | 'accent',
        }));
    }

    let base =
      modalEstrat.tipo === 'desligamentos'
        ? alunos.filter((a) => a.statusPrograma === 'Desligado')
        : modalEstrat.tipo === 'pendencias'
        ? alunos.filter((a) => a.statusSincronizacaoSIG !== 'sincronizado')
        : modalEstrat.tipo === 'empreendedores'
        ? alunos.filter((a) => a.statusPrograma !== 'Desligado' && a.statusPrograma !== 'Concluído' && a.statusPrograma !== 'MEI Formalizado')
        : alunos;

    if (modalEstrat.tipo === 'trilha' && filtroCatEstrat !== 'todos') {
      base = base.filter((a) => getTrilhaGrupo(a) === filtroCatEstrat);
    } else if (modalEstrat.tipo === 'mei' && filtroCatEstrat !== 'todos') {
      if (filtroCatEstrat === 'formalizados') {
        base = base.filter((a) => a.statusMei === 'MEI Aberto e Ativo' || a.statusPrograma === 'MEI Formalizado');
      } else if (filtroCatEstrat === 'emAnalise') {
        base = base.filter((a) => a.statusMei === 'Em Análise / Documentação');
      } else if (filtroCatEstrat === 'informais') {
        base = base.filter((a) => a.statusMei === 'Informal / Sem CNPJ' || !a.statusMei);
      }
    } else if (modalEstrat.tipo === 'assiduidade' && filtroCatEstrat !== 'todos') {
      if (filtroCatEstrat === 'semFaltas') {
        base = base.filter((a) => a.totalFaltas === 0 && a.statusPrograma !== 'Desligado');
      } else if (filtroCatEstrat === 'emRisco') {
        base = base.filter((a) => (a.totalFaltas === 1 || a.totalReagendamentos >= 2) && a.statusPrograma !== 'Desligado');
      } else if (filtroCatEstrat === 'desligados') {
        base = base.filter((a) => a.statusPrograma === 'Desligado');
      }
    }

    return base
      .filter((a) => a.nome.toLowerCase().includes(q) || a.negocio.toLowerCase().includes(q))
      .map((a) => {
        if (modalEstrat.tipo === 'trilha') {
          return {
            id: a.id,
            title: a.nome,
            subtitle: `${a.negocio} · ${a.statusPrograma} · ${a.encontrosRealizados}/6 encontros`,
            status: a.trilha || 'Sem trilha',
            variant: (a.trilha ? 'accent' : 'neutral') as 'success' | 'danger' | 'warning' | 'neutral' | 'accent',
          };
        }
        if (modalEstrat.tipo === 'mei') {
          const isAtivo = a.statusMei === 'MEI Aberto e Ativo' || a.statusPrograma === 'MEI Formalizado';
          const isAnalise = a.statusMei === 'Em Análise / Documentação';
          return {
            id: a.id,
            title: a.nome,
            subtitle: `${a.negocio} · ${a.statusPrograma}`,
            status: a.statusMei || 'Informal / Sem CNPJ',
            variant: (isAtivo ? 'success' : isAnalise ? 'warning' : 'neutral') as 'success' | 'danger' | 'warning' | 'neutral' | 'accent',
          };
        }
        if (modalEstrat.tipo === 'assiduidade') {
          const isDesligado = a.statusPrograma === 'Desligado';
          const isRisco = a.totalFaltas >= 1 || a.totalReagendamentos >= 2;
          return {
            id: a.id,
            title: a.nome,
            subtitle: `${a.negocio} · ${a.statusPrograma}`,
            status: `Faltas: ${a.totalFaltas}/2 · Reag.: ${a.totalReagendamentos}/3`,
            variant: (isDesligado ? 'danger' : isRisco ? 'warning' : 'success') as 'success' | 'danger' | 'warning' | 'neutral' | 'accent',
          };
        }
        return {
          id: a.id,
          title: a.nome,
          subtitle: `${a.negocio} · ${a.trilha || 'Sem trilha'} · Faltas: ${a.totalFaltas}/2`,
          status: modalEstrat.tipo === 'pendencias' ? formatarStatusSIG(a.statusSincronizacaoSIG) : a.statusPrograma,
          variant: (a.statusPrograma === 'Desligado' ? 'danger' : a.totalFaltas > 0 ? 'warning' : 'neutral') as 'success' | 'danger' | 'warning' | 'neutral' | 'accent',
        };
      });
  };

  const tabs = [
    { id: 'operadores', label: 'Operadores & Acessos', icon: <Users className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'auditoria', label: 'Logs de Auditoria', icon: <Clock className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'simulador', label: 'Simulador de Perfis', icon: <Eye className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  ];

  const totalAlunosBase = Math.max(alunos.length, 1);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        eyebrow="Diretoria & Governança · SENAC SAJ"
        title="Painel do Administrador Supremo"
        description="Supervisão corporativa, controle de operadores, auditoria de segurança e integridade das regras do Programa Co.Nexo."
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportarBackup}
              className="hidden"
            />
            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
              Restaurar Backup
            </Button>
            <Button variant="outline" size="sm" onClick={exportarBackupCloud}>
              <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
              Exportar Backup
            </Button>
            <Button variant="danger" size="sm" onClick={() => setConfirmResetOpen(true)}>
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
              Resetar Demo
            </Button>
          </>
        }
      />

      {/* KPIs Globais */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Operadores Ativos"
          value={`${totalUsuariosAtivos}/${operadoresAtivosList.length}`}
          meta="Equipe habilitada"
          actionLabel="Detalhes"
          tone="accent"
          icon={<Users className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => openEstrat('operadores', 'Estratificação de Operadores', 'Distribuição de operadores por cargo e status de acesso.')}
        />
        <StatCard
          label="Empreendedores Ativos"
          value={totalAlunosAtivos}
          meta={`Base total: ${alunos.length}`}
          actionLabel="Detalhes"
          tone="success"
          icon={<Activity className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => openEstrat('empreendedores', 'Empreendedores Ativos', 'Lista consolidada de mentorados ativos em acompanhamento.')}
        />
        <StatCard
          label="Desligamentos"
          value={totalDesligados}
          meta="Regra 2 faltas / 3 reagend."
          actionLabel="Detalhes"
          tone={totalDesligados > 0 ? 'danger' : 'neutral'}
          icon={<AlertTriangle className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => openEstrat('desligamentos', 'Empreendedores Desligados', 'Registros encerrados por descumprimento de assiduidade.')}
        />
        <StatCard
          label="Pendências SIG"
          value={pendenciasSIG}
          meta="Sincronização acadêmica"
          actionLabel="Detalhes"
          tone={pendenciasSIG > 0 ? 'warning' : 'neutral'}
          icon={<Database className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => openEstrat('pendencias', 'Pendências de Sincronização SIG', 'Alunos com abertura, ajuste de data ou encerramento pendente no SIG.')}
        />
      </div>

      {/* Blocos de Distribuição */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card interactive onClick={() => openEstrat('trilha', 'Distribuição por Trilhas', 'Alocação dos mentorados nas trilhas do programa.')} className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-foreground-muted" strokeWidth={1.75} />
              Trilhas do Programa
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-foreground-muted" strokeWidth={1.75} />
          </div>
          <div className="space-y-2 text-xs tabular-nums">
            {[
              { label: 'Trilha 1: Estruturando o Plano do Negócio', val: estratTrilha.trilha1 },
              { label: 'Trilha 2: Empreendendo um Pequeno Negócio', val: estratTrilha.trilha2 },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between text-foreground-secondary">
                  <span className="truncate">{row.label}</span>
                  <span className="font-medium text-foreground">{row.val}</span>
                </div>
                <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
                  <div className="h-full bg-accent rounded-full" style={{ width: `${Math.min(100, (row.val / totalAlunosBase) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card interactive onClick={() => openEstrat('mei', 'Formalização MEI', 'Panorama de formalização dos empreendedores.')} className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-foreground">Formalização MEI</span>
            <ChevronRight className="w-3.5 h-3.5 text-foreground-muted" strokeWidth={1.75} />
          </div>
          <div className="space-y-2 text-xs tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-foreground-secondary">MEI Ativo</span>
              <Badge variant="success">{estratMei.formalizados}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-foreground-secondary">Em Análise</span>
              <Badge variant="warning">{estratMei.emAnalise}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-foreground-secondary">Informal / Sem CNPJ</span>
              <Badge variant="neutral">{estratMei.informais}</Badge>
            </div>
          </div>
        </Card>

        <Card interactive onClick={() => openEstrat('assiduidade', 'Assiduidade Global', 'Indicadores de risco preventivo e desligamento.')} className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-foreground">Assiduidade Global</span>
            <ChevronRight className="w-3.5 h-3.5 text-foreground-muted" strokeWidth={1.75} />
          </div>
          <div className="space-y-2 text-xs tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-foreground-secondary">Regular (0 faltas)</span>
              <Badge variant="success">{estratAssiduidade.semFaltas}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-foreground-secondary">Em Risco Preventivo</span>
              <Badge variant="warning">{estratAssiduidade.emRisco}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-foreground-secondary">Desligados</span>
              <Badge variant="danger">{estratAssiduidade.desligados}</Badge>
            </div>
          </div>
        </Card>
      </div>

      {/* Abas visíveis apenas no mobile (no desktop a Sidebar já exibe a navegação sem redundância) */}
      <div className="md:hidden border-b border-border-subtle flex items-center gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                'px-3.5 py-2.5 text-xs font-medium flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap cursor-pointer',
                active
                  ? 'border-accent text-foreground'
                  : 'border-transparent text-foreground-secondary hover:text-foreground'
              )}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ABA 1: OPERADORES */}
      {activeTab === 'operadores' && (
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none" strokeWidth={1.75} />
                <Input
                  type="text"
                  placeholder="Buscar por nome, cargo ou e-mail..."
                  value={buscaUsuario}
                  onChange={(e) => setBuscaUsuario(e.target.value)}
                  className="pl-8 h-8"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {([
                  { id: 'todos', label: `Todos (${operadoresAtivosList.length})` },
                  { id: 'equipe', label: `Equipe SENAC (${operadoresAtivosList.filter((u) => u.role !== 'arthur').length})` },
                  { id: 'mentorados', label: `Mentorados (${operadoresAtivosList.filter((u) => u.role === 'arthur').length})` },
                ] as const).map((f) => (
                  <Button
                    key={f.id}
                    variant={filtroTipoUsuario === f.id ? 'primary' : 'outline'}
                    size="xs"
                    onClick={() => setFiltroTipoUsuario(f.id)}
                  >
                    {f.label}
                  </Button>
                ))}
              </div>
            </div>
            <Button variant="primary" size="sm" onClick={() => setModalNovoUsuario(true)} className="shrink-0">
              <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
              Adicionar Operador
            </Button>
          </CardHeader>

          <CardContent className="p-0">
            {usuariosFiltrados.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="Nenhum operador encontrado"
                  description="Ajuste os termos de busca ou adicione um novo operador à equipe."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-subtle/60 text-foreground-muted font-medium border-b border-border-subtle">
                    <tr>
                      <th className="py-2.5 px-4">Operador</th>
                      <th className="py-2.5 px-4">Cargo</th>
                      <th className="py-2.5 px-4">Perfil</th>
                      <th className="py-2.5 px-4">Último Acesso</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody ref={listRef} className="divide-y divide-border-subtle">
                    {usuariosFiltrados.map((u) => (
                      <tr key={u.id} className="hover:bg-subtle/40 transition-colors">
                        <td className="py-3 px-4 max-w-[220px]">
                          <div className="font-medium text-foreground truncate">{u.nome}</div>
                          <div className="text-[11px] text-foreground-muted truncate">{u.email}</div>
                        </td>
                        <td className="py-3 px-4 text-foreground-secondary max-w-[180px] truncate">{u.cargo}</td>
                        <td className="py-3 px-4">
                          <Badge variant={u.role === 'superadmin' || u.role === 'regis' ? 'accent' : 'neutral'}>
                            {formatarRole(u.role)}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-foreground-muted text-[11px] tabular-nums whitespace-nowrap">
                          {u.ultimoAcesso || 'Nunca'}
                        </td>
                        <td className="py-3 px-4">
                          {u.ativo ? (
                            <Badge variant="success" dot>Ativo</Badge>
                          ) : (
                            <Badge variant="danger" dot>Inativo</Badge>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {u.role !== 'superadmin' && (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => alternarStatusUsuario(u.id)}
                              >
                                {u.ativo ? 'Desativar' : 'Ativar'}
                              </Button>
                              <Button
                                variant="danger"
                                size="xs"
                                onClick={() => setUsuarioParaRemover({ id: u.id, nome: u.nome })}
                              >
                                Remover
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {operadoresRemovidosList.length > 0 && (
              <div className="p-4 border-t border-border-subtle bg-subtle/20">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-medium text-foreground truncate">
                      Operadores Removidos ({operadoresRemovidosList.length})
                    </span>
                    <Badge variant="neutral">Histórico preservado</Badge>
                  </div>
                  <Button variant="ghost" size="xs" onClick={() => setMostrarRemovidos(!mostrarRemovidos)}>
                    {mostrarRemovidos ? 'Ocultar' : 'Exibir Lista'}
                  </Button>
                </div>

                {mostrarRemovidos && (
                  <div className="mt-3 rounded-card border border-border-subtle overflow-hidden bg-surface">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-subtle/60 text-foreground-muted border-b border-border-subtle">
                        <tr>
                          <th className="py-2 px-3">Operador</th>
                          <th className="py-2 px-3">Cargo</th>
                          <th className="py-2 px-3">Remoção</th>
                          <th className="py-2 px-3 text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {operadoresRemovidosList.map((rem) => (
                          <tr key={rem.id}>
                            <td className="py-2 px-3">
                              <div className="font-medium line-through text-foreground-muted">{rem.nome}</div>
                              <div className="text-[11px] text-foreground-muted">{rem.email}</div>
                            </td>
                            <td className="py-2 px-3 text-foreground-secondary">{rem.cargo}</td>
                            <td className="py-2 px-3 text-foreground-muted font-mono text-[11px] tabular-nums">
                              {rem.dataRemocao || 'Preservado'}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <Button variant="outline" size="xs" onClick={() => restaurarUsuarioRemovido(rem.id)}>
                                Restaurar
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ABA 2: AUDITORIA */}
      {activeTab === 'auditoria' && (
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center gap-3">
            <div>
              <CardTitle>Logs de Auditoria &amp; Conformidade ({logsFiltrados.length})</CardTitle>
              <CardDescription>
                Registro de eventos operacionais, cancelamentos, faltas e alterações de agenda.
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none" strokeWidth={1.75} />
                <Input
                  value={buscaAuditoria}
                  onChange={(e) => setBuscaAuditoria(e.target.value)}
                  placeholder="Buscar ação, usuário ou detalhe..."
                  className="pl-8 h-8"
                />
              </div>
              <div className="w-full sm:w-52">
                <Select value={filtroRoleAuditoria} onChange={(e) => setFiltroRoleAuditoria(e.target.value)} className="h-8">
                  <option value="todos">Todos os Papéis</option>
                  <option value="superadmin">Super Admin</option>
                  <option value="regis">Régis (Gestão)</option>
                  <option value="max">Max (Recepção)</option>
                  <option value="aline">Consultoria (Aline &amp; Laize)</option>
                  <option value="aline_only">Aline (Consultoria Tarde)</option>
                  <option value="laize">Laize (Consultoria Noite)</option>
                  <option value="arthur">Mentorado</option>
                </Select>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {logsFiltrados.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="Nenhum registro de auditoria"
                  description="Não existem eventos registrados para o papel selecionado."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-subtle/60 text-foreground-muted font-medium border-b border-border-subtle">
                    <tr>
                      <th className="py-2.5 px-4">Data / Hora</th>
                      <th className="py-2.5 px-4">Usuário</th>
                      <th className="py-2.5 px-4">Perfil</th>
                      <th className="py-2.5 px-4">Ação</th>
                      <th className="py-2.5 px-4">Detalhes</th>
                      <th className="py-2.5 px-4 text-right">Origem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {logsFiltrados.map((log) => (
                      <tr key={log.id} className="hover:bg-subtle/40 transition-colors">
                        <td className="py-2.5 px-4 whitespace-nowrap text-foreground-muted font-mono text-[11px] tabular-nums">
                          {log.dataHora}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-foreground whitespace-nowrap">
                          {log.usuarioNome}
                        </td>
                        <td className="py-2.5 px-4">
                          <Badge variant="neutral">{formatarRole(log.role)}</Badge>
                        </td>
                        <td className="py-2.5 px-4 font-medium text-accent-soft-text whitespace-nowrap">
                          {log.acao}
                        </td>
                        <td className="py-2.5 px-4 text-foreground-secondary max-w-md">
                          {log.detalhes}
                        </td>
                        <td className="py-2.5 px-4 text-right text-foreground-muted font-mono text-[11px] whitespace-nowrap">
                          {log.ip || 'Local'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ABA 3: SIMULADOR DE PERFIS */}
      {activeTab === 'simulador' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Simulador de Perfis Operacionais</CardTitle>
              <CardDescription>
                Alterne para a visão de qualquer papel do sistema para auditoria funcional. Para retornar ao Super Admin após simular, clique em Sair no canto superior direito.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                {
                  role: 'regis' as Role,
                  tag: 'Gestão',
                  name: 'Régis Santos',
                  desc: 'Metas trimestrais, abertura de calendário, bloqueios de agenda e fila anti-limbo.',
                },
                {
                  role: 'max' as Role,
                  tag: 'Recepção',
                  name: 'Max Silva',
                  desc: 'Grade de atendimentos, bloco de 6 sessões, lista de passivos e controle SIG.',
                },
                {
                  role: 'aline' as Role,
                  tag: 'Consultoria Tarde',
                  name: 'Aline Silva',
                  desc: 'Prontuário único, upload de PDF do diagnóstico, assiduidade e métricas E6 (Manhã/Tarde).',
                },
                {
                  role: 'laize' as Role,
                  tag: 'Consultoria Noite',
                  name: 'Laize Oliveira',
                  desc: 'Atendimentos noturnos (18h–22h), modelo de negócios, validação, vendas e prontuário.',
                },
                {
                  role: 'arthur' as Role,
                  tag: 'Mentorado',
                  name: 'Arthur Santana',
                  desc: 'Portal do empreendedor, agenda, tarefas do diário, simuladores e dúvidas.',
                },
              ].map((item) => (
                <div
                  key={item.role}
                  className="p-4 rounded-card border border-border-subtle bg-subtle/30 flex flex-col justify-between gap-4"
                >
                  <div>
                    <Badge variant="accent">{item.tag}</Badge>
                    <h4 className="text-sm font-semibold text-foreground mt-2.5">{item.name}</h4>
                    <p className="text-xs text-foreground-secondary mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                  <Button variant="primary" size="sm" className="w-full" onClick={() => simularRole(item.role)}>
                    Simular Visão
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* MODAL NOVO OPERADOR */}
      <Dialog
        open={modalNovoUsuario}
        onOpenChange={setModalNovoUsuario}
        title="Novo Operador do Sistema"
        description="Cadastre credenciais de acesso para um membro da equipe SENAC SAJ."
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalNovoUsuario(false)}>
              Cancelar
            </Button>
            <Button variant="primary" size="sm" type="submit" form="form-novo-operador">
              Salvar Operador
            </Button>
          </>
        }
      >
        <form id="form-novo-operador" onSubmit={handleCriarUsuario} className="space-y-3.5">
          <div>
            <Label htmlFor="op-nome">Nome completo</Label>
            <Input id="op-nome" value={novoNome} onChange={(e) => setNovoNome(e.target.value)} placeholder="Ex.: Carla Mendes" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="op-email">E-mail institucional</Label>
              <Input id="op-email" type="email" value={novoEmail} onChange={(e) => setNovoEmail(e.target.value)} placeholder="carla@conexo.senac.br" required />
            </div>
            <div>
              <Label htmlFor="op-senha">Senha temporária</Label>
              <Input id="op-senha" type="password" minLength={4} value={novaSenha} onChange={(e) => setNovaSenha(e.target.value)} placeholder="Mínimo 4 caracteres" required />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="op-cargo">Cargo / Função</Label>
              <Input id="op-cargo" value={novoCargo} onChange={(e) => setNovoCargo(e.target.value)} placeholder="Ex.: Consultora de Negócios" required />
            </div>
            <div>
              <Label htmlFor="op-role">Perfil de Acesso</Label>
              <Select id="op-role" value={novoRole || 'max'} onChange={(e) => setNovoRole(e.target.value as Role)}>
                <option value="regis">Gestão (Admin)</option>
                <option value="max">Recepção / Operação</option>
                <option value="aline">Consultoria Tarde (Aline)</option>
                <option value="laize">Consultoria Noite (Laize)</option>
                <option value="arthur">Mentorado (Aluno)</option>
              </Select>
            </div>
          </div>
        </form>
      </Dialog>

      {/* MODAL ESTRATIFICAÇÃO */}
      <Dialog
        open={modalEstrat.aberta}
        onOpenChange={(open) => setModalEstrat((prev) => ({ ...prev, aberta: open }))}
        title={modalEstrat.titulo}
        description={modalEstrat.subtitulo}
        maxWidth="xl"
        footer={
          <Button variant="outline" size="sm" onClick={() => setModalEstrat((prev) => ({ ...prev, aberta: false }))}>
            Fechar
          </Button>
        }
      >
        <div className="space-y-3">
          {(modalEstrat.tipo === 'trilha' || modalEstrat.tipo === 'mei' || modalEstrat.tipo === 'assiduidade') && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(modalEstrat.tipo === 'trilha'
                ? [
                    { id: 'todos', label: 'Todas' },
                    { id: 'trilha1', label: `Trilha 1: Plano do Negócio (${estratTrilha.trilha1})` },
                    { id: 'trilha2', label: `Trilha 2: Pequeno Negócio (${estratTrilha.trilha2})` },
                  ]
                : modalEstrat.tipo === 'mei'
                ? [
                    { id: 'todos', label: 'Todos' },
                    { id: 'formalizados', label: `Formalizados (${estratMei.formalizados})` },
                    { id: 'emAnalise', label: `Em Análise (${estratMei.emAnalise})` },
                    { id: 'informais', label: `Informais (${estratMei.informais})` },
                  ]
                : [
                    { id: 'todos', label: 'Todos' },
                    { id: 'semFaltas', label: `Regulares (${estratAssiduidade.semFaltas})` },
                    { id: 'emRisco', label: `Em Risco (${estratAssiduidade.emRisco})` },
                    { id: 'desligados', label: `Desligados (${estratAssiduidade.desligados})` },
                  ]
              ).map((opt) => (
                <Button
                  key={opt.id}
                  type="button"
                  size="xs"
                  variant={filtroCatEstrat === opt.id ? 'primary' : 'outline'}
                  onClick={() => setFiltroCatEstrat(opt.id)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" strokeWidth={1.75} />
            <Input
              value={buscaEstrat}
              onChange={(e) => setBuscaEstrat(e.target.value)}
              placeholder="Filtrar registros..."
              className="pl-8 h-8"
            />
          </div>

          <div className="divide-y divide-border-subtle border border-border-subtle rounded-card overflow-hidden">
            {getEstratItems().length === 0 ? (
              <div className="p-6 text-center text-xs text-foreground-muted">
                Nenhum registro encontrado para este filtro.
              </div>
            ) : (
              getEstratItems().map((item) => (
                <div key={item.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-surface hover:bg-subtle/40">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-foreground truncate">{item.title}</div>
                    <div className="text-[11px] text-foreground-muted truncate">{item.subtitle}</div>
                  </div>
                  <Badge variant={item.variant}>{item.status}</Badge>
                </div>
              ))
            )}
          </div>
        </div>
      </Dialog>

      {/* CONFIRMAÇÕES VIA RADIX */}
      <ConfirmDialog
        open={!!usuarioParaRemover}
        onOpenChange={(open) => !open && setUsuarioParaRemover(null)}
        title="Remover operador da equipe ativa"
        description={`Deseja remover ${usuarioParaRemover?.nome}? Todos os atendimentos, relatórios e prontuários históricos associados serão preservados.`}
        confirmLabel="Remover Operador"
        onConfirm={() => {
          if (usuarioParaRemover) removerUsuarioPreservandoDados(usuarioParaRemover.id);
        }}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Resetar base de demonstração"
        description="Esta ação restaurará todos os dados iniciais de demonstração e limpará alterações salvas localmente."
        confirmLabel="Resetar Dados"
        onConfirm={resetarDadosDemo}
      />
    </div>
  );
};
