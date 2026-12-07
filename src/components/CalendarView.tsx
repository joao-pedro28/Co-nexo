import React, { useState, useMemo } from 'react';
import {
  ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock,
  User, Check, AlertTriangle, RefreshCw, CheckCircle,
  Plus, X, Filter, MapPin, Briefcase, Phone, ExternalLink, MessageCircle
} from 'lucide-react';
import { Agendamento, Aluno, Consultor, StatusAgendamento, TipoSessao } from '../types';
import { Badge, BadgeVariant, Button, Card, Dialog } from './ui';
import { cn } from '../lib/utils';

interface CalendarViewProps {
  agendamentos: Agendamento[];
  alunos: Aluno[];
  consultores: Consultor[];
  viewMode: 'dia' | 'semana' | 'mes';
  onViewModeChange?: (mode: 'dia' | 'semana' | 'mes') => void;
  onMarcarPresenca: (agendamentoId: string, status: StatusAgendamento) => void;
  onReagendar: (agendamentoId: string, dataAtual: string) => void;
  onNovoAgendamentoParaData?: (data: string, hora?: string) => void;
}

const HORAS_GRADE = [
  '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'
];

const HORAS_GRADE_EXPANDIDA = [
  '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00',
  '18:00', '19:00', '20:00', '21:00'
];

const MESES_NOMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const DIAS_SEMANA_NOMES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const DIAS_SEMANA_ABREV = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const ANOS_DISPONIVEIS = [2024, 2025, 2026, 2027, 2028];

