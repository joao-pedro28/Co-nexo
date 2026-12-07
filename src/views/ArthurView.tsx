import React, { useState, useEffect, useMemo } from 'react';
import { useApp, normalizeConsultorId } from '../context/AppContext';
import { formatarDataAgenda, calcularPrazoCancelamento } from '../utils/dateUtils';
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  Dialog, EmptyState, Input, Label, PageHeader, Select, StatCard, Textarea
} from '../components/ui';
import { cn, formatarDataBR, formatarStatusAgendamento } from '../lib/utils';
import {
  Calendar as CalendarIcon, Clock, CheckCircle2, MessageCircle,
  BookOpen, Send, MapPin, FileCheck, ExternalLink, Check,
  RefreshCw, XCircle, AlertTriangle, FileText, Download,
  DollarSign, Calculator, TrendingUp, ShieldCheck, Copy, RotateCcw, Sparkles
} from 'lucide-react';
import { toast } from 'sonner';

interface DiaAgenda {
  data: string;
  diaSemana: string;
  diaNum: string;
  mesAbrev: string;
  mesChave: string;
  mesNome: string;
  slots: string[];
}

const MESES_NOMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const MESES_ABREV = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const DIAS_SEMANA_ABREV = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const gerarDiasDisponiveisDinamicos = (hojeISO: string, gradeAbertaAte: string, isTurnoNoite: boolean): DiaAgenda[] => {
  const slotsPadrao = isTurnoNoite
    ? ['18:00 às 20:00', '20:00 às 22:00']
    : ['13:00 às 15:00', '15:00 às 17:00'];

  const fimJanelaISO =
    gradeAbertaAte.toLowerCase().includes('abril') || gradeAbertaAte.includes('2º Trimestre')
      ? '2027-04-30'
      : '2027-01-31';

  const inicio = new Date(`${hojeISO}T12:00:00`);
  const fim = new Date(`${fimJanelaISO}T12:00:00`);

  // Garante pelo menos 45 dias à frente caso a data do sistema já tenha ultrapassado fimJanelaISO
  if (fim < inicio) {
    fim.setTime(inicio.getTime());
    fim.setDate(fim.getDate() + 45);
  }

  const lista: DiaAgenda[] = [];
  const cursor = new Date(inicio);

  while (cursor <= fim) {
    const dow = cursor.getDay();
    // Terças (2) e Quintas (4) — dias padrão de mentoria presencial SAJ
    if (dow === 2 || dow === 4) {
      const ano = cursor.getFullYear();
      const mes = cursor.getMonth();
      const dia = cursor.getDate();
      const mesStr = String(mes + 1).padStart(2, '0');
      const diaStr = String(dia).padStart(2, '0');
      const dataISO = `${ano}-${mesStr}-${diaStr}`;

      lista.push({
        data: dataISO,
        diaSemana: DIAS_SEMANA_ABREV[dow],
        diaNum: diaStr,
        mesAbrev: MESES_ABREV[mes],
        mesChave: `${ano}-${mesStr}`,
        mesNome: `${MESES_NOMES[mes]} ${ano}`,
        slots: slotsPadrao,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return lista;
};

interface CalcStorageState {
  custoInsumos: number;
  custoEmbalagem: number;
  custoFixoUnit: number;
  margemDesejada: number;
  vendasPix: number;
  vendasDinheiro: number;
  vendasCartao: number;
  saidaMercado: number;
  saidaGas: number;
  saidaMoto: number;
}

const DEFAULT_CALC_STATE: CalcStorageState = {
  custoInsumos: 0,
  custoEmbalagem: 0,
  custoFixoUnit: 0,
  margemDesejada: 35,
  vendasPix: 0,
  vendasDinheiro: 0,
  vendasCartao: 0,
  saidaMercado: 0,
  saidaGas: 0,
  saidaMoto: 0,
};

export const ArthurView: React.FC = () => {
  const {
    currentUser, bloqueios, gradeAbertaAte,
    alunos, agendamentos, duvidas, materiais, diarios,
    marcarPresenca, agendarSessao, reagendarSessao, cancelarSessao,
    alternarStatusTarefaDiario,
    enviarDuvida, consultores, activeTab, setActiveTab,
  } = useApp();

  // Resolução dinâmica do aluno pelo e-mail do usuário autenticado (com fallback para a1)
  const alunoAtivo =
    (currentUser?.email
      ? alunos.find((a) => a.email.toLowerCase() === currentUser.email.toLowerCase())
      : undefined) ||
    alunos.find((a) => a.id === 'a1') ||
    alunos[0];

  const hojeISO = new Date().toISOString().split('T')[0];

  const agendamentosDoAluno = agendamentos.filter((ag) => ag.alunoId === alunoAtivo.id);

  // Prioriza o próximo encontro futuro (ordenado por data/hora); só recorre a pendentes passados se não houver futuros
  const agendamentosAtivosAluno = agendamentosDoAluno
    .filter((ag) => ag.status === 'agendado' || ag.status === 'confirmado')
    .sort((a, b) => `${a.data}T${a.horarioInicio}`.localeCompare(`${b.data}T${b.horarioInicio}`));

  const proximoAgendamento =
    agendamentosAtivosAluno.find((ag) => ag.data >= hojeISO) || agendamentosAtivosAluno[0];
  const outrosAgendamentosFuturos = agendamentosAtivosAluno.filter(
    (ag) => ag.id !== proximoAgendamento?.id && ag.data >= hojeISO
  );

  // Resolve a consultora real vinculada à carteira do aluno (Aline c1 ou Laize c2)
  const consultorIdAluno = normalizeConsultorId(
    proximoAgendamento?.consultorId || agendamentosDoAluno[0]?.consultorId || 'c1'
  );
  const consultora = consultores.find((c) => normalizeConsultorId(c.id) === consultorIdAluno) || consultores[0];
  const isTurnoNoite = consultorIdAluno === 'c2';

  const meusDiarios = diarios.filter((d) => d.alunoId === alunoAtivo.id);
  const minhasDuvidas = duvidas.filter((d) => d.alunoId === alunoAtivo.id);
  const duvidasRespondidasCount = minhasDuvidas.filter((d) => d.status === 'respondida').length;

  const materiaisDoAluno = materiais.filter(
    (mat) => !mat.destinatarioAlunoId || mat.destinatarioAlunoId === 'todos' || mat.destinatarioAlunoId === alunoAtivo.id
  );
  const [filtroCategoriaMaterial, setFiltroCategoriaMaterial] = useState<string>('todas');
  const materiaisFiltrados = materiaisDoAluno.filter(
    (m) => filtroCategoriaMaterial === 'todas' || m.categoria === filtroCategoriaMaterial
  );

  const isDesligado = alunoAtivo.statusPrograma === 'Desligado' || alunoAtivo.totalFaltas >= 2 || alunoAtivo.totalReagendamentos >= 3;
  const isConcluido = alunoAtivo.statusPrograma === 'Concluído' || alunoAtivo.statusPrograma === 'MEI Formalizado';
  const bloqueioAgendamentoPorStatus = isDesligado || isConcluido;

  const LIMITE_CANCELAMENTOS = 2;
  const cancelamentosRealizados = alunoAtivo.totalCancelamentos || 0;
  const atingiuLimiteCancelamento = cancelamentosRealizados >= LIMITE_CANCELAMENTOS;

  // Datas dinâmicas sincronizadas com a janela aberta pelo Régis (gradeAbertaAte)
  const diasFuturos = useMemo(
    () => gerarDiasDisponiveisDinamicos(hojeISO, gradeAbertaAte, isTurnoNoite),
    [hojeISO, gradeAbertaAte, isTurnoNoite]
  );

  const mesesDisponiveis = useMemo(() => {
    const mapa = new Map<string, string>();
    diasFuturos.forEach((d) => {
      if (!mapa.has(d.mesChave)) mapa.set(d.mesChave, d.mesNome);
    });
    return Array.from(mapa.entries()).map(([chave, nome]) => ({ chave, nome }));
  }, [diasFuturos]);

  const mesInicial = mesesDisponiveis[0]?.chave || '';
  const dataInicial = diasFuturos.find((d) => d.mesChave === mesInicial)?.data || '';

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

  // Mantém seleção sincronizada quando a janela ou consultora mudar
  useEffect(() => {
    if (!mesesDisponiveis.some((m) => m.chave === mesSelecionado) && mesInicial) {
      setMesSelecionado(mesInicial);
      setDataSelecionada(dataInicial);
      setSlotSelecionado('');
    }
    if (!mesesDisponiveis.some((m) => m.chave === mesReagendamento) && mesInicial) {
      setMesReagendamento(mesInicial);
      setNovaDataReagendamento(dataInicial);
      setNovoSlotReagendamento('');
    }
  }, [mesesDisponiveis, mesInicial, dataInicial, mesSelecionado, mesReagendamento]);

  // Checa se um slot está indisponível por bloqueio (geral ou consultora do aluno) ou conflito
  const getMotivoIndisponibilidadeSlot = (data: string, slot: string, ignoreAgId?: string): string | null => {
    const bloqueado = bloqueios.some(
      (b) =>
        b.ativo !== false &&
        (!b.consultorId || b.consultorId === 'todos' || normalizeConsultorId(b.consultorId) === consultorIdAluno) &&
        data >= b.dataInicio &&
        data <= b.dataFim
    );
    if (bloqueado) return 'Bloqueado';

    const [hInicio, hFim] = slot.split(' às ').map((s) => s.trim());
    const ocupado = agendamentos.some(
      (ag) =>
        ag.id !== ignoreAgId &&
        normalizeConsultorId(ag.consultorId) === consultorIdAluno &&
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
        (!b.consultorId || b.consultorId === 'todos' || normalizeConsultorId(b.consultorId) === consultorIdAluno) &&
        data >= b.dataInicio &&
        data <= b.dataFim
    );

  // Cancelamento
  const [showModalCancelar, setShowModalCancelar] = useState(false);
  const [motivoCancelamento, setMotivoCancelamento] = useState('');

  // Dúvidas e respostas às mentoras
  const mentorasDisponiveis = useMemo(() => {
    const filtradas = consultores.filter((c) => c.id === 'c1' || c.id === 'c2');
    return filtradas.length > 0 ? filtradas : consultores;
  }, [consultores]);
  const [mentoraDestinoId, setMentoraDestinoId] = useState<string>(
    mentorasDisponiveis.some((m) => m.id === consultorIdAluno) ? consultorIdAluno : (mentorasDisponiveis[0]?.id || 'c1')
  );
  const [novaPergunta, setNovaPergunta] = useState('');
  const [respondendoDuvidaId, setRespondendoDuvidaId] = useState<string | null>(null);
  const [respostaParaMentora, setRespostaParaMentora] = useState<Record<string, string>>({});

  useEffect(() => {
    if (mentorasDisponiveis.some((m) => m.id === consultorIdAluno)) {
      setMentoraDestinoId(consultorIdAluno);
    }
  }, [consultorIdAluno, mentorasDisponiveis]);

  const mentoraDestino = mentorasDisponiveis.find((m) => m.id === mentoraDestinoId) || mentorasDisponiveis[0];

  // Calculadoras persistidas por aluno em localStorage
  const calcStorageKey = `conex_hub_calc_${alunoAtivo.id}`;
  const [calcState, setCalcState] = useState<CalcStorageState>(() => {
    try {
      const saved = localStorage.getItem(`conex_hub_calc_${alunoAtivo.id}`);
      return saved ? { ...DEFAULT_CALC_STATE, ...JSON.parse(saved) } : DEFAULT_CALC_STATE;
    } catch {
      return DEFAULT_CALC_STATE;
    }
  });
  const [avisoMargem, setAvisoMargem] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(calcStorageKey);
      setCalcState(saved ? { ...DEFAULT_CALC_STATE, ...JSON.parse(saved) } : DEFAULT_CALC_STATE);
    } catch {
      setCalcState(DEFAULT_CALC_STATE);
    }
  }, [calcStorageKey]);

  const updateCalcField = <K extends keyof CalcStorageState>(key: K, value: CalcStorageState[K]) => {
    setCalcState((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(calcStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const zerarPrecificacao = () => {
    setCalcState((prev) => {
      const next = { ...prev, custoInsumos: 0, custoEmbalagem: 0, custoFixoUnit: 0, margemDesejada: 35 };
      try { localStorage.setItem(calcStorageKey, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    setAvisoMargem(null);
    toast.success('Calculadora de precificação zerada.');
  };

  const zerarFluxoCaixa = () => {
    setCalcState((prev) => {
      const next = { ...prev, vendasPix: 0, vendasDinheiro: 0, vendasCartao: 0, saidaMercado: 0, saidaGas: 0, saidaMoto: 0 };
      try { localStorage.setItem(calcStorageKey, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    toast.success('Fluxo de caixa zerado.');
  };

  const margemSegura = Math.min(95, Math.max(0, calcState.margemDesejada));
  const custoTotalUnit = Math.max(0, calcState.custoInsumos) + Math.max(0, calcState.custoEmbalagem) + Math.max(0, calcState.custoFixoUnit);
  const precoSugerido = custoTotalUnit / (1 - margemSegura / 100);
  const lucroLiquidoUnit = precoSugerido - custoTotalUnit;

  const totalEntradas = Math.max(0, calcState.vendasPix) + Math.max(0, calcState.vendasDinheiro) + Math.max(0, calcState.vendasCartao);
  const totalSaidas = Math.max(0, calcState.saidaMercado) + Math.max(0, calcState.saidaGas) + Math.max(0, calcState.saidaMoto);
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
    if (!dataSelecionada || !slotSelecionado || bloqueioAgendamentoPorStatus) return;
    const [hInicio, hFim] = slotSelecionado.split(' às ');
    const res = agendarSessao({
      alunoId: alunoAtivo.id,
      consultorId: consultorIdAluno,
      tipo: 'mentoria_2h',
      data: dataSelecionada,
      horarioInicio: hInicio.trim(),
      horarioFim: hFim.trim(),
      sala: consultora?.salaPadrao || 'Sala 204 - Bloco Empreendedorismo',
      observacoes: `Agendado pelo mentorado (${alunoAtivo.nome}) no Portal Co.Nexo.`,
    });
    if (res.success) {
      setSlotSelecionado('');
      const info = formatarDataAgenda(dataSelecionada);
      toast.success(`Sessão agendada com ${consultora?.nome} para ${info.textoCurto} às ${hInicio.trim()}.`);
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
    const targetId = mentoraDestinoId || consultorIdAluno;
    const nomeMentora = mentorasDisponiveis.find((m) => m.id === targetId)?.nome || 'a mentora';
    enviarDuvida(novaPergunta.trim(), alunoAtivo.id, targetId);
    toast.success(`Dúvida enviada para ${nomeMentora}!`);
    setNovaPergunta('');
  };

  const handleResponderMentora = (duvidaId: string, consultorDestinoId: string, resumoOriginal: string) => {
    const txt = (respostaParaMentora[duvidaId] || '').trim();
    if (!txt) return;
    const consId = normalizeConsultorId(consultorDestinoId);
    const nomeMentora = consultores.find((c) => c.id === consId)?.nome || 'Mentora';
    const trecho = resumoOriginal.length > 60 ? `${resumoOriginal.slice(0, 60)}...` : resumoOriginal;
    enviarDuvida(`[Em resposta a "${trecho}"] ${txt}`, alunoAtivo.id, consId);
    setRespostaParaMentora((prev) => ({ ...prev, [duvidaId]: '' }));
    setRespondendoDuvidaId(null);
    toast.success(`Resposta enviada para ${nomeMentora}!`);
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
    {
      id: 'duvidas',
      label: duvidasRespondidasCount > 0 ? `Dúvidas (${duvidasRespondidasCount})` : 'Dúvidas',
      icon: <MessageCircle className="w-3.5 h-3.5" strokeWidth={1.75} />,
    },
    { id: 'materiais', label: 'Materiais', icon: <BookOpen className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  ];

  const tabAtiva = activeTab || 'proximo';

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        eyebrow={`Portal do Empreendedor · ${alunoAtivo.negocio} · ${alunoAtivo.trilha || 'Trilha Co.Nexo'}`}
        title={`Olá, ${alunoAtivo.nome.split(' ')[0]}`}
        description={`Mentora vinculada: ${consultora?.nome} (${consultora?.turnoPadrao}) · Acompanhe encontros, tarefas, calculadoras e materiais.`}
      />

      {/* Banners de Status Especial (Desligado / Concluído) */}
      {isDesligado && (
        <div className="p-4 rounded-card bg-danger-bg border border-danger-border flex items-start gap-3 text-xs text-danger-text">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
          <div>
            <div className="font-semibold">Matrícula desligada por regra de assiduidade</div>
            <p className="mt-0.5 opacity-90">
              Você atingiu o limite do programa ({alunoAtivo.totalFaltas}/2 faltas, {alunoAtivo.totalReagendamentos}/3 reagendamentos). Novos agendamentos estão bloqueados — procure a Recepção ou Coordenação SENAC SAJ para orientações.
            </p>
          </div>
        </div>
      )}

      {isConcluido && !isDesligado && (
        <div className="p-4 rounded-card bg-success-bg border border-success-border flex items-start gap-3 text-xs text-success-text">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
          <div>
            <div className="font-semibold">Parabéns! Ciclo de 6 encontros concluído ({alunoAtivo.statusPrograma})</div>
            <p className="mt-0.5 opacity-90">
              Seu histórico, diagnóstico em PDF, calculadoras e materiais de apoio continuam disponíveis para consulta durante o acompanhamento pós-trilha (30 e 60 dias).
            </p>
          </div>
        </div>
      )}

      {/* KPIs Clicáveis do Empreendedor */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Progresso na Trilha"
          value={`${alunoAtivo.encontrosRealizados}/6`}
          meta={alunoAtivo.statusPrograma}
          actionLabel="Ver diário"
          tone="accent"
          icon={<TrendingUp className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('diario')}
        />
        <StatCard
          label="Assiduidade (Faltas)"
          value={`${alunoAtivo.totalFaltas}/2`}
          meta={`Reagendamentos: ${alunoAtivo.totalReagendamentos}/3`}
          actionLabel="Agenda"
          tone={alunoAtivo.totalFaltas >= 2 ? 'danger' : alunoAtivo.totalFaltas === 1 ? 'warning' : 'success'}
          icon={<ShieldCheck className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('proximo')}
        />
        <StatCard
          label="Situação MEI"
          value={alunoAtivo.statusMei === 'MEI Aberto e Ativo' ? 'Ativo' : 'Em Evolução'}
          meta={alunoAtivo.statusMei}
          actionLabel="Ferramentas"
          tone={alunoAtivo.statusMei === 'MEI Aberto e Ativo' ? 'success' : 'neutral'}
          icon={<CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('ferramentas')}
        />
        <StatCard
          label="Materiais Disponíveis"
          value={materiaisDoAluno.length}
          meta={`${meusDiarios.length} registro(s) no diário`}
          actionLabel="Abrir"
          tone="neutral"
          icon={<BookOpen className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('materiais')}
        />
      </div>

      {/* Abas visíveis apenas no mobile (no desktop a Sidebar já exibe a navegação sem redundância) */}
      <div className="md:hidden border-b border-border-subtle flex items-center gap-1 overflow-x-auto">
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
          <div className="lg:col-span-5 space-y-4">
            <Card className="h-fit">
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
                        <Button variant="outline" size="sm" disabled={isDesligado} onClick={() => setShowModalReagendar(true)}>
                          <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Reagendar
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={atingiuLimiteCancelamento || isDesligado}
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
                    description={
                      bloqueioAgendamentoPorStatus
                        ? 'Não há novos encontros ativos para este ciclo.'
                        : 'Escolha uma data e horário disponível ao lado para marcar sua próxima mentoria.'
                    }
                  />
                )}
              </CardContent>
            </Card>

            {/* Lista de demais sessões futuras da trilha (Bloco 6) */}
            {outrosAgendamentosFuturos.length > 0 && (
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Meus Próximos Encontros ({outrosAgendamentosFuturos.length})</CardTitle>
                    <CardDescription>Demais datas já reservadas na sua trilha.</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-border-subtle">
                    {outrosAgendamentosFuturos.map((ag) => (
                      <div key={ag.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs tabular-nums">
                        <div className="min-w-0">
                          <div className="font-medium text-foreground">
                            {formatarDataAgenda(ag.data).textoCurto} · {ag.horarioInicio}–{ag.horarioFim}
                          </div>
                          <div className="text-[11px] text-foreground-muted truncate">{ag.sala}</div>
                        </div>
                        <Badge variant={ag.status === 'confirmado' ? 'success' : 'neutral'}>
                          {formatarStatusAgendamento(ag.status)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Seletor de Novo Agendamento */}
          <Card className="lg:col-span-7 h-fit">
            <CardHeader className="flex-col sm:flex-row sm:items-center">
              <div>
                <CardTitle>Agendar Nova Sessão de Mentoria</CardTitle>
                <CardDescription>
                  Agenda de {consultora?.nome} ({consultora?.turnoPadrao}) · Janela aberta até {gradeAbertaAte}.
                </CardDescription>
              </div>
              <div className="w-full sm:w-44 shrink-0">
                <Select
                  value={mesSelecionado}
                  onChange={(e) => handleMudarMes(e.target.value)}
                  disabled={bloqueioAgendamentoPorStatus}
                  className="h-8"
                >
                  {mesesDisponiveis.map((m) => (
                    <option key={m.chave} value={m.chave}>{m.nome}</option>
                  ))}
                </Select>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {bloqueioAgendamentoPorStatus ? (
                <EmptyState
                  title={isDesligado ? 'Agendamento indisponível' : 'Trilha finalizada'}
                  description={
                    isDesligado
                      ? 'Regularize sua matrícula junto à Recepção SENAC SAJ para voltar a agendar.'
                      : 'Você já concluiu os 6 encontros previstos no programa Co.Nexo.'
                  }
                />
              ) : (
                <>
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
                      <Label>Horários disponíveis ({consultora?.nome})</Label>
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
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 2: TAREFAS & PDF */}
      {tabAtiva === 'diario' && (
        <div className="space-y-4">
          {alunoAtivo.diagnosticoPdf ? (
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
          ) : (
            <Card className="p-4 flex items-center gap-3 bg-subtle/30">
              <div className="p-2 rounded-control bg-subtle text-foreground-muted border border-border-subtle shrink-0">
                <FileText className="w-4 h-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-foreground">Diagnóstico em PDF ainda não anexado</div>
                <div className="text-[11px] text-foreground-muted">
                  Assim que {consultora?.nome} concluir e anexar seu diagnóstico inicial, o PDF aparecerá aqui para download.
                </div>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Meu Diário de Bordo &amp; Tarefas ({meusDiarios.length})</CardTitle>
                <CardDescription>Marque suas tarefas práticas — sua mentora acompanha o progresso em tempo real.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {meusDiarios.length === 0 ? (
                <EmptyState title="Nenhum registro disponível ainda" description="Após sua primeira mentoria, as orientações e tarefas aparecerão aqui." />
              ) : (
                meusDiarios.map((d) => {
                  const concluida = d.tarefaStatusAnterior === 'cumprida';
                  return (
                    <div key={d.id} className="p-4 rounded-card border border-border-subtle bg-subtle/30 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="accent">
                          {d.numeroEncontro === 0 ? 'Triagem' : `Encontro ${d.numeroEncontro}`}
                        </Badge>
                        <span className="font-mono text-[11px] text-foreground-muted tabular-nums">{formatarDataBR(d.data)}</span>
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
                            onChange={() => {
                              alternarStatusTarefaDiario(d.id, !concluida);
                              toast.success(!concluida ? 'Tarefa marcada como concluída!' : 'Tarefa marcada como pendente.');
                            }}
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
                <CardDescription>Defina preço de venda e margem líquida por unidade (salvo automaticamente).</CardDescription>
              </div>
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="xs" onClick={zerarPrecificacao} title="Zerar calculadora">
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Zerar
                </Button>
                <Calculator className="w-4 h-4 text-foreground-muted" strokeWidth={1.75} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Custo de Insumos (R$)</Label>
                  <Input type="number" min={0} step="0.1" value={calcState.custoInsumos} onChange={(e) => updateCalcField('custoInsumos', Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Embalagem / Material (R$)</Label>
                  <Input type="number" min={0} step="0.1" value={calcState.custoEmbalagem} onChange={(e) => updateCalcField('custoEmbalagem', Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Custo Fixo Rateado (R$)</Label>
                  <Input type="number" min={0} step="0.1" value={calcState.custoFixoUnit} onChange={(e) => updateCalcField('custoFixoUnit', Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Margem Desejada (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={95}
                    value={calcState.margemDesejada}
                    onChange={(e) => {
                      const raw = Number(e.target.value);
                      if (Number.isNaN(raw)) {
                        updateCalcField('margemDesejada', 0);
                        setAvisoMargem(null);
                        return;
                      }
                      if (raw < 0 || raw > 95) {
                        setAvisoMargem('A margem deve ficar entre 0% e 95%. Valor ajustado automaticamente.');
                        updateCalcField('margemDesejada', Math.min(95, Math.max(0, raw)));
                      } else {
                        setAvisoMargem(null);
                        updateCalcField('margemDesejada', raw);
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
                <CardDescription>Acompanhe entradas, saídas e saldo líquido do dia (salvo automaticamente).</CardDescription>
              </div>
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="xs" onClick={zerarFluxoCaixa} title="Zerar fluxo de caixa">
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Zerar
                </Button>
                <DollarSign className="w-4 h-4 text-foreground-muted" strokeWidth={1.75} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <Label>Pix (R$)</Label>
                  <Input type="number" min={0} value={calcState.vendasPix} onChange={(e) => updateCalcField('vendasPix', Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Dinheiro (R$)</Label>
                  <Input type="number" min={0} value={calcState.vendasDinheiro} onChange={(e) => updateCalcField('vendasDinheiro', Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Cartão (R$)</Label>
                  <Input type="number" min={0} value={calcState.vendasCartao} onChange={(e) => updateCalcField('vendasCartao', Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Insumos / Compras</Label>
                  <Input type="number" min={0} value={calcState.saidaMercado} onChange={(e) => updateCalcField('saidaMercado', Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Contas / Energia</Label>
                  <Input type="number" min={0} value={calcState.saidaGas} onChange={(e) => updateCalcField('saidaGas', Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
                </div>
                <div>
                  <Label>Entregas / Outros</Label>
                  <Input type="number" min={0} value={calcState.saidaMoto} onChange={(e) => updateCalcField('saidaMoto', Math.max(0, Number(e.target.value) || 0))} className="tabular-nums" />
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
                <CardTitle>Enviar Nova Dúvida para a Mentora</CardTitle>
                <CardDescription>Escolha a consultora e tire dúvidas rápidas sobre sua tarefa ou operação do negócio.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleEnviarDuvida} className="flex flex-col sm:flex-row gap-2">
                <div className="w-full sm:w-56 shrink-0">
                  <Select
                    value={mentoraDestinoId}
                    onChange={(e) => setMentoraDestinoId(e.target.value)}
                    aria-label="Escolher mentora destinatária"
                    className="w-full max-w-full min-w-0 truncate"
                  >
                    {mentorasDisponiveis.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nome} ({m.turnoPadrao.split(' ')[0]})
                      </option>
                    ))}
                  </Select>
                </div>
                <Input
                  value={novaPergunta}
                  onChange={(e) => setNovaPergunta(e.target.value)}
                  placeholder={`Escreva sua dúvida para ${mentoraDestino?.nome || 'a mentora'}...`}
                  className="flex-1"
                />
                <Button type="submit" variant="primary" size="md" className="shrink-0">
                  <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Enviar Dúvida
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Histórico de Dúvidas &amp; Mensagens ({minhasDuvidas.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {minhasDuvidas.length === 0 ? (
                <EmptyState title="Nenhuma dúvida enviada ainda" description="Use o formulário acima sempre que precisar de orientação." />
              ) : (
                minhasDuvidas.map((d) => {
                  const mentoraMsg = consultores.find((c) => c.id === normalizeConsultorId(d.consultorId));
                  const estaRespondendo = respondendoDuvidaId === d.id;
                  return (
                    <div key={d.id} className="p-4 rounded-card border border-border-subtle bg-subtle/30 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Badge variant="neutral">{mentoraMsg?.nome || 'Mentora'}</Badge>
                          <span className="text-[11px] text-foreground-muted tabular-nums">{formatarDataBR(d.criadaEm)}</span>
                        </div>
                        <Badge variant={d.status === 'respondida' ? 'success' : 'warning'} dot>
                          {d.status === 'respondida' ? 'Respondida' : 'Aguardando'}
                        </Badge>
                      </div>
                      <p className="font-medium text-foreground">{d.pergunta}</p>
                      {d.resposta && (
                        <div className="space-y-2">
                          <div className="p-3 rounded-control bg-surface border border-border-subtle text-foreground-secondary">
                            <strong className="text-foreground">Orientação de {mentoraMsg?.nome || 'Mentora'}:</strong> {d.resposta}
                          </div>

                          {estaRespondendo ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleResponderMentora(d.id, d.consultorId, d.resposta || d.pergunta);
                              }}
                              className="flex flex-col sm:flex-row gap-2"
                            >
                              <Input
                                value={respostaParaMentora[d.id] || ''}
                                onChange={(e) =>
                                  setRespostaParaMentora((prev) => ({ ...prev, [d.id]: e.target.value }))
                                }
                                placeholder={`Escreva sua resposta para ${mentoraMsg?.nome || 'a mentora'}...`}
                                className="flex-1 h-8"
                                autoFocus
                              />
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Button type="submit" variant="primary" size="xs">
                                  <Send className="w-3 h-3" strokeWidth={1.75} />
                                  Enviar
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="xs"
                                  onClick={() => setRespondendoDuvidaId(null)}
                                >
                                  Cancelar
                                </Button>
                              </div>
                            </form>
                          ) : (
                            <div className="flex justify-end">
                              <Button
                                type="button"
                                variant="outline"
                                size="xs"
                                onClick={() => setRespondendoDuvidaId(d.id)}
                              >
                                <MessageCircle className="w-3 h-3" strokeWidth={1.75} />
                                Responder {mentoraMsg?.nome?.split(' ')[0] || 'Mentora'}
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 5: MATERIAIS */}
      {tabAtiva === 'materiais' && (
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div>
              <CardTitle>Materiais de Apoio ({materiaisFiltrados.length})</CardTitle>
              <CardDescription>Recursos selecionados pela equipe Co.Nexo SENAC SAJ.</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['todas', 'Gestão Financeira', 'Vendas & Clientes', 'Formalização MEI', 'Controles Diários'] as const).map((cat) => (
                <Button
                  key={cat}
                  variant={filtroCategoriaMaterial === cat ? 'primary' : 'outline'}
                  size="xs"
                  onClick={() => setFiltroCategoriaMaterial(cat)}
                >
                  {cat === 'todas' ? 'Todas' : cat}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {materiaisFiltrados.length === 0 ? (
              <EmptyState title="Nenhum material nesta categoria" description="Selecione outra categoria ou aguarde novos guias da sua mentora." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {materiaisFiltrados.map((m) => {
                  const isExclusivo = m.destinatarioAlunoId === alunoAtivo.id;
                  return (
                    <div key={m.id} className="p-4 rounded-card border border-border-subtle bg-subtle/30 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <Badge variant="neutral">{m.categoria}</Badge>
                          {isExclusivo && (
                            <Badge variant="accent">
                              <Sparkles className="w-3 h-3 mr-1 inline" strokeWidth={1.75} />
                              Exclusivo para você
                            </Badge>
                          )}
                        </div>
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
                  );
                })}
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
