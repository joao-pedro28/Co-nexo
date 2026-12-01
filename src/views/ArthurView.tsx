import React, { useState, useEffect, useMemo } from 'react';
import { useApp, normalizeConsultorId } from '../context/AppContext';
import { formatarDataAgenda, calcularPrazoCancelamento } from '../utils/dateUtils';
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  Dialog, EmptyState, Input, Label, PageHeader, Select, StatCard, Textarea
} from '../components/ui';
import { cn } from '../lib/utils';
import {
  Calendar as CalendarIcon, Clock, CheckCircle2, MessageCircle,
  BookOpen, Send, MapPin, FileCheck, ExternalLink, Check,
  RefreshCw, XCircle, AlertTriangle, FileText, Download,
  DollarSign, Calculator, TrendingUp, ShieldCheck, Copy
} from 'lucide-react';
import { toast } from 'sonner';

interface DiaAgenda {
  data: string;
  diaSemana: string;
  diaNum: string;
  mesAbrev: string;
  mesChave: string;
  slots: string[];
}

const MESES_CONFIG = [
  { chave: '2026-10', nome: 'Outubro 2026' },
  { chave: '2026-11', nome: 'Novembro 2026' },
  { chave: '2026-12', nome: 'Dezembro 2026' },
  { chave: '2027-01', nome: 'Janeiro 2027' },
];

const DIAS_DISPONIVEIS: DiaAgenda[] = [
  { data: '2026-10-20', diaSemana: 'Ter', diaNum: '20', mesAbrev: 'Out', mesChave: '2026-10', slots: ['09:00 às 11:00', '14:00 às 16:00', '16:00 às 18:00'] },
  { data: '2026-10-22', diaSemana: 'Qui', diaNum: '22', mesAbrev: 'Out', mesChave: '2026-10', slots: ['14:00 às 16:00', '16:00 às 18:00'] },
  { data: '2026-10-27', diaSemana: 'Ter', diaNum: '27', mesAbrev: 'Out', mesChave: '2026-10', slots: ['09:00 às 11:00', '14:00 às 16:00'] },
  { data: '2026-11-03', diaSemana: 'Ter', diaNum: '03', mesAbrev: 'Nov', mesChave: '2026-11', slots: ['09:00 às 11:00', '14:00 às 16:00', '16:00 às 18:00'] },
  { data: '2026-11-05', diaSemana: 'Qui', diaNum: '05', mesAbrev: 'Nov', mesChave: '2026-11', slots: ['14:00 às 16:00', '16:00 às 18:00'] },
  { data: '2026-11-10', diaSemana: 'Ter', diaNum: '10', mesAbrev: 'Nov', mesChave: '2026-11', slots: ['09:00 às 11:00', '14:00 às 16:00'] },
  { data: '2026-11-17', diaSemana: 'Ter', diaNum: '17', mesAbrev: 'Nov', mesChave: '2026-11', slots: ['09:00 às 11:00', '14:00 às 16:00'] },
  { data: '2026-11-24', diaSemana: 'Ter', diaNum: '24', mesAbrev: 'Nov', mesChave: '2026-11', slots: ['09:00 às 11:00', '14:00 às 16:00', '16:00 às 18:00'] },
  { data: '2026-12-01', diaSemana: 'Ter', diaNum: '01', mesAbrev: 'Dez', mesChave: '2026-12', slots: ['09:00 às 11:00', '14:00 às 16:00'] },
  { data: '2026-12-08', diaSemana: 'Ter', diaNum: '08', mesAbrev: 'Dez', mesChave: '2026-12', slots: ['09:00 às 11:00', '14:00 às 16:00'] },
  { data: '2026-12-15', diaSemana: 'Ter', diaNum: '15', mesAbrev: 'Dez', mesChave: '2026-12', slots: ['09:00 às 11:00', '14:00 às 16:00'] },
  { data: '2027-01-12', diaSemana: 'Ter', diaNum: '12', mesAbrev: 'Jan', mesChave: '2027-01', slots: ['09:00 às 11:00', '14:00 às 16:00'] },
  { data: '2027-01-19', diaSemana: 'Ter', diaNum: '19', mesAbrev: 'Jan', mesChave: '2027-01', slots: ['09:00 às 11:00', '14:00 às 16:00'] },
];