const formatYMD = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dia}`;
};

const getHourNumber = (timeStr: string) => (timeStr ? parseInt(timeStr.split(':')[0], 10) : 0);
const getMinuteNumber = (timeStr: string) => {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  return parts.length > 1 ? parseInt(parts[1], 10) : 0;
};

interface StatusMeta {
  variant: BadgeVariant;
  cardClass: string;
  dotClass: string;
  label: string;
  strike?: boolean;
}

const getStatusMeta = (status: StatusAgendamento, tipo?: TipoSessao): StatusMeta => {
  if (tipo === 'triagem' || tipo === 'diagnostico_1h') {
    return {
      variant: 'info',
      cardClass: 'bg-info-bg text-info-text border-info-border',
      dotClass: 'bg-info-dot',
      label: tipo === 'triagem' ? 'Triagem' : 'Diagnóstico Inicial',
    };
  }
  if (status === 'confirmado') {
    return {
      variant: 'success',
      cardClass: 'bg-success-bg text-success-text border-success-border',
      dotClass: 'bg-success-dot',
      label: 'Confirmado',
    };
  }
  if (status === 'agendado') {
    return {
      variant: 'warning',
      cardClass: 'bg-warning-bg text-warning-text border-warning-border',
      dotClass: 'bg-warning-dot',
      label: 'Pendente',
    };
  }
  if (status === 'falta_injustificada' || status === 'cancelado_menos_24h') {
    return {
      variant: 'danger',
      cardClass: 'bg-danger-bg text-danger-text border-danger-border',
      dotClass: 'bg-danger-dot',
      label: status === 'falta_injustificada' ? 'Falta' : 'Cancelou <24h',
    };
  }
  if (status === 'reagendado') {
    return {
      variant: 'warning',
      cardClass: 'bg-warning-bg text-warning-text border-warning-border line-through opacity-75',
      dotClass: 'bg-warning-dot',
      label: 'Reagendado',
      strike: true,
    };
  }
  return {
    variant: 'neutral',
    cardClass: 'bg-subtle text-foreground-secondary border-border-subtle',
    dotClass: 'bg-foreground-muted',
    label: status === 'realizado' ? 'Realizado' : status,
  };
};

const getTipoSessaoMeta = (tipo: TipoSessao) => {
  if (tipo === 'triagem' || tipo === 'entrevista_triagem') {
    return { label: 'Triagem (45m)', variant: 'info' as BadgeVariant, borderLeft: 'border-l-info-dot' };
  }
  if (tipo === 'diagnostico_1h') {
    return { label: 'Diagnóstico (1h)', variant: 'accent' as BadgeVariant, borderLeft: 'border-l-accent' };
  }
  return { label: 'Mentoria (2h)', variant: 'neutral' as BadgeVariant, borderLeft: 'border-l-foreground-secondary' };
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  agendamentos,
  alunos,
  consultores,
  viewMode,
  onViewModeChange,
  onMarcarPresenca,
  onReagendar,
  onNovoAgendamentoParaData,
}) => {
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedConsultorId, setSelectedConsultorId] = useState<string>('todos');
  const [detalheAgendamento, setDetalheAgendamento] = useState<Agendamento | null>(null);
  const [diaSelecionadoStr, setDiaSelecionadoStr] = useState<string>(() => formatYMD(new Date()));

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  const agendamentosFiltrados = useMemo(() => {
    if (selectedConsultorId === 'todos') return agendamentos;
    return agendamentos.filter((ag) => ag.consultorId === selectedConsultorId);
  }, [agendamentos, selectedConsultorId]);

  const agendamentosPorData = useMemo(() => {
    const map: Record<string, Agendamento[]> = {};
    agendamentosFiltrados.forEach((ag) => {
      if (!map[ag.data]) map[ag.data] = [];
      map[ag.data].push(ag);
    });
    Object.keys(map).forEach((key) => {
      map[key].sort((a, b) => a.horarioInicio.localeCompare(b.horarioInicio));
    });
    return map;
  }, [agendamentosFiltrados]);

  const handleAnterior = () => {
    const nova = new Date(currentDate);
    if (viewMode === 'mes') nova.setMonth(nova.getMonth() - 1);
    else if (viewMode === 'semana') nova.setDate(nova.getDate() - 7);
    else nova.setDate(nova.getDate() - 1);
    setCurrentDate(nova);
    setDiaSelecionadoStr(formatYMD(nova));
  };

  const handleProximo = () => {
    const nova = new Date(currentDate);
    if (viewMode === 'mes') nova.setMonth(nova.getMonth() + 1);
    else if (viewMode === 'semana') nova.setDate(nova.getDate() + 7);
    else nova.setDate(nova.getDate() + 1);
    setCurrentDate(nova);
    setDiaSelecionadoStr(formatYMD(nova));
  };

  const handleHoje = () => {
    const hoje = new Date();
    setCurrentDate(hoje);
    setDiaSelecionadoStr(formatYMD(hoje));
  };

  const handleMudarMes = (mesIdx: number) => {
    const nova = new Date(currentDate);
    nova.setMonth(mesIdx);
    setCurrentDate(nova);
  };

  const handleMudarAno = (ano: number) => {
    const nova = new Date(currentDate);
    nova.setFullYear(ano);
    setCurrentDate(nova);
  };

  const diasDoMesGrid = useMemo(() => {
    const primeiroDiaMes = new Date(currentYear, currentMonth, 1, 12, 0, 0);
    const primeiroDiaSemana = primeiroDiaMes.getDay();
    const offsetInicio = primeiroDiaSemana === 0 ? 6 : primeiroDiaSemana - 1;

    const dias: { date: Date; dateStr: string; isCurrentMonth: boolean; isToday: boolean }[] = [];
    const hojeStr = formatYMD(new Date());

    const inicioGrid = new Date(primeiroDiaMes);
    inicioGrid.setDate(inicioGrid.getDate() - offsetInicio);

    for (let i = 0; i < 42; i++) {
      const d = new Date(inicioGrid);
      d.setDate(inicioGrid.getDate() + i);
      const dateStr = formatYMD(d);
      dias.push({
        date: d,
        dateStr,
        isCurrentMonth: d.getMonth() === currentMonth,
        isToday: dateStr === hojeStr,
      });
    }

    const ultimaLinhaPertenceProximoMes = dias.slice(35).every((d) => !d.isCurrentMonth);
    return ultimaLinhaPertenceProximoMes ? dias.slice(0, 35) : dias;
  }, [currentYear, currentMonth]);

  const diasDaSemanaGrid = useMemo(() => {
    const d = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate(), 12, 0, 0);
    const day = d.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(d);
    monday.setDate(d.getDate() + diffToMonday);

    const hojeStr = formatYMD(new Date());
    const dias: { date: Date; dateStr: string; isToday: boolean }[] = [];

    for (let i = 0; i < 7; i++) {
      const proximo = new Date(monday);
      proximo.setDate(monday.getDate() + i);
      const dateStr = formatYMD(proximo);
      dias.push({
        date: proximo,
        dateStr,
        isToday: dateStr === hojeStr,
      });
    }
    return dias;
  }, [currentDate]);

  const totalAgendamentosPeriodo = useMemo(() => {
    if (viewMode === 'mes') {
      return diasDoMesGrid
        .filter((d) => d.isCurrentMonth)
        .reduce((acc, d) => acc + (agendamentosPorData[d.dateStr]?.length || 0), 0);
    }
    if (viewMode === 'semana') {
      return diasDaSemanaGrid.reduce((acc, d) => acc + (agendamentosPorData[d.dateStr]?.length || 0), 0);
    }
    return (agendamentosPorData[formatYMD(currentDate)] || []).length;
  }, [viewMode, diasDoMesGrid, diasDaSemanaGrid, agendamentosPorData, currentDate]);

  const tituloNavegacao = useMemo(() => {
    if (viewMode === 'dia') {
      const diaSemanaIdx = currentDate.getDay() === 0 ? 6 : currentDate.getDay() - 1;
      return `${DIAS_SEMANA_NOMES[diaSemanaIdx]}, ${currentDate.getDate()} de ${MESES_NOMES[currentMonth]} de ${currentYear}`;
    }
    return `${MESES_NOMES[currentMonth]} ${currentYear}`;
  }, [viewMode, currentDate, currentMonth, currentYear]);

  const agendamentosDiaSelecionado = useMemo(
    () => agendamentosPorData[diaSelecionadoStr] || [],
    [agendamentosPorData, diaSelecionadoStr]
  );

  return (
    <div className="space-y-4">
      {/* Barra de controles */}
      <Card className="p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="inline-flex items-center bg-subtle border border-border-subtle rounded-control p-0.5 shrink-0">
            <button
              type="button"
              onClick={handleAnterior}
              title="Período anterior"
              className="p-1.5 rounded hover:bg-surface text-foreground-secondary hover:text-foreground cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={handleHoje}
              className="px-2.5 py-1 text-xs font-medium text-foreground hover:bg-surface rounded cursor-pointer transition-colors"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={handleProximo}
              title="Próximo período"
              className="p-1.5 rounded hover:bg-surface text-foreground-secondary hover:text-foreground cursor-pointer transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>

          <div className="min-w-0">
            <div className="text-sm font-semibold text-foreground truncate">{tituloNavegacao}</div>
            <div className="text-[11px] text-foreground-muted tabular-nums">
              {totalAgendamentosPeriodo} {totalAgendamentosPeriodo === 1 ? 'atendimento' : 'atendimentos'} no período
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={currentMonth}
            onChange={(e) => handleMudarMes(Number(e.target.value))}
            className="h-8 px-2.5 bg-surface border border-border-subtle rounded-control text-xs text-foreground font-medium cursor-pointer focus:outline-none focus:border-accent"
          >
            {MESES_NOMES.map((nome, idx) => (
              <option key={nome} value={idx}>{nome}</option>
            ))}
          </select>

          <select
            value={currentYear}
            onChange={(e) => handleMudarAno(Number(e.target.value))}
            className="h-8 px-2.5 bg-surface border border-border-subtle rounded-control text-xs text-foreground font-medium tabular-nums cursor-pointer focus:outline-none focus:border-accent"
          >
            {ANOS_DISPONIVEIS.map((ano) => (
              <option key={ano} value={ano}>{ano}</option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 h-8 px-2.5 bg-surface border border-border-subtle rounded-control">
            <Filter className="w-3.5 h-3.5 text-foreground-muted shrink-0" strokeWidth={1.75} />
            <select
              value={selectedConsultorId}
              onChange={(e) => setSelectedConsultorId(e.target.value)}
              className="bg-transparent text-xs text-foreground focus:outline-none cursor-pointer border-none p-0"
            >
              <option value="todos">Todos os Consultores</option>
              {consultores.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
          </div>

          {onViewModeChange && (
            <div className="inline-flex items-center bg-subtle border border-border-subtle rounded-control p-0.5">
              {(['dia', 'semana', 'mes'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onViewModeChange(mode)}
                  className={cn(
                    'px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer capitalize',
                    viewMode === mode
                      ? 'bg-accent text-accent-foreground'
                      : 'text-foreground-secondary hover:text-foreground'
                  )}
                >
                  {mode === 'mes' ? 'Mês' : mode}
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Legenda discreta */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3 py-2 bg-surface border border-border-subtle rounded-card text-[11px] text-foreground-secondary">
        <span className="font-medium text-foreground-muted uppercase tracking-wider text-[10px]">Legenda</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-success-dot" />
          Confirmado
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-warning-dot" />
          Pendente / Reagendado
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-danger-dot" />
          Falta / Cancelamento &lt;24h
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-info-dot" />
          Triagem / Diagnóstico
        </span>
      </div>

      {/* MODO DIA */}
      {viewMode === 'dia' && (() => {
        const dataAtualStr = formatYMD(currentDate);
        const agsDoDia = agendamentosPorData[dataAtualStr] || [];
        const confirmados = agsDoDia.filter((a) => a.status === 'confirmado').length;
        const realizados = agsDoDia.filter((a) => a.status === 'realizado').length;
        const pendentes = agsDoDia.filter((a) => a.status === 'agendado').length;
        const faltas = agsDoDia.filter((a) => a.status === 'falta_injustificada' || a.status === 'cancelado_menos_24h').length;

        return (
          <div className="space-y-3">
            <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-control bg-accent-soft text-accent-soft-text border border-accent-soft-border shrink-0">
                  <CalendarIcon className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground capitalize truncate">
                    {tituloNavegacao}
                  </h3>
                  <p className="text-xs text-foreground-muted tabular-nums">
                    {agsDoDia.length} atendimento(s) programado(s)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
                <Badge variant="success" dot>{confirmados} Confirmados</Badge>
                <Badge variant="neutral" dot>{realizados} Realizados</Badge>
                <Badge variant="warning" dot>{pendentes} Pendentes</Badge>
                {faltas > 0 && <Badge variant="danger" dot>{faltas} Faltas</Badge>}
                {onNovoAgendamentoParaData && (
                  <Button
                    variant="primary"
                    size="xs"
                    onClick={() => onNovoAgendamentoParaData(dataAtualStr)}
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Agendar neste dia
                  </Button>
                )}
              </div>
            </Card>

            <Card className="divide-y divide-border-subtle overflow-hidden">
              {HORAS_GRADE_EXPANDIDA.map((hora) => {
                const horaNum = parseInt(hora.split(':')[0], 10);
                const agsHora = agsDoDia.filter((ag) => getHourNumber(ag.horarioInicio) === horaNum);
                const agsEmAndamento = agsDoDia.filter(
                  (ag) => getHourNumber(ag.horarioInicio) < horaNum && getHourNumber(ag.horarioFim) > horaNum
                );
                const temAtendimento = agsHora.length > 0 || agsEmAndamento.length > 0;

                return (
                  <div
                    key={hora}
                    className={cn(
                      'p-3.5 sm:p-4 flex flex-col md:flex-row md:items-start gap-3',
                      !temAtendimento && 'bg-subtle/30'
                    )}
                  >
                    <div className="md:w-24 shrink-0 pt-0.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium tabular-nums text-foreground-secondary bg-subtle px-2 py-1 rounded-control border border-border-subtle">
                        <Clock className="w-3 h-3 text-foreground-muted" strokeWidth={1.75} />
                        {hora}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      {temAtendimento ? (
                        <div className="space-y-2.5">
                          {agsEmAndamento.map((ag) => {
                            const aluno = alunos.find((a) => a.id === ag.alunoId);
                            const consultor = consultores.find((c) => c.id === ag.consultorId);
                            return (
                              <button
                                key={`em-andamento-${ag.id}`}
                                type="button"
                                onClick={() => setDetalheAgendamento(ag)}
                                className="w-full text-left p-3 rounded-card border border-dashed border-accent-soft-border bg-accent-soft/50 flex items-center justify-between gap-3 cursor-pointer hover:bg-accent-soft transition-colors"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-medium text-foreground tabular-nums">
                                    Mentoria em andamento ({ag.horarioInicio} – {ag.horarioFim})
                                  </div>
                                  <p className="text-[11px] text-foreground-secondary truncate">
                                    {aluno?.nome} · {consultor?.nome} · {ag.sala}
                                  </p>
                                </div>
                                <span className="text-xs font-medium text-accent-soft-text shrink-0">
                                  Detalhes
                                </span>
                              </button>
                            );
                          })}

                          {agsHora.map((ag) => {
                            const aluno = alunos.find((a) => a.id === ag.alunoId);
                            const consultor = consultores.find((c) => c.id === ag.consultorId);
                            const statusInfo = getStatusMeta(ag.status, ag.tipo);
                            const tipoInfo = getTipoSessaoMeta(ag.tipo);
                            const isMeiAtivo = aluno?.statusMei === 'MEI Aberto e Ativo';

                            return (
                              <div
                                key={ag.id}
                                className={cn(
                                  'rounded-card border border-border-subtle bg-surface p-4 border-l-2',
                                  tipoInfo.borderLeft
                                )}
                              >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border-subtle">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <Badge variant={tipoInfo.variant}>
                                      E{ag.numeroEncontro || 1} · {tipoInfo.label}
                                    </Badge>
                                    <span className="text-xs font-mono font-medium tabular-nums text-foreground-secondary">
                                      {ag.horarioInicio} – {ag.horarioFim}
                                    </span>
                                    <Badge variant={statusInfo.variant} dot>
                                      {statusInfo.label}
                                    </Badge>
                                  </div>

                                  <Button
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => setDetalheAgendamento(ag)}
                                  >
                                    Ver Ficha
                                  </Button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-xs">
                                  <div className="min-w-0">
                                    <span className="text-[10px] uppercase tracking-wider font-medium text-foreground-muted block mb-0.5">
                                      Empreendedor
                                    </span>
                                    <div className="font-semibold text-foreground flex items-center gap-1.5 truncate">
                                      <User className="w-3.5 h-3.5 text-foreground-muted shrink-0" strokeWidth={1.75} />
                                      <span className="truncate">{aluno?.nome || 'Não identificado'}</span>
                                    </div>
                                    <span className="text-[11px] text-foreground-muted block truncate mt-0.5">
                                      {aluno?.negocio || 'Negócio em estruturação'}
                                    </span>
                                  </div>

                                  <div className="min-w-0">
                                    <span className="text-[10px] uppercase tracking-wider font-medium text-foreground-muted block mb-0.5">
                                      Consultor &amp; Sala
                                    </span>
                                    <div className="font-medium text-foreground truncate">
                                      {consultor?.nome || 'Consultor SENAC'}
                                    </div>
                                    <span className="text-[11px] text-foreground-muted block truncate mt-0.5">
                                      {ag.sala || 'Sala Co.Nexo'}
                                    </span>
                                  </div>

                                  <div className="min-w-0">
                                    <span className="text-[10px] uppercase tracking-wider font-medium text-foreground-muted block mb-0.5">
                                      Contato &amp; MEI
                                    </span>
                                    <div className="flex items-center gap-1.5 text-foreground-secondary font-mono text-[11px] tabular-nums">
                                      <MessageCircle className="w-3.5 h-3.5 text-success-dot shrink-0" strokeWidth={1.75} />
                                      <span className="truncate">{aluno?.whatsapp || 'Sem contato'}</span>
                                    </div>
                                    <div className="mt-1">
                                      <Badge variant={isMeiAtivo ? 'success' : 'neutral'}>
                                        {isMeiAtivo ? 'MEI Ativo' : 'Sem MEI'}
                                      </Badge>
                                    </div>
                                  </div>
                                </div>

                                {(ag.status === 'agendado' || ag.status === 'confirmado') && (
                                  <div className="mt-3 pt-3 border-t border-border-subtle flex flex-wrap items-center justify-end gap-1.5">
                                    <Button variant="primary" size="xs" onClick={() => onMarcarPresenca(ag.id, 'realizado')}>
                                      <CheckCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                                      Marcar Presente
                                    </Button>
                                    {ag.status === 'agendado' && (
                                      <Button variant="success" size="xs" onClick={() => onMarcarPresenca(ag.id, 'confirmado')}>
                                        <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                                        Confirmar
                                      </Button>
                                    )}
                                    <Button variant="outline" size="xs" onClick={() => onMarcarPresenca(ag.id, 'cancelado_menos_24h')}>
                                      <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} />
                                      Cancelou &lt;24h
                                    </Button>
                                    <Button variant="danger" size="xs" onClick={() => onMarcarPresenca(ag.id, 'falta_injustificada')}>
                                      <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                                      Falta
                                    </Button>
                                    <Button variant="secondary" size="xs" onClick={() => onReagendar(ag.id, ag.data)}>
                                      <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                                      Reagendar
                                    </Button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 py-0.5">
                          <span className="text-xs text-foreground-muted">
                            Horário livre às {hora}
                          </span>
                          {onNovoAgendamentoParaData && (
                            <Button
                              variant="ghost"
                              size="xs"
                              onClick={() => onNovoAgendamentoParaData(dataAtualStr, hora)}
                            >
                              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                              Agendar
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </Card>
          </div>
        );
      })()}

      {/* MODO SEMANA */}
      {viewMode === 'semana' && (
        <Card className="overflow-hidden">
          <div className="px-4 py-2.5 border-b border-border-subtle bg-subtle/40 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
            <span className="font-medium text-foreground-secondary tabular-nums">
              Semana de {diasDaSemanaGrid[0].date.getDate()} de {MESES_NOMES[diasDaSemanaGrid[0].date.getMonth()]} a{' '}
              {diasDaSemanaGrid[6].date.getDate()} de {MESES_NOMES[diasDaSemanaGrid[6].date.getMonth()]} de{' '}
              {diasDaSemanaGrid[6].date.getFullYear()}
            </span>
            <span className="text-[11px] text-foreground-muted">
              Turnos: 08h–12h e 13h–17h
            </span>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-border-subtle bg-subtle/60 sticky top-0 z-10">
                <div className="p-2 border-r border-border-subtle flex items-center justify-center text-foreground-muted">
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                </div>

                {diasDaSemanaGrid.map((diaInfo) => {
                  const diaNomeSemana = DIAS_SEMANA_ABREV[diaInfo.date.getDay() === 0 ? 6 : diaInfo.date.getDay() - 1];
                  const diaNum = diaInfo.date.getDate();
                  const mesAbrev = MESES_NOMES[diaInfo.date.getMonth()].slice(0, 3);
                  const agsDoDia = agendamentosPorData[diaInfo.dateStr] || [];

                  return (
                    <div
                      key={diaInfo.dateStr}
                      onDoubleClick={() => onNovoAgendamentoParaData?.(diaInfo.dateStr)}
                      title={onNovoAgendamentoParaData ? `Duplo clique para agendar em ${diaInfo.dateStr.split('-').reverse().join('/')}` : undefined}
                      className={cn(
                        'p-2 text-center border-r border-border-subtle last:border-r-0 transition-colors',
                        onNovoAgendamentoParaData && 'cursor-pointer hover:bg-subtle/60',
                        diaInfo.isToday && 'bg-accent-soft/50'
                      )}
                    >
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
                        {diaNomeSemana}
                      </div>
                      <div className="flex items-center justify-center gap-1 mt-1 tabular-nums">
                        <span
                          className={cn(
                            'text-xs font-semibold inline-flex items-center justify-center w-6 h-6 rounded-control',
                            diaInfo.isToday ? 'bg-accent text-accent-foreground' : 'text-foreground'
                          )}
                        >
                          {diaNum}
                        </span>
                        <span className="text-[10px] text-foreground-muted">{mesAbrev}</span>
                        {agsDoDia.length > 0 && (
                          <span className="text-[10px] font-semibold px-1.5 rounded-control bg-subtle text-foreground-secondary border border-border-subtle">
                            {agsDoDia.length}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="divide-y divide-border-subtle">
                {HORAS_GRADE.map((hora) => {
                  const slotHour = parseInt(hora.split(':')[0], 10);

                  return (
                    <div key={hora} className="grid grid-cols-[60px_repeat(7,1fr)] min-h-[58px]">
                      <div className="p-2 border-r border-border-subtle flex items-start justify-end bg-subtle/30 select-none">
                        <span className="text-[11px] font-mono tabular-nums text-foreground-muted">
                          {hora}
                        </span>
                      </div>

                      {diasDaSemanaGrid.map((diaInfo) => {
                        const agsDoDia = agendamentosPorData[diaInfo.dateStr] || [];
                        const agsIniciando = agsDoDia.filter((ag) => getHourNumber(ag.horarioInicio) === slotHour);
                        const agsEmAndamento = agsDoDia.filter((ag) => {
                          const start = getHourNumber(ag.horarioInicio);
                          const end = getHourNumber(ag.horarioFim);
                          const endMin = getMinuteNumber(ag.horarioFim);
                          return start < slotHour && (end > slotHour || (end === slotHour && endMin > 0));
                        });

                        return (
                          <div
                            key={`${diaInfo.dateStr}-${hora}`}
                            className={cn(
                              'p-1 border-r border-border-subtle last:border-r-0 relative group transition-colors',
                              diaInfo.isToday && 'bg-accent-soft/20',
                              'hover:bg-subtle/40'
                            )}
                          >
                            {agsIniciando.map((ag) => {
                              const aluno = alunos.find((a) => a.id === ag.alunoId);
                              const consultor = consultores.find((c) => c.id === ag.consultorId);
                              const statusInfo = getStatusMeta(ag.status, ag.tipo);
                              const tipoInfo = getTipoSessaoMeta(ag.tipo);

                              return (
                                <button
                                  key={ag.id}
                                  type="button"
                                  onClick={() => setDetalheAgendamento(ag)}
                                  className={cn(
                                    'w-full text-left p-1.5 rounded-control border border-l-2 transition-opacity hover:opacity-90 block cursor-pointer mb-1',
                                    tipoInfo.borderLeft,
                                    statusInfo.cardClass
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-1 leading-none mb-1">
                                    <span className="font-mono text-[10px] font-semibold tabular-nums">
                                      {ag.horarioInicio}-{ag.horarioFim}
                                    </span>
                                    <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', statusInfo.dotClass)} />
                                  </div>
                                  <div className="font-semibold text-[11px] truncate leading-tight">
                                    {aluno?.nome?.split(' ')[0] || 'Aluno'}
                                  </div>
                                  <div className="text-[10px] opacity-80 truncate leading-tight mt-0.5">
                                    {consultor?.nome?.split(' ')[0]} · {ag.sala.split(' - ')[0]}
                                  </div>
                                </button>
                              );
                            })}

                            {agsIniciando.length === 0 && agsEmAndamento.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setDetalheAgendamento(agsEmAndamento[0])}
                                className="w-full h-full flex items-center px-1.5 py-1 text-[10px] text-foreground-muted bg-subtle/60 border-l-2 border-dashed border-border-strong rounded-r cursor-pointer hover:bg-subtle text-left"
                              >
                                <span className="truncate tabular-nums">
                                  {alunos.find((a) => a.id === agsEmAndamento[0].alunoId)?.nome?.split(' ')[0]} (até {agsEmAndamento[0].horarioFim})
                                </span>
                              </button>
                            )}

                            {agsIniciando.length === 0 && agsEmAndamento.length === 0 && onNovoAgendamentoParaData && (
                              <button
                                type="button"
                                onClick={() => onNovoAgendamentoParaData(diaInfo.dateStr, hora)}
                                title={`Agendar para ${diaInfo.dateStr} às ${hora}`}
                                className="opacity-0 group-hover:opacity-100 absolute inset-0 flex items-center justify-center text-foreground-muted hover:text-accent-soft-text transition-opacity cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* MODO MÊS */}
      {viewMode === 'mes' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <Card className="lg:col-span-3 overflow-hidden">
            <div className="grid grid-cols-7 border-b border-border-subtle bg-subtle/60 text-center text-[11px] font-semibold text-foreground-secondary">
              {DIAS_SEMANA_NOMES.map((dia, idx) => (
                <div key={dia} className="py-2 px-1 truncate">
                  <span className="hidden sm:inline">{dia}</span>
                  <span className="sm:hidden">{DIAS_SEMANA_ABREV[idx]}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-border-subtle">
              {diasDoMesGrid.map((celula, idx) => {
                const diaNum = celula.date.getDate();
                const agsDoDia = agendamentosPorData[celula.dateStr] || [];
                const isSelected = celula.dateStr === diaSelecionadoStr;

                return (
                  <div
                    key={`${celula.dateStr}-${idx}`}
                    onClick={() => setDiaSelecionadoStr(celula.dateStr)}
                    onDoubleClick={() => onNovoAgendamentoParaData?.(celula.dateStr)}
                    title={
                      onNovoAgendamentoParaData
                        ? `Clique para visualizar · Duplo clique para agendar em ${celula.dateStr.split('-').reverse().join('/')}`
                        : undefined
                    }
                    className={cn(
                      'group min-h-[92px] p-1.5 flex flex-col justify-between transition-colors cursor-pointer select-none',
                      isSelected
                        ? 'ring-2 ring-inset ring-accent bg-accent-soft/30'
                        : !celula.isCurrentMonth
                        ? 'bg-subtle/40 text-foreground-muted'
                        : 'bg-surface hover:bg-subtle/40'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1 tabular-nums">
                      <span
                        className={cn(
                          'text-xs font-medium inline-flex items-center justify-center w-5 h-5 rounded-control',
                          celula.isToday
                            ? 'bg-accent text-accent-foreground font-semibold'
                            : celula.isCurrentMonth
                            ? 'text-foreground'
                            : 'text-foreground-muted'
                        )}
                      >
                        {diaNum}
                      </span>

                      <div className="flex items-center gap-1">
                        {agsDoDia.length > 0 && (
                          <span className="text-[10px] font-semibold px-1.5 rounded-control bg-subtle text-foreground-secondary border border-border-subtle">
                            {agsDoDia.length}
                          </span>
                        )}
                        {onNovoAgendamentoParaData && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDiaSelecionadoStr(celula.dateStr);
                              onNovoAgendamentoParaData(celula.dateStr);
                            }}
                            title={`Agendar em ${celula.dateStr.split('-').reverse().join('/')}`}
                            className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex items-center justify-center w-5 h-5 rounded-control bg-accent text-accent-foreground hover:bg-accent-hover transition-opacity cursor-pointer"
                          >
                            <Plus className="w-3 h-3" strokeWidth={2.25} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 flex-1 overflow-hidden">
                      {agsDoDia.slice(0, 2).map((ag) => {
                        const aluno = alunos.find((a) => a.id === ag.alunoId);
                        const statusInfo = getStatusMeta(ag.status, ag.tipo);
                        return (
                          <div
                            key={ag.id}
                            className={cn('px-1.5 py-0.5 rounded text-[10px] border truncate tabular-nums', statusInfo.cardClass)}
                          >
                            <span className="font-mono font-semibold mr-1">{ag.horarioInicio}</span>
                            <span>{aluno?.nome?.split(' ')[0]}</span>
                          </div>
                        );
                      })}
                      {agsDoDia.length > 2 && (
                        <div className="text-[10px] text-foreground-muted pl-1 font-medium tabular-nums">
                          +{agsDoDia.length - 2} mais
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Painel lateral do dia selecionado */}
          <Card className="p-4 flex flex-col">
            <div className="pb-3 border-b border-border-subtle flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] uppercase tracking-wider font-medium text-foreground-muted">
                  Dia Selecionado
                </span>
                <h4 className="font-semibold text-foreground text-sm tabular-nums">
                  {diaSelecionadoStr.split('-').reverse().join('/')}
                </h4>
              </div>
              <Badge variant="accent" className="tabular-nums">
                {agendamentosDiaSelecionado.length} atend.
              </Badge>
            </div>

            {onNovoAgendamentoParaData && (
              <div className="pt-2.5">
                <Button
                  variant="primary"
                  size="xs"
                  className="w-full"
                  onClick={() => onNovoAgendamentoParaData(diaSelecionadoStr)}
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Agendar em {diaSelecionadoStr.split('-').reverse().join('/')}
                </Button>
              </div>
            )}

            <div className="mt-3 space-y-2 flex-1 overflow-y-auto max-h-[460px] pr-1">
              {HORAS_GRADE.map((hora) => {
                const slotHour = parseInt(hora.split(':')[0], 10);
                const agsNestaHora = agendamentosDiaSelecionado.filter(
                  (ag) => getHourNumber(ag.horarioInicio) === slotHour
                );

                return (
                  <div key={hora} className="flex items-start gap-2 text-xs">
                    <span className="font-mono text-[11px] tabular-nums text-foreground-muted w-11 shrink-0 pt-1">
                      {hora}
                    </span>

                    <div className="flex-1 min-w-0">
                      {agsNestaHora.length > 0 ? (
                        agsNestaHora.map((ag) => {
                          const aluno = alunos.find((a) => a.id === ag.alunoId);
                          const consultor = consultores.find((c) => c.id === ag.consultorId);
                          const statusInfo = getStatusMeta(ag.status, ag.tipo);
                          const tipoInfo = getTipoSessaoMeta(ag.tipo);

                          return (
                            <button
                              key={ag.id}
                              type="button"
                              onClick={() => setDetalheAgendamento(ag)}
                              className={cn(
                                'w-full text-left p-2 rounded-control border border-l-2 transition-opacity hover:opacity-90 cursor-pointer mb-1',
                                tipoInfo.borderLeft,
                                statusInfo.cardClass
                              )}
                            >
                              <div className="flex items-center justify-between gap-1 mb-0.5">
                                <span className="font-mono text-[10px] font-semibold tabular-nums">
                                  {ag.horarioInicio} – {ag.horarioFim}
                                </span>
                                <span className="text-[10px] font-medium truncate">{statusInfo.label}</span>
                              </div>
                              <div className="font-semibold text-xs truncate">{aluno?.nome || 'Aluno'}</div>
                              <div className="text-[10px] opacity-80 truncate mt-0.5">
                                {consultor?.nome?.split(' ')[0]} · {ag.sala.split(' - ')[0]}
                              </div>
                            </button>
                          );
                        })
                      ) : (
                        <button
                          type="button"
                          onClick={() => onNovoAgendamentoParaData && onNovoAgendamentoParaData(diaSelecionadoStr, hora)}
                          className="w-full h-7 border border-dashed border-border-subtle rounded-control flex items-center justify-between px-2 text-[10px] text-foreground-muted hover:border-border-strong hover:text-foreground transition-colors cursor-pointer"
                        >
                          <span>Disponível</span>
                          <Plus className="w-3 h-3" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Modal de Detalhes do Agendamento via Radix Dialog */}
      {(() => {
        const ag = detalheAgendamento;
        if (!ag) return null;
        const aluno = alunos.find((a) => a.id === ag.alunoId);
        const consultor = consultores.find((c) => c.id === ag.consultorId);
        const statusInfo = getStatusMeta(ag.status, ag.tipo);
        const tipoInfo = getTipoSessaoMeta(ag.tipo);
        const [anoStr, mesStr, diaStr] = ag.data.split('-');

        return (
          <Dialog
            open={!!detalheAgendamento}
            onOpenChange={(open) => !open && setDetalheAgendamento(null)}
            title={aluno?.nome || 'Empreendedor'}
            description={`${aluno?.negocio || 'Negócio'}${aluno?.ramo ? ` · ${aluno.ramo}` : ''}`}
            maxWidth="md"
            footer={
              <Button variant="outline" size="sm" onClick={() => setDetalheAgendamento(null)}>
                Fechar
              </Button>
            }
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant={tipoInfo.variant}>{tipoInfo.label}</Badge>
                <Badge variant={statusInfo.variant} dot>{statusInfo.label}</Badge>
              </div>

              <div className="space-y-2.5 text-xs bg-subtle/50 p-3.5 rounded-card border border-border-subtle">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-foreground-muted flex items-center gap-1.5">
                    <CalendarIcon className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Data
                  </span>
                  <span className="font-medium text-foreground tabular-nums">
                    {diaStr}/{mesStr}/{anoStr}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-foreground-muted flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Horário
                  </span>
                  <span className="font-mono font-medium text-foreground tabular-nums">
                    {ag.horarioInicio} às {ag.horarioFim}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-foreground-muted flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Sala
                  </span>
                  <span className="font-medium text-foreground truncate">{ag.sala}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-foreground-muted flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Consultor(a)
                  </span>
                  <span className="font-medium text-foreground truncate">{consultor?.nome}</span>
                </div>

                {aluno?.negocio && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-foreground-muted flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Empreendimento
                    </span>
                    <span className="font-medium text-foreground truncate">{aluno.negocio}</span>
                  </div>
                )}
              </div>

              {aluno?.whatsapp && (
                <div className="flex items-center justify-between p-3 rounded-card border border-border-subtle bg-surface">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Phone className="w-4 h-4 text-success-dot shrink-0" strokeWidth={1.75} />
                    <div className="min-w-0">
                      <div className="text-[10px] text-foreground-muted">WhatsApp</div>
                      <div className="text-xs font-mono font-medium text-foreground tabular-nums truncate">
                        {aluno.whatsapp}
                      </div>
                    </div>
                  </div>
                  <a
                    href={`https://wa.me/55${aluno.whatsapp.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent-soft-text hover:underline shrink-0"
                  >
                    Abrir
                    <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
                  </a>
                </div>
              )}

              {(ag.status === 'agendado' || ag.status === 'confirmado') && (
                <div className="space-y-2 pt-1">
                  <div className="text-xs font-medium text-foreground-secondary">Ações de Operação</div>
                  <div className="grid grid-cols-2 gap-2">
                    {ag.status === 'agendado' && (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => {
                          onMarcarPresenca(ag.id, 'confirmado');
                          setDetalheAgendamento(null);
                        }}
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Confirmar
                      </Button>
                    )}

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        onMarcarPresenca(ag.id, 'realizado');
                        setDetalheAgendamento(null);
                      }}
                    >
                      <CheckCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Marcar Presente
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        onMarcarPresenca(ag.id, 'cancelado_menos_24h');
                        setDetalheAgendamento(null);
                      }}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Cancelou &lt;24h
                    </Button>

                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        onMarcarPresenca(ag.id, 'falta_injustificada');
                        setDetalheAgendamento(null);
                      }}
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Falta
                    </Button>

                    <Button
                      variant="secondary"
                      size="sm"
                      className="col-span-2"
                      onClick={() => {
                        setDetalheAgendamento(null);
                        onReagendar(ag.id, ag.data);
                      }}
                    >
                      <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Reagendar Atendimento
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Dialog>
        );
      })()}
    </div>
  );
};
