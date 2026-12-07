import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { StatusMEI, Role } from '../types';
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  ConfirmDialog, Dialog, EmptyState, Input, Label, PageHeader, Select, StatCard
} from '../components/ui';
import { cn, formatarTipoBloqueio, formatarDataBR } from '../lib/utils';
import {
  BarChart3, Clock, TrendingUp, FileSpreadsheet,
  CheckCircle2, Target, Calendar,
  Activity, Building2, Lock, Unlock, Plus, Trash2, Printer,
  Search, MessageSquare, Check, ChevronRight, Users, UserPlus, PieChart
} from 'lucide-react';
import { RegisMetricasBI } from '../components/RegisMetricasBI';
import { toast } from 'sonner';

type EstratTipo = 'assiduidade' | 'conversao_mei' | 'horas' | 'retencao' | 'trilhas' | 'acompanhamento' | null;

interface FollowUpState {
  d30?: boolean;
  d60?: boolean;
}

export const RegisView: React.FC = () => {
  const {
    alunos, agendamentos, diarios, consultores, activeTab, setActiveTab,
    atualizarStatusMei, bloqueios, adicionarBloqueioAgenda, removerBloqueioAgenda,
    getAlunosPassivos, gradeAbertaAte, setGradeAbertaAte,
    dispararMensagemWhatsApp, adicionarLogAuditoria,
    usuarios, adicionarUsuario, alternarStatusUsuario
  } = useApp();

  const [filtroFunil, setFiltroFunil] = useState<string>('todos');
  const [buscaFunil, setBuscaFunil] = useState<string>('');
  const [showModalImpressaoABNT, setShowModalImpressaoABNT] = useState(false);
  const [enviandoFollowUpId, setEnviandoFollowUpId] = useState<string | null>(null);
  const [bloqueioParaRemover, setBloqueioParaRemover] = useState<{ id: string; motivo: string } | null>(null);

  // Gestão e criação de usuários pelo Régis
  const [modalNovoUsuario, setModalNovoUsuario] = useState(false);
  const [buscaUsuario, setBuscaUsuario] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novoEmail, setNovoEmail] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [novoCargo, setNovoCargo] = useState('');
  const [novoRole, setNovoRole] = useState<Role>('max');

  const usuariosVisiveis = useMemo(
    () =>
      usuarios
        .filter((u) => !u.removido)
        .filter((u) => {
          const q = buscaUsuario.trim().toLowerCase();
          if (!q) return true;
          return (
            u.nome.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.cargo.toLowerCase().includes(q)
          );
        }),
    [usuarios, buscaUsuario]
  );

  const handleCriarUsuario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome.trim() || !novoEmail.trim() || !novaSenha.trim() || !novoCargo.trim() || !novoRole) {
      toast.error('Preencha todos os campos obrigatórios.');
      return;
    }

    const emailNormalizado = novoEmail.trim().toLowerCase();
    const emailDuplicado = usuarios.some((u) => u.email.trim().toLowerCase() === emailNormalizado);
    if (emailDuplicado) {
      toast.error('Já existe um usuário cadastrado com este e-mail.');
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
    setNovoRole('max');
    setModalNovoUsuario(false);
  };

  const [followUpsRegistrados, setFollowUpsRegistrados] = useState<Record<string, FollowUpState>>(() => {
    try {
      const saved = localStorage.getItem('conex_hub_followups_registrados');
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      const normalized: Record<string, FollowUpState> = {};
      Object.entries(parsed).forEach(([k, v]) => {
        if (typeof v === 'boolean') {
          normalized[k] = { d30: v };
        } else if (v && typeof v === 'object') {
          normalized[k] = v as FollowUpState;
        }
      });
      return normalized;
    } catch {
      return {};
    }
  });

  const [modalEstrat, setModalEstrat] = useState<{
    aberta: boolean;
    tipo: EstratTipo;
    titulo: string;
    subtitulo: string;
  }>({ aberta: false, tipo: null, titulo: '', subtitulo: '' });
  const [buscaEstrat, setBuscaEstrat] = useState('');

  // Estados de Bloqueio de Agenda
  const [modalNovoBloqueio, setModalNovoBloqueio] = useState(false);
  const [bloqConsultorId, setBloqConsultorId] = useState<string>('todos');
  const [bloqTipo, setBloqTipo] = useState<'ferias' | 'licenca' | 'feriado' | 'recesso' | 'manutencao'>('ferias');
  const [bloqMotivo, setBloqMotivo] = useState('');
  const [bloqDataInicio, setBloqDataInicio] = useState(() => new Date().toISOString().split('T')[0]);
  const [bloqDataFim, setBloqDataFim] = useState(() => new Date().toISOString().split('T')[0]);

  // Cálculos Estratégicos
  const totalAlunos = alunos.length;
  const totalMeisAbertos = alunos.filter((a) => a.statusMei === 'MEI Aberto e Ativo' || a.statusPrograma === 'MEI Formalizado').length;
  const totalMeisEmProcesso = alunos.filter((a) => a.statusMei === 'Em Análise / Documentação').length;
  const totalInformais = alunos.filter((a) => a.statusMei === 'Informal / Sem CNPJ').length;
  const totalDesistenciasMei = alunos.filter((a) => a.statusMei === 'Desistência / Sem Interesse').length;
  const taxaConversaoMei = totalAlunos > 0 ? ((totalMeisAbertos / totalAlunos) * 100).toFixed(1) : '0.0';

  const agendamentosRealizados = agendamentos.filter((a) => a.status === 'realizado');
  const totalHorasExecutadas = agendamentosRealizados.reduce(
    (acc, curr) => acc + (curr.tipo === 'triagem' ? 1 : curr.tipo === 'diagnostico_1h' ? 1 : 2),
    0
  );
  const mediaHorasPorAluno = totalAlunos > 0 ? (totalHorasExecutadas / totalAlunos).toFixed(1) : '0.0';

  const totalFaltasGerais = agendamentos.filter(
    (a) => a.status === 'falta_injustificada' || a.status === 'cancelado_menos_24h'
  ).length;
  const totalSessoesFinalizadas = agendamentosRealizados.length + totalFaltasGerais;
  const taxaNoShow = totalSessoesFinalizadas > 0
    ? ((totalFaltasGerais / totalSessoesFinalizadas) * 100).toFixed(1)
    : '0.0';
  const taxaAssiduidadeDisplay = totalSessoesFinalizadas > 0
    ? `${(100 - Number(taxaNoShow)).toFixed(1)}%`
    : '—';

  const alunosDesligados = alunos.filter((a) => a.statusPrograma === 'Desligado');
  const totalDesligados = alunosDesligados.length;
  const totalAlunosAtivos = totalAlunos - totalDesligados;
  const taxaRetencao = totalAlunos > 0 ? ((totalAlunosAtivos / totalAlunos) * 100).toFixed(1) : '100.0';

  const alunosPassivos = getAlunosPassivos();
  const alunosRiscoPreventivo = alunos.filter(
    (a) => (a.totalFaltas === 1 || a.totalReagendamentos === 2) && a.statusPrograma !== 'Desligado'
  );
  const filaAntiLimbo = alunos.filter((a) => a.statusPrograma === 'Concluído' || a.statusPrograma === 'MEI Formalizado' || a.dataFollowUp30d);

  const isSegundoTrimestreAberto =
    gradeAbertaAte.toLowerCase().includes('abril') || gradeAbertaAte.includes('2º Trimestre');

  const bloqueiosOrdenados = useMemo(
    () => [...bloqueios].sort((a, b) => a.dataInicio.localeCompare(b.dataInicio)),
    [bloqueios]
  );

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

  const getHorasExecutadasAluno = (alunoId: string): number =>
    agendamentos
      .filter((ag) => ag.alunoId === alunoId && ag.status === 'realizado')
      .reduce((acc, curr) => acc + (curr.tipo === 'triagem' || curr.tipo === 'diagnostico_1h' ? 1 : 2), 0);

  const getAssiduidadeAluno = (alunoId: string, totalFaltasAluno: number): { taxa: number; realizadas: number; faltas: number } => {
    const realizadas = agendamentos.filter((ag) => ag.alunoId === alunoId && ag.status === 'realizado').length;
    const faltasAg = agendamentos.filter(
      (ag) => ag.alunoId === alunoId && (ag.status === 'falta_injustificada' || ag.status === 'cancelado_menos_24h')
    ).length;
    const faltas = Math.max(faltasAg, totalFaltasAluno);
    const total = realizadas + faltas;
    const taxa = total > 0 ? Math.round((realizadas / total) * 100) : 100;
    return { taxa, realizadas, faltas };
  };

  const persistirFollowUp = (aluno: typeof alunos[number], etapa: 'd30' | 'd60', silencioso = false) => {
    setFollowUpsRegistrados((prev) => {
      const atual = prev[aluno.id] || {};
      const next = {
        ...prev,
        [aluno.id]: { ...atual, [etapa]: !atual[etapa] }
      };
      try {
        localStorage.setItem('conex_hub_followups_registrados', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    const labelEtapa = etapa === 'd30' ? '30 dias' : '60 dias';
    adicionarLogAuditoria('Follow-up Anti-Limbo Registrado', `Contato pós-trilha (${labelEtapa}) atualizado para ${aluno.nome}`);
    if (!silencioso) {
      toast.success(`Follow-up de ${labelEtapa} atualizado para ${aluno.nome}.`);
    }
  };

  const handleWhatsAppFollowUp = async (aluno: typeof alunos[number]) => {
    setEnviandoFollowUpId(aluno.id);
    const atual = followUpsRegistrados[aluno.id] || {};
    const etapaAlvo: 'd30' | 'd60' = atual.d30 ? 'd60' : 'd30';
    const texto = `Olá, ${aluno.nome}! Aqui é da Coordenação do Co.Nexo SENAC SAJ. Estamos fazendo o acompanhamento pós-trilha (${etapaAlvo === 'd30' ? '30' : '60'} dias) do seu negócio (${aluno.negocio}). Como estão as vendas e a formalização MEI?`;
    const res = await dispararMensagemWhatsApp({ alunoId: aluno.id, texto, tipo: 'lembrete' });
    setEnviandoFollowUpId(null);
    if (res.success && !atual[etapaAlvo]) {
      persistirFollowUp(aluno, etapaAlvo, true);
    }
  };

  const contagemFunil = {
    inscritos: alunos.filter((a) => a.statusPrograma === 'Inscrito' || a.statusPrograma.includes('Agendada')).length,
    emTrilha: alunos.filter((a) => a.statusPrograma.startsWith('Em Trilha')).length,
    concluidos: alunos.filter((a) => a.statusPrograma === 'Concluído').length,
    meiAberto: totalMeisAbertos,
    desligados: totalDesligados,
  };

  const handleCriarBloqueio = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bloqMotivo.trim() || !bloqDataInicio || !bloqDataFim) {
      toast.error('Preencha motivo e período do bloqueio.');
      return;
    }

    if (bloqDataFim < bloqDataInicio) {
      toast.error('Período inválido: a data final não pode ser anterior à data inicial.');
      return;
    }

    adicionarBloqueioAgenda({
      consultorId: bloqConsultorId,
      dataInicio: bloqDataInicio,
      dataFim: bloqDataFim,
      motivo: bloqMotivo.trim(),
      tipo: bloqTipo,
    });

    setBloqMotivo('');
    setModalNovoBloqueio(false);
  };

  const handleAbrirProximoPeriodo = () => {
    if (isSegundoTrimestreAberto) return;
    setGradeAbertaAte('30 de Abril de 2027 (2º Trimestre)');
    adicionarLogAuditoria('Janela de Grade Expandida', 'Grade de agendamento liberada até 30 de Abril de 2027 (2º Trimestre)');
    toast.success('Grade de agendamento expandida até 30 de Abril de 2027 para Recepção, Consultoras e Mentorados.');
  };

  const exportarRelatorioCsv = () => {
    let csv = 'ID,Nome,WhatsApp,Negocio,Ramo,Turma_SIG,Status_SIG,Status_Programa,Status_MEI,Encontros,Faltas,Reagendamentos,Cadastro\n';
    alunos.forEach((a) => {
      csv += `${a.id},"${a.nome}","${a.whatsapp}","${a.negocio}","${a.ramo}","${a.codigoTurmaSIG || ''}","${a.statusSincronizacaoSIG || ''}","${a.statusPrograma}","${a.statusMei}",${a.encontrosRealizados},${a.totalFaltas},${a.totalReagendamentos},${a.dataCadastro}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio_gestao_conexo_saj_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    adicionarLogAuditoria('Relatório CSV Exportado', `Exportação CSV da carteira (${alunos.length} empreendedores)`);
    toast.success('Relatório CSV exportado com sucesso.');
  };

  const openEstrat = (tipo: EstratTipo, titulo: string, subtitulo: string) => {
    setBuscaEstrat('');
    setModalEstrat({ aberta: true, tipo, titulo, subtitulo });
  };

  const alunosFiltradosFunil = alunos.filter((a) => {
    const q = buscaFunil.toLowerCase();
    const matchBusca = !q || a.nome.toLowerCase().includes(q) || a.negocio.toLowerCase().includes(q);
    if (!matchBusca) return false;
    if (filtroFunil === 'todos') return true;
    if (filtroFunil === 'inscritos') return a.statusPrograma === 'Inscrito' || a.statusPrograma.includes('Agendada');
    if (filtroFunil === 'emTrilha') return a.statusPrograma.startsWith('Em Trilha');
    if (filtroFunil === 'concluidos') return a.statusPrograma === 'Concluído';
    if (filtroFunil === 'mei') return a.statusMei === 'MEI Aberto e Ativo' || a.statusPrograma === 'MEI Formalizado';
    if (filtroFunil === 'desligados') return a.statusPrograma === 'Desligado';
    return true;
  });

  const alunosEstrat = alunos.filter((a) => {
    const q = buscaEstrat.toLowerCase();
    const matchBusca = !q || a.nome.toLowerCase().includes(q) || a.negocio.toLowerCase().includes(q);
    if (!matchBusca) return false;
    if (modalEstrat.tipo === 'conversao_mei') return a.statusMei === 'MEI Aberto e Ativo' || a.statusMei === 'Em Análise / Documentação';
    if (modalEstrat.tipo === 'retencao') return a.statusPrograma === 'Desligado' || a.totalFaltas >= 1 || a.totalReagendamentos >= 2;
    if (modalEstrat.tipo === 'horas') return getHorasExecutadasAluno(a.id) > 0;
    if (modalEstrat.tipo === 'assiduidade') {
      const info = getAssiduidadeAluno(a.id, a.totalFaltas);
      return info.realizadas > 0 || info.faltas > 0;
    }
    return true;
  });

  const tabs = [
    { id: 'kpis', label: 'Dashboard Executivo', icon: <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'metricas_bi', label: 'Métricas (BI)', icon: <PieChart className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'funil', label: 'Funil do Programa', icon: <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'calendario_abertura', label: 'Abertura & Bloqueios', icon: <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'anti_limbo', label: 'Fila Anti-Limbo (30/60d)', icon: <Clock className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'usuarios', label: 'Usuários & Acessos', icon: <Users className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  ];

  const totalBase = Math.max(totalAlunos, 1);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        eyebrow="Administrador de Gestão · Régis Santos · SENAC SAJ"
        title="Painel Executivo & Governança da Grade"
        description="Metas do programa, abertura de períodos, bloqueios de agenda das consultoras e monitoramento anti-limbo."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalNovoUsuario(true)}>
              <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
              Novo Usuário
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowModalImpressaoABNT(true)}>
              <Printer className="w-3.5 h-3.5" strokeWidth={1.75} />
              Imprimir A4 (ABNT)
            </Button>
            <Button variant="primary" size="sm" onClick={exportarRelatorioCsv}>
              <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={1.75} />
              Exportar CSV
            </Button>
          </>
        }
      />

      {/* KPIs Executivos */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Taxa de Assiduidade"
          value={taxaAssiduidadeDisplay}
          meta={
            totalSessoesFinalizadas > 0
              ? `Meta: 85% · No-show: ${taxaNoShow}%`
              : '0 sessões finalizadas · Meta: 85%'
          }
          actionLabel="Estratificar"
          tone={totalSessoesFinalizadas > 0 ? 'success' : 'neutral'}
          icon={<CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => openEstrat('assiduidade', 'Estratificação de Assiduidade', `Presença geral: ${taxaAssiduidadeDisplay} (${totalSessoesFinalizadas} sessões finalizadas).`)}
        />
        <StatCard
          label="Conversão MEI"
          value={`${taxaConversaoMei}%`}
          meta={`${totalMeisAbertos} ativos · ${totalMeisEmProcesso} em análise`}
          actionLabel="Estratificar"
          tone="accent"
          icon={<Building2 className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => openEstrat('conversao_mei', 'Estratificação de Formalização MEI', 'Empreendedores formalizados e em processo de documentação.')}
        />
        <StatCard
          label="Horas Executadas"
          value={`${totalHorasExecutadas}h`}
          meta={`Média de ${mediaHorasPorAluno}h por aluno`}
          actionLabel="Estratificar"
          tone="neutral"
          icon={<Activity className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => openEstrat('horas', 'Horas de Mentoria Executadas', `${agendamentosRealizados.length} sessões concluídas na unidade SAJ.`)}
        />
        <StatCard
          label="Taxa de Retenção"
          value={`${taxaRetencao}%`}
          meta={`${totalDesligados} desligado(s) · ${alunosRiscoPreventivo.length} em risco`}
          actionLabel="Estratificar"
          tone={totalDesligados > 0 ? 'warning' : 'success'}
          icon={<Target className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => openEstrat('retencao', 'Retenção e Risco Preventivo', 'Acompanhamento de alunos em risco de desligamento por faltas ou reagendamentos.')}
        />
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

      {/* ABA 1: DASHBOARD EXECUTIVO */}
      {activeTab === 'kpis' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-7">
            <CardHeader>
              <div>
                <CardTitle>Distribuição por Trilhas &amp; Formalização</CardTitle>
                <CardDescription>Visão consolidada da evolução dos empreendedores ativos.</CardDescription>
              </div>
              <Badge variant="neutral" className="tabular-nums">{totalAlunos} alunos</Badge>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-3 text-xs tabular-nums">
                {[
                  { label: 'Trilha 1: Estruturando o Plano do Negócio', count: estratTrilha.trilha1 },
                  { label: 'Trilha 2: Empreendendo um Pequeno Negócio', count: estratTrilha.trilha2 },
                ].map((tr) => {
                  const pct = Math.round((tr.count / totalBase) * 100);
                  return (
                    <div key={tr.label} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground">{tr.label}</span>
                        <span className="text-foreground-secondary">
                          {tr.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-subtle overflow-hidden">
                        <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={cn('pt-4 border-t border-border-subtle grid gap-3 tabular-nums', totalDesistenciasMei > 0 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3')}>
                <div className="p-3 rounded-control bg-subtle/50 border border-border-subtle">
                  <div className="text-[11px] text-foreground-muted">MEI Ativo</div>
                  <div className="text-lg font-semibold text-foreground mt-0.5">{totalMeisAbertos}</div>
                </div>
                <div className="p-3 rounded-control bg-subtle/50 border border-border-subtle">
                  <div className="text-[11px] text-foreground-muted">Em Análise</div>
                  <div className="text-lg font-semibold text-foreground mt-0.5">{totalMeisEmProcesso}</div>
                </div>
                <div className="p-3 rounded-control bg-subtle/50 border border-border-subtle">
                  <div className="text-[11px] text-foreground-muted">Informais</div>
                  <div className="text-lg font-semibold text-foreground mt-0.5">{totalInformais}</div>
                </div>
                {totalDesistenciasMei > 0 && (
                  <div className="p-3 rounded-control bg-subtle/50 border border-border-subtle">
                    <div className="text-[11px] text-foreground-muted">Desistência</div>
                    <div className="text-lg font-semibold text-foreground mt-0.5">{totalDesistenciasMei}</div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <div>
                <CardTitle>Alertas Preventivos de Governança</CardTitle>
                <CardDescription>Clique em qualquer indicador para inspecionar ou agir.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <button
                type="button"
                onClick={() => openEstrat('retencao', 'Retenção e Risco Preventivo', 'Empreendedores próximos ou no limite de desligamento.')}
                className="w-full text-left p-3 rounded-control border border-warning-border bg-warning-bg/60 hover:bg-warning-bg flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-warning-text">Risco Preventivo (1 falta / 2 reagend.)</div>
                  <div className="text-[11px] text-foreground-secondary">Empreendedores próximos do limite de desligamento.</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge variant="warning" className="tabular-nums">{alunosRiscoPreventivo.length}</Badge>
                  <ChevronRight className="w-3.5 h-3.5 text-warning-text" strokeWidth={1.75} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('funil')}
                className="w-full text-left p-3 rounded-control border border-border-subtle bg-subtle/40 hover:bg-subtle flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">Alunos Passivos (&gt;15 dias)</div>
                  <div className="text-[11px] text-foreground-secondary">Sem agendamento futuro registrado na grade.</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge variant="neutral" className="tabular-nums">{alunosPassivos.length}</Badge>
                  <ChevronRight className="w-3.5 h-3.5 text-foreground-muted" strokeWidth={1.75} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('anti_limbo')}
                className="w-full text-left p-3 rounded-control border border-border-subtle bg-subtle/40 hover:bg-subtle flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">Fila Anti-Limbo (30/60d)</div>
                  <div className="text-[11px] text-foreground-secondary">Concluintes em monitoramento pós-trilha · {diarios.length} diários.</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge variant="accent" className="tabular-nums">{filaAntiLimbo.length}</Badge>
                  <ChevronRight className="w-3.5 h-3.5 text-foreground-muted" strokeWidth={1.75} />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('calendario_abertura')}
                className="w-full text-left p-3 rounded-control border border-border-subtle bg-subtle/40 hover:bg-subtle flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">Bloqueios de Agenda Ativos</div>
                  <div className="text-[11px] text-foreground-secondary">Férias, recessos e feriados da unidade.</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge variant="neutral" className="tabular-nums">{bloqueios.length}</Badge>
                  <ChevronRight className="w-3.5 h-3.5 text-foreground-muted" strokeWidth={1.75} />
                </div>
              </button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 2: FUNIL DO PROGRAMA */}
      {activeTab === 'funil' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 tabular-nums">
            {[
              { id: 'inscritos', label: 'Inscritos / Triagem', value: contagemFunil.inscritos },
              { id: 'emTrilha', label: 'Em Trilha (E1–E6)', value: contagemFunil.emTrilha },
              { id: 'concluidos', label: 'Concluídos', value: contagemFunil.concluidos },
              { id: 'mei', label: 'MEI Formalizado', value: contagemFunil.meiAberto },
              { id: 'desligados', label: 'Desligados', value: contagemFunil.desligados },
            ].map((stage) => {
              const active = filtroFunil === stage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setFiltroFunil(active ? 'todos' : stage.id)}
                  className={cn(
                    'p-3.5 rounded-card border text-left transition-colors cursor-pointer',
                    active
                      ? 'border-accent bg-accent-soft/60'
                      : 'border-border-subtle bg-surface hover:border-border-strong'
                  )}
                >
                  <div className="text-[11px] text-foreground-muted truncate">{stage.label}</div>
                  <div className="text-xl font-semibold text-foreground mt-1">{stage.value}</div>
                </button>
              );
            })}
          </div>

          <Card>
            <CardHeader className="flex-col sm:flex-row sm:items-center">
              <div>
                <CardTitle>Carteira de Empreendedores no Funil ({alunosFiltradosFunil.length})</CardTitle>
                <CardDescription>Atualize o status de formalização MEI diretamente na linha do empreendedor.</CardDescription>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none" strokeWidth={1.75} />
                  <Input
                    value={buscaFunil}
                    onChange={(e) => setBuscaFunil(e.target.value)}
                    placeholder="Buscar empreendedor ou negócio..."
                    className="pl-8 h-8"
                  />
                </div>
                {(filtroFunil !== 'todos' || buscaFunil) && (
                  <Button variant="ghost" size="xs" onClick={() => { setFiltroFunil('todos'); setBuscaFunil(''); }}>
                    Limpar
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {alunosFiltradosFunil.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="Nenhum empreendedor nesta etapa" description="Ajuste a busca ou selecione outro estágio do funil." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-subtle/60 text-foreground-muted border-b border-border-subtle">
                      <tr>
                        <th className="py-2.5 px-4">Empreendedor</th>
                        <th className="py-2.5 px-4">Trilha</th>
                        <th className="py-2.5 px-4">Status Programa</th>
                        <th className="py-2.5 px-4">Encontros</th>
                        <th className="py-2.5 px-4">Faltas</th>
                        <th className="py-2.5 px-4">Status MEI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle tabular-nums">
                      {alunosFiltradosFunil.map((a) => (
                        <tr key={a.id} className="hover:bg-subtle/40">
                          <td className="py-3 px-4 max-w-[220px]">
                            <div className="font-medium text-foreground truncate">{a.nome}</div>
                            <div className="text-[11px] text-foreground-muted truncate">{a.negocio}</div>
                          </td>
                          <td className="py-3 px-4 text-foreground-secondary whitespace-nowrap">
                            {a.trilha || 'A definir'}
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={a.statusPrograma === 'Desligado' ? 'danger' : a.statusPrograma === 'Concluído' || a.statusPrograma === 'MEI Formalizado' ? 'success' : 'neutral'}>
                              {a.statusPrograma}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 font-medium text-foreground">{a.encontrosRealizados}/6</td>
                          <td className="py-3 px-4">
                            <Badge variant={a.totalFaltas >= 2 ? 'danger' : a.totalFaltas === 1 ? 'warning' : 'neutral'}>
                              {a.totalFaltas}/2
                            </Badge>
                          </td>
                          <td className="py-3 px-4 min-w-[200px]">
                            <Select
                              value={a.statusMei}
                              onChange={(e) => atualizarStatusMei(a.id, e.target.value as StatusMEI)}
                              className="h-8 text-xs"
                            >
                              <option value="Informal / Sem CNPJ">Informal / Sem CNPJ</option>
                              <option value="Em Análise / Documentação">Em Análise / Documentação</option>
                              <option value="MEI Aberto e Ativo">MEI Aberto e Ativo</option>
                              <option value="Desistência / Sem Interesse">Desistência / Sem Interesse</option>
                            </Select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 3: ABERTURA & BLOQUEIOS */}
      {activeTab === 'calendario_abertura' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-5 h-fit">
            <CardHeader>
              <div>
                <CardTitle>Janela de Abertura Trimestral</CardTitle>
                <CardDescription>Controle o limite de datas liberadas para novos agendamentos.</CardDescription>
              </div>
              <Unlock className="w-4 h-4 text-success-dot" strokeWidth={1.75} />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3.5 rounded-card bg-subtle/50 border border-border-subtle">
                <div className="text-[11px] text-foreground-muted">Grade aberta atualmente até</div>
                <div className="text-sm font-semibold text-foreground mt-1">{gradeAbertaAte}</div>
              </div>
              <p className="text-xs text-foreground-secondary leading-relaxed">
                Ao liberar o próximo trimestre, a Recepção (Max), as Consultoras e o Portal do Mentorado passam a visualizar e alocar sessões na nova janela.
              </p>
              <Button
                variant={isSegundoTrimestreAberto ? 'outline' : 'primary'}
                size="sm"
                className="w-full"
                disabled={isSegundoTrimestreAberto}
                onClick={handleAbrirProximoPeriodo}
              >
                {isSegundoTrimestreAberto ? (
                  <>
                    <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                    2º Trimestre Já Liberado
                  </>
                ) : (
                  'Liberar Próximo Trimestre'
                )}
              </Button>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <div>
                <CardTitle>Bloqueios de Agenda &amp; Recessos ({bloqueiosOrdenados.length})</CardTitle>
                <CardDescription>Ordenados por data inicial. Impede agendamentos em datas indisponíveis.</CardDescription>
              </div>
              <Button variant="primary" size="sm" onClick={() => setModalNovoBloqueio(true)}>
                <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                Novo Bloqueio
              </Button>
            </CardHeader>
            <CardContent>
              {bloqueiosOrdenados.length === 0 ? (
                <EmptyState
                  icon={<Lock className="w-5 h-5" strokeWidth={1.75} />}
                  title="Nenhum bloqueio cadastrado"
                  description="Todas as datas da janela atual estão liberadas para agendamento."
                />
              ) : (
                <div className="divide-y divide-border-subtle border border-border-subtle rounded-card overflow-hidden">
                  {bloqueiosOrdenados.map((b) => {
                    const cons = consultores.find((c) => c.id === b.consultorId);
                    return (
                      <div key={b.id} className="p-3.5 flex items-center justify-between gap-3 bg-surface hover:bg-subtle/40">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="warning">{formatarTipoBloqueio(b.tipo)}</Badge>
                            <span className="text-xs font-semibold text-foreground truncate">{b.motivo}</span>
                          </div>
                          <div className="text-[11px] text-foreground-muted mt-1 tabular-nums">
                            {formatarDataBR(b.dataInicio)} até {formatarDataBR(b.dataFim)} ·{' '}
                            {b.consultorId === 'todos' || !b.consultorId ? 'Unidade Geral (SAJ)' : cons?.nome || b.consultorId}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setBloqueioParaRemover({ id: b.id, motivo: b.motivo })}
                          title="Remover bloqueio"
                          aria-label={`Remover bloqueio ${b.motivo}`}
                          className="hover:text-danger-text hover:bg-danger-bg shrink-0"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 4: FILA ANTI-LIMBO */}
      {activeTab === 'anti_limbo' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Fila Anti-Limbo — Follow-up 30 e 60 dias</CardTitle>
              <CardDescription>
                Empreendedores que concluíram o ciclo de 6 encontros e aguardam monitoramento pós-trilha.
              </CardDescription>
            </div>
            <Badge variant="accent" className="tabular-nums">{filaAntiLimbo.length} concluintes</Badge>
          </CardHeader>
          <CardContent className="p-0">
            {filaAntiLimbo.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="Fila anti-limbo vazia"
                  description="Assim que um empreendedor concluir o 6º encontro, ele aparecerá aqui para acompanhamento de 30 e 60 dias."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-subtle/60 text-foreground-muted border-b border-border-subtle">
                    <tr>
                      <th className="py-2.5 px-4">Empreendedor</th>
                      <th className="py-2.5 px-4">Conclusão</th>
                      <th className="py-2.5 px-4">Follow-up 30d</th>
                      <th className="py-2.5 px-4">Follow-up 60d</th>
                      <th className="py-2.5 px-4">Status MEI</th>
                      <th className="py-2.5 px-4 text-right">Ações Pós-Trilha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle tabular-nums">
                    {filaAntiLimbo.map((a) => {
                      const st = followUpsRegistrados[a.id] || {};
                      return (
                        <tr key={a.id} className="hover:bg-subtle/40">
                          <td className="py-3 px-4">
                            <div className="font-medium text-foreground">{a.nome}</div>
                            <div className="text-[11px] text-foreground-muted">{a.negocio}</div>
                          </td>
                          <td className="py-3 px-4 font-mono text-foreground-secondary whitespace-nowrap">{formatarDataBR(a.dataConclusao)}</td>
                          <td className="py-3 px-4 font-mono text-foreground-secondary whitespace-nowrap">{formatarDataBR(a.dataFollowUp30d)}</td>
                          <td className="py-3 px-4 font-mono text-foreground-secondary whitespace-nowrap">{formatarDataBR(a.dataFollowUp60d)}</td>
                          <td className="py-3 px-4">
                            <Badge variant={a.statusMei === 'MEI Aberto e Ativo' ? 'success' : 'neutral'}>{a.statusMei}</Badge>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                variant="outline"
                                size="xs"
                                loading={enviandoFollowUpId === a.id}
                                disabled={enviandoFollowUpId !== null && enviandoFollowUpId !== a.id}
                                onClick={() => handleWhatsAppFollowUp(a)}
                              >
                                <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
                                WhatsApp
                              </Button>
                              <Button
                                variant={st.d30 ? 'secondary' : 'outline'}
                                size="xs"
                                onClick={() => persistirFollowUp(a, 'd30')}
                                title="Marcar/desmarcar acompanhamento de 30 dias"
                              >
                                {st.d30 && <Check className="w-3 h-3" strokeWidth={2} />}
                                30d
                              </Button>
                              <Button
                                variant={st.d60 ? 'secondary' : 'outline'}
                                size="xs"
                                onClick={() => persistirFollowUp(a, 'd60')}
                                title="Marcar/desmarcar acompanhamento de 60 dias"
                              >
                                {st.d60 && <Check className="w-3 h-3" strokeWidth={2} />}
                                60d
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ABA BI: MÓDULO DE MÉTRICAS ESTILO POWER BI (MACRO -> MICRO) */}
      {activeTab === 'metricas_bi' && (
        <RegisMetricasBI
          alunos={alunos}
          agendamentos={agendamentos}
          consultores={consultores}
          diarios={diarios}
        />
      )}

      {/* ABA 5: USUÁRIOS & ACESSOS */}
      {activeTab === 'usuarios' && (
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none" strokeWidth={1.75} />
              <Input
                type="text"
                placeholder="Buscar por nome, cargo ou e-mail..."
                value={buscaUsuario}
                onChange={(e) => setBuscaUsuario(e.target.value)}
                className="pl-8 h-8"
              />
            </div>
            <Button variant="primary" size="sm" onClick={() => setModalNovoUsuario(true)}>
              <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
              Criar Usuário
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {usuariosVisiveis.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="Nenhum usuário encontrado"
                  description="Ajuste a busca ou crie um novo usuário para a equipe ou mentorado."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-subtle/60 text-foreground-muted font-medium border-b border-border-subtle">
                    <tr>
                      <th className="py-2.5 px-4">Usuário</th>
                      <th className="py-2.5 px-4">Cargo</th>
                      <th className="py-2.5 px-4">Perfil</th>
                      <th className="py-2.5 px-4">Último Acesso</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {usuariosVisiveis.map((u) => (
                      <tr key={u.id} className="hover:bg-subtle/40 transition-colors">
                        <td className="py-3 px-4 max-w-[220px]">
                          <div className="font-medium text-foreground truncate">{u.nome}</div>
                          <div className="text-[11px] text-foreground-muted truncate">{u.email}</div>
                        </td>
                        <td className="py-3 px-4 text-foreground-secondary max-w-[180px] truncate">{u.cargo}</td>
                        <td className="py-3 px-4">
                          <Badge variant={u.role === 'superadmin' || u.role === 'regis' ? 'accent' : 'neutral'}>
                            {u.role?.toUpperCase()}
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
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => alternarStatusUsuario(u.id)}
                            >
                              {u.ativo ? 'Desativar' : 'Ativar'}
                            </Button>
                          )}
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

      {/* MODAL NOVO BLOQUEIO */}
      <Dialog
        open={modalNovoBloqueio}
        onOpenChange={setModalNovoBloqueio}
        title="Novo Bloqueio de Agenda"
        description="Defina um período indisponível para a unidade ou para uma consultora específica."
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalNovoBloqueio(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" type="submit" form="form-bloqueio">Salvar Bloqueio</Button>
          </>
        }
      >
        <form id="form-bloqueio" onSubmit={handleCriarBloqueio} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="bloq-cons">Escopo / Consultora</Label>
              <Select id="bloq-cons" value={bloqConsultorId} onChange={(e) => setBloqConsultorId(e.target.value)}>
                <option value="todos">Toda a Unidade SAJ</option>
                {consultores.filter((c) => c.id !== 'c3').map((c) => (
                  <option key={c.id} value={c.id}>{c.nome}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="bloq-tipo">Tipo de Bloqueio</Label>
              <Select id="bloq-tipo" value={bloqTipo} onChange={(e) => setBloqTipo(e.target.value as any)}>
                <option value="ferias">Férias</option>
                <option value="licenca">Licença</option>
                <option value="feriado">Feriado</option>
                <option value="recesso">Recesso Institucional</option>
                <option value="manutencao">Manutenção de Sala</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="bloq-ini">Data Inicial</Label>
              <Input id="bloq-ini" type="date" value={bloqDataInicio} onChange={(e) => setBloqDataInicio(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="bloq-fim">Data Final</Label>
              <Input id="bloq-fim" type="date" min={bloqDataInicio} value={bloqDataFim} onChange={(e) => setBloqDataFim(e.target.value)} required />
            </div>
          </div>
          <div>
            <Label htmlFor="bloq-motivo">Motivo / Justificativa</Label>
            <Input id="bloq-motivo" value={bloqMotivo} onChange={(e) => setBloqMotivo(e.target.value)} placeholder="Ex.: Recesso de São João" required />
          </div>
        </form>
      </Dialog>

      {/* CONFIRMAÇÃO DE REMOÇÃO DE BLOQUEIO */}
      <ConfirmDialog
        open={!!bloqueioParaRemover}
        onOpenChange={(open) => !open && setBloqueioParaRemover(null)}
        title="Remover bloqueio de agenda"
        description={`Deseja remover o bloqueio "${bloqueioParaRemover?.motivo}"? As datas voltarão a ficar disponíveis para agendamento na Recepção e no Portal do Mentorado.`}
        confirmLabel="Remover Bloqueio"
        onConfirm={() => {
          if (bloqueioParaRemover) removerBloqueioAgenda(bloqueioParaRemover.id);
        }}
      />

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
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" strokeWidth={1.75} />
            <Input value={buscaEstrat} onChange={(e) => setBuscaEstrat(e.target.value)} placeholder="Filtrar por empreendedor ou negócio..." className="pl-8 h-8" />
          </div>
          <div className="divide-y divide-border-subtle border border-border-subtle rounded-card overflow-hidden">
            {alunosEstrat.length === 0 ? (
              <div className="p-6 text-center text-xs text-foreground-muted">Nenhum registro encontrado.</div>
            ) : (
              alunosEstrat.map((a) => {
                const horasAluno = getHorasExecutadasAluno(a.id);
                const assidAluno = getAssiduidadeAluno(a.id, a.totalFaltas);
                const badgeLabel =
                  modalEstrat.tipo === 'conversao_mei'
                    ? a.statusMei
                    : modalEstrat.tipo === 'horas'
                    ? `${horasAluno}h executadas`
                    : modalEstrat.tipo === 'assiduidade'
                    ? `${assidAluno.taxa}% assiduidade`
                    : modalEstrat.tipo === 'trilhas'
                    ? a.trilha || 'Sem trilha'
                    : a.statusPrograma;

                const badgeVariant =
                  modalEstrat.tipo === 'assiduidade'
                    ? assidAluno.faltas >= 2
                      ? 'danger'
                      : assidAluno.faltas === 1
                      ? 'warning'
                      : 'success'
                    : modalEstrat.tipo === 'horas'
                    ? 'accent'
                    : a.statusPrograma === 'Desligado'
                    ? 'danger'
                    : a.statusMei === 'MEI Aberto e Ativo'
                    ? 'success'
                    : 'neutral';

                return (
                  <div key={a.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-surface hover:bg-subtle/40 tabular-nums">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-foreground truncate">{a.nome}</div>
                      <div className="text-[11px] text-foreground-muted truncate">
                        {a.negocio} · Encontros: {a.encontrosRealizados}/6
                        {modalEstrat.tipo === 'horas'
                          ? ` · Horas: ${horasAluno}h`
                          : modalEstrat.tipo === 'assiduidade'
                          ? ` · Realizadas: ${assidAluno.realizadas} · Faltas: ${assidAluno.faltas}/2`
                          : ` · Faltas: ${a.totalFaltas}/2`}
                      </div>
                    </div>
                    <Badge variant={badgeVariant}>
                      {badgeLabel}
                    </Badge>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Dialog>

      {/* MODAL IMPRESSÃO A4 (ABNT) */}
      <Dialog
        open={showModalImpressaoABNT}
        onOpenChange={setShowModalImpressaoABNT}
        title="Relatório Executivo A4 (Padrão ABNT)"
        description="Pré-visualização oficial para impressão ou salvamento em PDF."
        maxWidth="2xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowModalImpressaoABNT(false)}>Fechar</Button>
            <Button variant="primary" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" strokeWidth={1.75} />
              Imprimir / Salvar PDF
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs leading-relaxed text-foreground">
          <div className="pb-3 border-b border-border-subtle text-center">
            <div className="text-[11px] uppercase tracking-wider text-foreground-muted font-semibold">
              SENAC BAHIA · UNIDADE SANTO ANTÔNIO DE JESUS (SAJ)
            </div>
            <h4 className="text-base font-semibold mt-1">Relatório Consolidado — Programa Co.Nexo</h4>
            <p className="text-[11px] text-foreground-muted mt-0.5 tabular-nums">
              Emitido em {new Date().toLocaleDateString('pt-BR')} · Responsável: Régis Santos
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
            <div className="p-3 rounded-control border border-border-subtle bg-subtle/40">
              <div className="text-[10px] text-foreground-muted">Assiduidade</div>
              <div className="text-base font-semibold">{taxaAssiduidadeDisplay}</div>
            </div>
            <div className="p-3 rounded-control border border-border-subtle bg-subtle/40">
              <div className="text-[10px] text-foreground-muted">Conversão MEI</div>
              <div className="text-base font-semibold">{taxaConversaoMei}%</div>
            </div>
            <div className="p-3 rounded-control border border-border-subtle bg-subtle/40">
              <div className="text-[10px] text-foreground-muted">Horas Executadas</div>
              <div className="text-base font-semibold">{totalHorasExecutadas}h</div>
            </div>
            <div className="p-3 rounded-control border border-border-subtle bg-subtle/40">
              <div className="text-[10px] text-foreground-muted">Retenção</div>
              <div className="text-base font-semibold">{taxaRetencao}%</div>
            </div>
          </div>

          <div className="border border-border-subtle rounded-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] tabular-nums">
                <thead className="bg-subtle/60 border-b border-border-subtle text-foreground-muted">
                  <tr>
                    <th className="py-2 px-3">Empreendedor</th>
                    <th className="py-2 px-3">Negócio</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3">MEI</th>
                    <th className="py-2 px-3 text-right">Encontros</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {alunos.map((a) => (
                    <tr key={a.id}>
                      <td className="py-1.5 px-3 font-medium whitespace-nowrap">{a.nome}</td>
                      <td className="py-1.5 px-3 text-foreground-secondary whitespace-nowrap">{a.negocio}</td>
                      <td className="py-1.5 px-3 whitespace-nowrap">{a.statusPrograma}</td>
                      <td className="py-1.5 px-3 whitespace-nowrap">{a.statusMei}</td>
                      <td className="py-1.5 px-3 text-right whitespace-nowrap">{a.encontrosRealizados}/6</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Dialog>

      {/* MODAL NOVO USUÁRIO */}
      <Dialog
        open={modalNovoUsuario}
        onOpenChange={setModalNovoUsuario}
        title="Criar Novo Usuário"
        description="Cadastre credenciais de acesso para equipe Co.Nexo SENAC SAJ ou mentorado."
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalNovoUsuario(false)}>
              Cancelar
            </Button>
            <Button variant="primary" size="sm" type="submit" form="form-regis-novo-usuario">
              Salvar Usuário
            </Button>
          </>
        }
      >
        <form id="form-regis-novo-usuario" onSubmit={handleCriarUsuario} className="space-y-3.5">
          <div>
            <Label htmlFor="regis-op-nome">Nome completo</Label>
            <Input
              id="regis-op-nome"
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              placeholder="Ex.: Carla Mendes"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="regis-op-email">E-mail de acesso</Label>
              <Input
                id="regis-op-email"
                type="email"
                value={novoEmail}
                onChange={(e) => setNovoEmail(e.target.value)}
                placeholder="carla@conexo.senac.br"
                required
              />
            </div>
            <div>
              <Label htmlFor="regis-op-senha">Senha temporária</Label>
              <Input
                id="regis-op-senha"
                type="password"
                minLength={4}
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="Mínimo 4 caracteres"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="regis-op-cargo">Cargo / Função</Label>
              <Input
                id="regis-op-cargo"
                value={novoCargo}
                onChange={(e) => setNovoCargo(e.target.value)}
                placeholder="Ex.: Consultora de Negócios"
                required
              />
            </div>
            <div>
              <Label htmlFor="regis-op-role">Perfil de Acesso</Label>
              <Select
                id="regis-op-role"
                value={novoRole || 'max'}
                onChange={(e) => setNovoRole(e.target.value as Role)}
              >
                <option value="regis">Gestão (Admin)</option>
                <option value="max">Recepção / Operação</option>
                <option value="aline">Consultoria (Tarde)</option>
                <option value="laize">Consultoria (Noite)</option>
                <option value="arthur">Mentorado (Aluno)</option>
              </Select>
            </div>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