export const ArthurView: React.FC = () => {
  const {
    currentUser, bloqueios,
    alunos, agendamentos, duvidas, materiais, diarios,
    marcarPresenca, agendarSessao, reagendarSessao, cancelarSessao,
    enviarDuvida, consultores, activeTab, setActiveTab,
  } = useApp();

  // Resolução dinâmica do aluno pelo e-mail do usuário autenticado (com fallback para a1)
  const alunoAtivo =
    (currentUser?.email
      ? alunos.find((a) => a.email.toLowerCase() === currentUser.email.toLowerCase())
      : undefined) ||
    alunos.find((a) => a.id === 'a1') ||
    alunos[0];

  const proximoAgendamento = agendamentos.find(
    (ag) => ag.alunoId === alunoAtivo.id && (ag.status === 'agendado' || ag.status === 'confirmado')
  );
  const consultora = consultores.find((c) => c.id === proximoAgendamento?.consultorId) || consultores[0];
  const meusDiarios = diarios.filter((d) => d.alunoId === alunoAtivo.id);
  const minhasDuvidas = duvidas.filter((d) => d.alunoId === alunoAtivo.id);
  const materiaisDoAluno = materiais.filter(
    (mat) => !mat.destinatarioAlunoId || mat.destinatarioAlunoId === 'todos' || mat.destinatarioAlunoId === alunoAtivo.id
  );

  const LIMITE_CANCELAMENTOS = 2;
  const cancelamentosRealizados = alunoAtivo.totalCancelamentos || 0;
  const atingiuLimiteCancelamento = cancelamentosRealizados >= LIMITE_CANCELAMENTOS;

  // Filtrar apenas datas futuras (>= hojeISO)
  const hojeISO = new Date().toISOString().split('T')[0];
  const diasFuturos = useMemo(
    () => DIAS_DISPONIVEIS.filter((d) => d.data >= hojeISO),
    [hojeISO]
  );
  const mesesDisponiveis = useMemo(
    () => MESES_CONFIG.filter((m) => diasFuturos.some((d) => d.mesChave === m.chave)),
    [diasFuturos]
  );

  const mesInicial = mesesDisponiveis[0]?.chave || MESES_CONFIG[MESES_CONFIG.length - 1].chave;
  const dataInicial = diasFuturos.find((d) => d.mesChave === mesInicial)?.data || diasFuturos[0]?.data || '';

  // Novo agendamento
  const [mesSelecionado, setMesSelecionado] = useState(mesInicial);
  const diasDoMesAtual = diasFuturos.filter((d) => d.mesChave === mesSelecionado);
  const [dataSelecionada, setDataSelecionada] = useState(dataInicial);
  const [slotSelecionado, setSlotSelecionado] = useState('');

  // Reagendamento
  const [showModalReagendar, setShowModalReagendar] = useState(false);
  const [mesReagendamento, setMesReagendamento] = useState(mesInicial);
  const diasDoMesReag = diasFuturos.filter((d) => d.mesChave === mesReagendamento);
  const [novaDataReagendamento, setNovaDataReagendamento] = useState(dataInicial);
  const [novoSlotReagendamento, setNovoSlotReagendamento] = useState('');

  // Checa se um slot está indisponível por bloqueio (geral ou c1) ou conflito de agendamento
  const getMotivoIndisponibilidadeSlot = (data: string, slot: string, ignoreAgId?: string): string | null => {
    const bloqueado = bloqueios.some(
      (b) =>
        b.ativo !== false &&
        (!b.consultorId || b.consultorId === 'todos' || normalizeConsultorId(b.consultorId) === 'c1') &&
        data >= b.dataInicio &&
        data <= b.dataFim
    );
    if (bloqueado) return 'Bloqueado';

    const [hInicio, hFim] = slot.split(' às ').map((s) => s.trim());
    const ocupado = agendamentos.some(
      (ag) =>
        ag.id !== ignoreAgId &&
        normalizeConsultorId(ag.consultorId) === 'c1' &&
        ag.data === data &&
        ag.status !== 'reagendado' &&
        ag.status !== 'cancelado' &&
        ag.status !== 'cancelado_menos_24h' &&
        hInicio < ag.horarioFim &&
        hFim > ag.horarioInicio
    );
    if (ocupado) return 'Ocupado';

    return null;
  };

  const isDiaBloqueado = (data: string): boolean =>
    bloqueios.some(
      (b) =>
        b.ativo !== false &&
        (!b.consultorId || b.consultorId === 'todos' || normalizeConsultorId(b.consultorId) === 'c1') &&
        data >= b.dataInicio &&
        data <= b.dataFim
    );

  // Cancelamento
  const [showModalCancelar, setShowModalCancelar] = useState(false);
  const [motivoCancelamento, setMotivoCancelamento] = useState('');

  // Dúvidas e Tarefas (persistidas por aluno em localStorage)
  const [novaPergunta, setNovaPergunta] = useState('');
  const tarefasStorageKey = `conex_hub_tarefas_${alunoAtivo.id}`;
  const [tarefasFeitas, setTarefasFeitas] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(`conex_hub_tarefas_${alunoAtivo.id}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(tarefasStorageKey);
      setTarefasFeitas(saved ? JSON.parse(saved) : {});
    } catch {
      setTarefasFeitas({});
    }
  }, [tarefasStorageKey]);

  const toggleTarefa = (diarioId: string) => {
    setTarefasFeitas((prev) => {
      const next = { ...prev, [diarioId]: !prev[diarioId] };
      try {
        localStorage.setItem(tarefasStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  // Calculadora de Precificação (sanitizada contra negativos e margem >= 95%)
  const [custoInsumos, setCustoInsumos] = useState<number>(9.5);
  const [custoEmbalagem, setCustoEmbalagem] = useState<number>(1.8);
  const [custoFixoUnit, setCustoFixoUnit] = useState<number>(2.2);
  const [margemDesejada, setMargemDesejada] = useState<number>(35);
  const [avisoMargem, setAvisoMargem] = useState<string | null>(null);

  const margemSegura = Math.min(95, Math.max(0, margemDesejada));
  const custoTotalUnit = Math.max(0, custoInsumos) + Math.max(0, custoEmbalagem) + Math.max(0, custoFixoUnit);
  const precoSugerido = custoTotalUnit / (1 - margemSegura / 100);
  const lucroLiquidoUnit = precoSugerido - custoTotalUnit;

  // Mini Fluxo de Caixa Diário
  const [vendasPix, setVendasPix] = useState<number>(198);
  const [vendasDinheiro, setVendasDinheiro] = useState<number>(110);
  const [vendasCartao, setVendasCartao] = useState<number>(132);
  const [saidaMercado, setSaidaMercado] = useState<number>(145);
  const [saidaGas, setSaidaGas] = useState<number>(40);
  const [saidaMoto, setSaidaMoto] = useState<number>(35);

  const totalEntradas = Math.max(0, vendasPix) + Math.max(0, vendasDinheiro) + Math.max(0, vendasCartao);
  const totalSaidas = Math.max(0, saidaMercado) + Math.max(0, saidaGas) + Math.max(0, saidaMoto);
  const saldoDia = totalEntradas - totalSaidas;

  const handleMudarMes = (chave: string) => {
    setMesSelecionado(chave);
    const dias = diasFuturos.filter((d) => d.mesChave === chave);
    if (dias.length > 0) {
      setDataSelecionada(dias[0].data);
      setSlotSelecionado('');
    }
  };

  const handleMudarMesReag = (chave: string) => {
    setMesReagendamento(chave);
    const dias = diasFuturos.filter((d) => d.mesChave === chave);
    if (dias.length > 0) {
      setNovaDataReagendamento(dias[0].data);
      setNovoSlotReagendamento('');
    }
  };

  const handleConfirmarNovoAgendamento = () => {
    if (!dataSelecionada || !slotSelecionado) return;
    const [hInicio, hFim] = slotSelecionado.split(' às ');
    const res = agendarSessao({
      alunoId: alunoAtivo.id,
      consultorId: 'c1',
      tipo: 'mentoria_2h',
      data: dataSelecionada,
      horarioInicio: hInicio.trim(),
      horarioFim: hFim.trim(),
      sala: 'Sala 204 - Bloco Empreendedorismo',
      observacoes: `Agendado pelo mentorado (${alunoAtivo.nome}) no Portal Co.Nexo.`,
    });
    if (res.success) {
      setSlotSelecionado('');
      const info = formatarDataAgenda(dataSelecionada);
      toast.success(`Sessão agendada para ${info.textoCurto} às ${hInicio.trim()}.`);
    } else {
      toast.error(res.message);
    }
  };

  const handleConfirmarPresenca = () => {
    if (!proximoAgendamento) return;
    marcarPresenca(proximoAgendamento.id, 'confirmado');
  };

  const handleExecutarReagendamento = () => {
    if (!proximoAgendamento || !novaDataReagendamento || !novoSlotReagendamento) return;
    const [hInicio, hFim] = novoSlotReagendamento.split(' às ');
    const res = reagendarSessao(proximoAgendamento.id, novaDataReagendamento, hInicio.trim(), hFim.trim());
    if (res.success) {
      setShowModalReagendar(false);
      setNovoSlotReagendamento('');
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  };

  const handleExecutarCancelamento = () => {
    if (!proximoAgendamento) return;
    if (atingiuLimiteCancelamento) {
      toast.error('Limite de 2 cancelamentos atingido no programa Co.Nexo.');
      return;
    }
    const prazo = calcularPrazoCancelamento(proximoAgendamento.data, proximoAgendamento.horarioInicio);
    const res = cancelarSessao(proximoAgendamento.id, motivoCancelamento || undefined, prazo.foraDoPrazo);
    setShowModalCancelar(false);
    setMotivoCancelamento('');
    if (res.menos24h) toast.warning(res.message);
    else toast.success(res.message);
  };

  const handleEnviarDuvida = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaPergunta.trim()) return;
    enviarDuvida(novaPergunta.trim(), alunoAtivo.id, 'c1');
    setNovaPergunta('');
  };

  const diaSelObj = diasDoMesAtual.find((d) => d.data === dataSelecionada);
  const diaReagObj = diasDoMesReag.find((d) => d.data === novaDataReagendamento);
  const prazoCancel = proximoAgendamento
    ? calcularPrazoCancelamento(proximoAgendamento.data, proximoAgendamento.horarioInicio)
    : null;

  const tabs = [
    { id: 'proximo', label: 'Agendamento', icon: <CalendarIcon className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'diario', label: 'Minhas Tarefas & PDF', icon: <FileCheck className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'ferramentas', label: 'Ferramentas Práticas', icon: <DollarSign className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'duvidas', label: 'Dúvidas', icon: <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'materiais', label: 'Materiais', icon: <BookOpen className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  ];

  const tabAtiva = activeTab || 'proximo';

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        eyebrow={`Portal do Empreendedor · ${alunoAtivo.negocio} · ${alunoAtivo.trilha || 'Trilha Co.Nexo'}`}
        title={`Olá, ${alunoAtivo.nome.split(' ')[0]}`}
        description="Acompanhe seus encontros de mentoria, tarefas do diário de bordo, simuladores financeiros e materiais."
      />

      {/* KPIs do Empreendedor */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Progresso na Trilha"
          value={`${alunoAtivo.encontrosRealizados}/6`}
          meta={alunoAtivo.statusPrograma}
          tone="accent"
          icon={<TrendingUp className="w-4 h-4" strokeWidth={1.75} />}
        />
        <StatCard
          label="Assiduidade (Faltas)"
          value={`${alunoAtivo.totalFaltas}/2`}
          meta={`Reagendamentos: ${alunoAtivo.totalReagendamentos}/3`}
          tone={alunoAtivo.totalFaltas >= 2 ? 'danger' : alunoAtivo.totalFaltas === 1 ? 'warning' : 'success'}
          icon={<ShieldCheck className="w-4 h-4" strokeWidth={1.75} />}
        />
        <StatCard
          label="Situação MEI"
          value={alunoAtivo.statusMei === 'MEI Aberto e Ativo' ? 'Ativo' : 'Em Evolução'}
          meta={alunoAtivo.statusMei}
          tone={alunoAtivo.statusMei === 'MEI Aberto e Ativo' ? 'success' : 'neutral'}
          icon={<CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />}
        />
        <StatCard
          label="Materiais Disponíveis"
          value={materiaisDoAluno.length}
          meta={`${meusDiarios.length} registro(s) no diário`}
          tone="neutral"
          icon={<BookOpen className="w-4 h-4" strokeWidth={1.75} />}
        />
      </div>

      {/* Abas */}
      <div className="border-b border-border-subtle flex items-center gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const active = tabAtiva === t.id;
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

      {/* ABA 1: AGENDAMENTO */}
      {(tabAtiva === 'proximo' || tabAtiva === 'agendamento') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-5 h-fit">
            <CardHeader>
              <div>
                <CardTitle>Próximo Encontro Agendado</CardTitle>
                <CardDescription>Confirme sua presença ou gerencie reagendamento.</CardDescription>
              </div>
              {proximoAgendamento && (
                <Badge variant={proximoAgendamento.status === 'confirmado' ? 'success' : 'warning'} dot>
                  {proximoAgendamento.status === 'confirmado' ? 'Confirmado' : 'Pendente'}
                </Badge>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {proximoAgendamento ? (
                <>
                  <div className="p-3.5 rounded-card bg-subtle/50 border border-border-subtle space-y-2 text-xs tabular-nums">
                    <div className="flex items-start justify-between gap-4">
                      <span className="text-foreground-muted flex items-center gap-1.5 shrink-0">
                        <CalendarIcon className="w-3.5 h-3.5" strokeWidth={1.75} /> Data
                      </span>
                      <span className="font-medium text-foreground text-right">
                        {formatarDataAgenda(proximoAgendamento.data).textoCompleto}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-foreground-muted flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.75} /> Horário
                      </span>
                      <span className="font-mono font-medium text-foreground">
                        {proximoAgendamento.horarioInicio} às {proximoAgendamento.horarioFim}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-foreground-muted flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} /> Local
                      </span>
                      <span className="font-medium text-foreground truncate">{proximoAgendamento.sala}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-foreground-muted">Mentora</span>
                      <span className="font-medium text-foreground">{consultora?.nome}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {proximoAgendamento.status !== 'confirmado' && (
                      <Button variant="primary" size="sm" className="w-full" onClick={handleConfirmarPresenca}>
                        <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Confirmar Presença
                      </Button>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" size="sm" onClick={() => setShowModalReagendar(true)}>
                        <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Reagendar
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={atingiuLimiteCancelamento}
                        onClick={() => setShowModalCancelar(true)}
                      >
                        <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Cancelar
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <EmptyState
                  title="Nenhum encontro agendado"
                  description="Escolha uma data e horário disponível ao lado para marcar sua próxima mentoria."
                />
              )}
            </CardContent>
          </Card>

          {/* Seletor de Novo Agendamento */}
          <Card className="lg:col-span-7">
            <CardHeader className="flex-col sm:flex-row sm:items-center">
              <div>
                <CardTitle>Agendar Nova Sessão de Mentoria</CardTitle>
                <CardDescription>Selecione mês, dia disponível e horário com sua consultora.</CardDescription>
              </div>
              <div className="w-full sm:w-44 shrink-0">
                <Select value={mesSelecionado} onChange={(e) => handleMudarMes(e.target.value)} className="h-8">
                  {mesesDisponiveis.map((m) => (
                    <option key={m.chave} value={m.chave}>{m.nome}</option>
                  ))}
                </Select>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Dias disponíveis</Label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 tabular-nums">
                  {diasDoMesAtual.map((d) => {
                    const selected = dataSelecionada === d.data;
                    const bloqueado = isDiaBloqueado(d.data);
                    return (
                      <button
                        key={d.data}
                        type="button"
                        onClick={() => {
                          setDataSelecionada(d.data);
                          setSlotSelecionado('');
                        }}
                        className={cn(
                          'p-2.5 rounded-control border text-center transition-colors cursor-pointer',
                          selected
                            ? 'border-accent bg-accent text-accent-foreground'
                            : bloqueado
                            ? 'border-border-subtle bg-subtle/60 text-foreground-muted opacity-60'
                            : 'border-border-subtle bg-surface hover:border-border-strong'
                        )}
                        title={bloqueado ? 'Data com bloqueio na agenda' : undefined}
                      >
                        <div className="text-[10px] uppercase opacity-80">{d.diaSemana}</div>
                        <div className="text-base font-semibold">{d.diaNum}</div>
                        <div className="text-[10px] opacity-80">{bloqueado ? 'Bloq.' : d.mesAbrev}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {diaSelObj && (
                <div>
                  <Label>Horários disponíveis</Label>
                  <div className="flex flex-wrap gap-2 tabular-nums">
                    {diaSelObj.slots.map((slot) => {
                      const motivoIndisp = getMotivoIndisponibilidadeSlot(diaSelObj.data, slot);
                      const indisp = motivoIndisp !== null;
                      return (
                        <Button
                          key={slot}
                          variant={slotSelecionado === slot && !indisp ? 'primary' : 'outline'}
                          size="sm"
                          disabled={indisp}
                          title={indisp ? `Horário indisponível (${motivoIndisp})` : undefined}
                          onClick={() => setSlotSelecionado(slot)}
                        >
                          <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                          {slot} {indisp ? `(${motivoIndisp})` : ''}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-border-subtle flex justify-end">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!slotSelecionado}
                  onClick={handleConfirmarNovoAgendamento}
                >
                  Confirmar Agendamento
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 2: TAREFAS & PDF */}
      {tabAtiva === 'diario' && (
        <div className="space-y-4">
          {alunoAtivo.diagnosticoPdf && (
            <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-control bg-accent-soft text-accent-soft-text border border-accent-soft-border shrink-0">
                  <FileText className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground truncate">{alunoAtivo.diagnosticoPdf.nome}</div>
                  <div className="text-xs text-foreground-muted">
                    Diagnóstico Inicial · Anexado em {alunoAtivo.diagnosticoPdf.dataUpload}
                  </div>
                </div>
              </div>
              <a
                href={alunoAtivo.diagnosticoPdf.url}
                download={alunoAtivo.diagnosticoPdf.nome}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-control bg-accent text-accent-foreground text-xs font-medium hover:bg-accent-hover shrink-0"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                Baixar PDF
              </a>
            </Card>
          )}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Meu Diário de Bordo &amp; Tarefas ({meusDiarios.length})</CardTitle>
                <CardDescription>Marque suas tarefas práticas conforme concluir cada etapa.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {meusDiarios.length === 0 ? (
                <EmptyState title="Nenhum registro disponível ainda" description="Após sua primeira mentoria, as orientações e tarefas aparecerão aqui." />
              ) : (
                meusDiarios.map((d) => {
                  const concluida = !!tarefasFeitas[d.id];
                  return (
                    <div key={d.id} className="p-4 rounded-card border border-border-subtle bg-subtle/30 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="accent">
                          {d.numeroEncontro === 0 ? 'Triagem' : `Encontro ${d.numeroEncontro}`}
                        </Badge>
                        <span className="font-mono text-[11px] text-foreground-muted tabular-nums">{d.data}</span>
                      </div>
                      <p className="text-foreground leading-relaxed">{d.diagnosticoResumo}</p>
                      {d.orientacoesPrestadas && (
                        <p className="text-foreground-secondary leading-relaxed">{d.orientacoesPrestadas}</p>
                      )}
                      {d.tarefaProximoEncontro && (
                        <label className="flex items-start gap-2.5 p-3 rounded-control bg-surface border border-border-subtle cursor-pointer">
                          <input
                            type="checkbox"
                            checked={concluida}
                            onChange={() => toggleTarefa(d.id)}
                            className="mt-0.5 accent-accent"
                          />
                          <span className={cn(concluida && 'line-through text-foreground-muted')}>
                            <strong className="text-foreground block">Tarefa combinada:</strong>
                            {d.tarefaProximoEncontro}
                          </span>
                        </label>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 3: FERRAMENTAS PRÁTICAS */}
      {tabAtiva === 'ferramentas' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Calculadora de Precificação</CardTitle>
                <CardDescription>Defina preço de venda e margem líquida por unidade.</CardDescription>
              </div>
              <Calculator className="w-4 h-4 text-foreground-muted" strokeWidth={1.75} />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Custo de Insumos (R$)</Label>
                  <Input type="number" min={0} step="0.1" value={custoInsumos} onChange={(e) => setCustoInsumos(Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Embalagem (R$)</Label>
                  <Input type="number" min={0} step="0.1" value={custoEmbalagem} onChange={(e) => setCustoEmbalagem(Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Custo Fixo Rateado (R$)</Label>
                  <Input type="number" min={0} step="0.1" value={custoFixoUnit} onChange={(e) => setCustoFixoUnit(Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Margem Desejada (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={95}
                    value={margemDesejada}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (Number.isNaN(raw)) {
                        setMargemDesejada(0);
                        setAvisoMargem(null);
                        return;
                      }
                      if (raw < 0 || raw > 95) {
                        setAvisoMargem('A margem deve ficar entre 0% e 95%. Valor ajustado automaticamente.');
                        setMargemDesejada(Math.min(95, Math.max(0, raw)));
                      } else {
                        setAvisoMargem(null);
                        setMargemDesejada(raw);
                      }
                    }}
                    className="tabular-nums"
                  />
                </div>
              </div>
              {avisoMargem && (
                <div className="p-2.5 rounded-control bg-warning-bg border border-warning-border text-[11px] text-warning-text flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{avisoMargem}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-border-subtle tabular-nums">
                <div className="p-3 rounded-control bg-subtle/50 border border-border-subtle">
                  <div className="text-[11px] text-foreground-muted">Custo Total</div>
                  <div className="text-sm font-semibold text-foreground mt-0.5">R$ {custoTotalUnit.toFixed(2)}</div>
                </div>
                <div className="p-3 rounded-control bg-accent-soft border border-accent-soft-border">
                  <div className="text-[11px] text-accent-soft-text">Preço Sugerido</div>
                  <div className="text-sm font-semibold text-accent-soft-text mt-0.5">R$ {precoSugerido.toFixed(2)}</div>
                </div>
                <div className="p-3 rounded-control bg-success-bg border border-success-border">
                  <div className="text-[11px] text-success-text">Lucro Unitário</div>
                  <div className="text-sm font-semibold text-success-text mt-0.5">R$ {lucroLiquidoUnit.toFixed(2)}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Fluxo de Caixa Diário</CardTitle>
                <CardDescription>Acompanhe entradas, saídas e saldo líquido do dia.</CardDescription>
              </div>
              <DollarSign className="w-4 h-4 text-foreground-muted" strokeWidth={1.75} />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <Label>Pix (R$)</Label>
                  <Input type="number" min={0} value={vendasPix} onChange={(e) => setVendasPix(Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Dinheiro (R$)</Label>
                  <Input type="number" min={0} value={vendasDinheiro} onChange={(e) => setVendasDinheiro(Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Cartão (R$)</Label>
                  <Input type="number" min={0} value={vendasCartao} onChange={(e) => setVendasCartao(Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Insumos (R$)</Label>
                  <Input type="number" min={0} value={saidaMercado} onChange={(e) => setSaidaMercado(Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Gás / Energia</Label>
                  <Input type="number" min={0} value={saidaGas} onChange={(e) => setSaidaGas(Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Entregas (R$)</Label>
                  <Input type="number" min={0} value={saidaMoto} onChange={(e) => setSaidaMoto(Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-border-subtle tabular-nums">
                <div className="p-3 rounded-control bg-subtle/50 border border-border-subtle">
                  <div className="text-[11px] text-foreground-muted">Entradas</div>
                  <div className="text-sm font-semibold text-foreground mt-0.5">R$ {totalEntradas.toFixed(2)}</div>
                </div>
                <div className="p-3 rounded-control bg-subtle/50 border border-border-subtle">
                  <div className="text-[11px] text-foreground-muted">Saídas</div>
                  <div className="text-sm font-semibold text-foreground mt-0.5">R$ {totalSaidas.toFixed(2)}</div>
                </div>
                <div className={cn('p-3 rounded-control border', saldoDia >= 0 ? 'bg-success-bg border-success-border' : 'bg-danger-bg border-danger-border')}>
                  <div className={cn('text-[11px]', saldoDia >= 0 ? 'text-success-text' : 'text-danger-text')}>Saldo do Dia</div>
                  <div className={cn('text-sm font-semibold mt-0.5', saldoDia >= 0 ? 'text-success-text' : 'text-danger-text')}>
                    R$ {saldoDia.toFixed(2)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 4: DÚVIDAS */}
      {tabAtiva === 'duvidas' && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Enviar Nova Dúvida para a Consultora</CardTitle>
                <CardDescription>Tire dúvidas rápidas sobre sua tarefa ou operação do negócio.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleEnviarDuvida} className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={novaPergunta}
                  onChange={(e) => setNovaPergunta(e.target.value)}
                  placeholder="Escreva sua dúvida para a mentora..."
                  className="flex-1"
                />
                <Button type="submit" variant="primary" size="md">
                  <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Enviar Dúvida
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Histórico de Dúvidas ({minhasDuvidas.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {minhasDuvidas.length === 0 ? (
                <EmptyState title="Nenhuma dúvida enviada ainda" description="Use o formulário acima sempre que precisar de orientação." />
              ) : (
                minhasDuvidas.map((d) => (
                  <div key={d.id} className="p-4 rounded-card border border-border-subtle bg-subtle/30 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-foreground-muted tabular-nums">{d.criadaEm}</span>
                      <Badge variant={d.status === 'respondida' ? 'success' : 'warning'} dot>
                        {d.status === 'respondida' ? 'Respondida' : 'Aguardando'}
                      </Badge>
                    </div>
                    <p className="font-medium text-foreground">{d.pergunta}</p>
                    {d.resposta && (
                      <div className="p-3 rounded-control bg-surface border border-border-subtle text-foreground-secondary">
                        <strong className="text-foreground">Orientação da Mentora:</strong> {d.resposta}
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 5: MATERIAIS */}
      {tabAtiva === 'materiais' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Materiais de Apoio ({materiaisDoAluno.length})</CardTitle>
              <CardDescription>Recursos selecionados pela equipe Co.Nexo SENAC SAJ.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {materiaisDoAluno.length === 0 ? (
              <EmptyState title="Nenhum material disponível" description="Novos guias e planilhas aparecerão aqui assim que publicados." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {materiaisDoAluno.map((m) => (
                  <div key={m.id} className="p-4 rounded-card border border-border-subtle bg-subtle/30 flex flex-col justify-between gap-3">
                    <div>
                      <Badge variant="neutral">{m.categoria}</Badge>
                      <h4 className="text-sm font-semibold text-foreground mt-2">{m.titulo}</h4>
                      <p className="text-xs text-foreground-secondary mt-1">{m.descricao}</p>
                    </div>
                    <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-[11px] text-foreground-muted gap-2">
                      <span className="shrink-0">Por {m.adicionadoPor}</span>
                      {/^https?:\/\/|^www\./i.test(m.linkOuTexto.trim()) ? (
                        <a
                          href={/^https?:\/\//i.test(m.linkOuTexto.trim()) ? m.linkOuTexto.trim() : `https://${m.linkOuTexto.trim()}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent-soft-text hover:underline font-medium truncate max-w-[200px]"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" strokeWidth={1.75} />
                          <span className="truncate">{m.linkOuTexto}</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(m.linkOuTexto);
                            toast.success('Conteúdo copiado para a área de transferência!');
                          }}
                          className="inline-flex items-center gap-1 text-accent-soft-text hover:underline font-medium truncate max-w-[200px] cursor-pointer"
                          title="Clique para copiar"
                        >
                          <Copy className="w-3 h-3 shrink-0" strokeWidth={1.75} />
                          <span className="truncate">{m.linkOuTexto}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* MODAL REAGENDAR */}
      <Dialog
        open={showModalReagendar}
        onOpenChange={setShowModalReagendar}
        title="Reagendar Próximo Encontro"
        description={`Você já utilizou ${alunoAtivo.totalReagendamentos} de 3 reagendamentos permitidos no programa.`}
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowModalReagendar(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" disabled={!novoSlotReagendamento} onClick={handleExecutarReagendamento}>
              Confirmar Reagendamento
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <Label>Mês</Label>
            <Select value={mesReagendamento} onChange={(e) => handleMudarMesReag(e.target.value)}>
              {mesesDisponiveis.map((m) => (
                <option key={m.chave} value={m.chave}>{m.nome}</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 tabular-nums">
            {diasDoMesReag.map((d) => {
              const bloqueado = isDiaBloqueado(d.data);
              return (
                <button
                  key={d.data}
                  type="button"
                  onClick={() => {
                    setNovaDataReagendamento(d.data);
                    setNovoSlotReagendamento('');
                  }}
                  className={cn(
                    'p-2 rounded-control border text-center cursor-pointer transition-colors',
                    novaDataReagendamento === d.data
                      ? 'border-accent bg-accent text-accent-foreground'
                      : bloqueado
                      ? 'border-border-subtle bg-subtle/60 text-foreground-muted opacity-60'
                      : 'border-border-subtle bg-surface hover:border-border-strong'
                  )}
                  title={bloqueado ? 'Data com bloqueio na agenda' : undefined}
                >
                  <div className="text-[10px]">{d.diaSemana}</div>
                  <div className="text-sm font-semibold">{d.diaNum} {d.mesAbrev}</div>
                </button>
              );
            })}
          </div>
          {diaReagObj && (
            <div className="flex flex-wrap gap-2 tabular-nums">
              {diaReagObj.slots.map((s) => {
                const motivoIndisp = getMotivoIndisponibilidadeSlot(diaReagObj.data, s, proximoAgendamento?.id);
                const indisp = motivoIndisp !== null;
                return (
                  <Button
                    key={s}
                    variant={novoSlotReagendamento === s && !indisp ? 'primary' : 'outline'}
                    size="xs"
                    disabled={indisp}
                    title={indisp ? `Horário indisponível (${motivoIndisp})` : undefined}
                    onClick={() => setNovoSlotReagendamento(s)}
                  >
                    {s} {indisp ? `(${motivoIndisp})` : ''}
                  </Button>
                );
              })}
            </div>
          )}
        </div>
      </Dialog>

      {/* MODAL CANCELAR */}
      <Dialog
        open={showModalCancelar}
        onOpenChange={setShowModalCancelar}
        title="Cancelar Encontro Agendado"
        description={`Cancelamentos utilizados: ${cancelamentosRealizados}/${LIMITE_CANCELAMENTOS}.`}
        maxWidth="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowModalCancelar(false)}>Voltar</Button>
            <Button variant="danger" size="sm" onClick={handleExecutarCancelamento}>Confirmar Cancelamento</Button>
          </>
        }
      >
        <div className="space-y-3">
          {prazoCancel?.foraDoPrazo && (
            <div className="p-3 rounded-control bg-warning-bg border border-warning-border text-xs text-warning-text flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
              <span>
                Faltam menos de 24h para o encontro. O cancelamento tardio contabilizará 1 falta no programa.
              </span>
            </div>
          )}
          <div>
            <Label>Motivo (opcional)</Label>
            <Textarea
              value={motivoCancelamento}
              onChange={(e) => setMotivoCancelamento(e.target.value)}
              placeholder="Informe brevemente o motivo do cancelamento..."
            />
          </div>
        </div>
      </Dialog>
    </div>
  );
};
