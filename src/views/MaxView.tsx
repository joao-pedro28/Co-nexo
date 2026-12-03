import React, { useState, useMemo } from 'react';
import { useApp, normalizeConsultorId } from '../context/AppContext';
import { TipoSessao, Aluno, StatusMEI, Trilha, StatusSincronizacaoSIG } from '../types';
import { formatarDataAgenda } from '../utils/dateUtils';
import { SearchableSelect } from '../components/SearchableSelect';
import { CalendarView } from '../components/CalendarView';
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  Dialog, EmptyState, Input, Label, PageHeader, Select, StatCard, Textarea
} from '../components/ui';
import { cn, formatarStatusAgendamento, formatarTipoSessao } from '../lib/utils';
import {
  Calendar, Check, AlertTriangle, Send, UserPlus, Search,
  RefreshCw, CalendarPlus, CheckCircle2, Layers, MessageSquare,
  ExternalLink, Copy, CheckCheck, AlertCircle, Users, Table2, X
} from 'lucide-react';
import { toast } from 'sonner';

const RAMOS_ATIVIDADE_OPCOES = [
  'Alimentação / Gastronomia',
  'Confeitaria & Panificação',
  'Beleza & Estética (Cabelo, Barba, Unhas)',
  'Moda, Vestuário & Confecção',
  'Artesanato, Costura & Decoração',
  'Comércio Varejista & Loja Física',
  'Comércio Online / E-commerce',
  'Serviços Gerais & Manutenção',
  'Construção Civil & Reformas',
  'Tecnologia, Informática & Web',
  'Marketing Digital & Redes Sociais',
  'Saúde, Fitness & Bem-Estar',
  'Educação, Aulas & Treinamentos',
  'Pet Care & Veterinária',
  'Transporte, Logística & Entregas',
  'Fotografia, Eventos & Festas',
  'Consultoria & Serviços Administrativos',
  'Outros / Diversos',
];

interface SessaoCustom {
  numero: number;
  tema: string;
  data: string;
  horarioInicio: string;
  horarioFim: string;
  consultorId: string;
  sala: string;
}

const TEMAS_TRILHA: Record<Trilha, string[]> = {
  'Trilha 1: Estruturando o Plano do Negócio': [
    'Encontro 1: Diagnóstico e Validação da Ideia',
    'Encontro 2: Definição do Público e Proposta de Valor',
    'Encontro 3: Estruturação do Plano do Negócio e MVP',
    'Encontro 4: Custos Básicos e Formação de Preço',
    'Encontro 5: Planejamento para Formalização Futura',
    'Encontro 6: Fechamento do Plano do Negócio e Pitch Inicial',
  ],
  'Trilha 2: Empreendendo um Pequeno Negócio': [
    'Encontro 1: Diagnóstico Operacional e Gargalos',
    'Encontro 2: Padronização de Processos e Estoque',
    'Encontro 3: Estratégias de Vendas e Atendimento',
    'Encontro 4: Fluxo de Caixa e Controle Financeiro Diário',
    'Encontro 5: Formalização MEI e Obrigações Fiscais',
    'Encontro 6: Plano de Crescimento e Metas Trimestrais',
  ],
};

const gerarSessoesIniciais = (
  dataBase: string,
  hIni: string,
  hFim: string,
  consId: string,
  sala: string,
  trilha: Trilha = 'Trilha 1: Estruturando o Plano do Negócio'
): SessaoCustom[] => {
  const lista: SessaoCustom[] = [];
  const d = new Date(dataBase + 'T12:00:00');
  const temas = TEMAS_TRILHA[trilha];
  for (let i = 0; i < 6; i++) {
    lista.push({
      numero: i + 1,
      tema: temas[i],
      data: d.toISOString().split('T')[0],
      horarioInicio: hIni,
      horarioFim: hFim,
      consultorId: consId,
      sala,
    });
    d.setDate(d.getDate() + 14);
  }
  return lista;
};

export const MaxView: React.FC = () => {
  const {
    alunos, consultores, agendamentos,
    agendarSessao, marcarPresenca, reagendarSessao, reagendarEmCascata,
    enviarLembreteWhatsApp, dispararMensagemWhatsApp, atualizarTrilhaAluno,
    atualizarStatusSIG, cadastrarAluno, getAlunosPassivos,
    activeTab, setActiveTab,
  } = useApp();

  const hojeISO = new Date().toISOString().split('T')[0];
  const consultorasAtendimento = consultores.filter((c) => c.id !== 'c3');

  const [searchTerm, setSearchTerm] = useState('');
  const [filtroTabela, setFiltroTabela] = useState<'todos' | 'pendentes_sig' | 'em_risco' | 'desligados' | 'confirmados'>('todos');
  const [modoVisualizacaoAgenda, setModoVisualizacaoAgenda] = useState<'dia' | 'semana' | 'mes' | 'tabela'>('semana');
  const [filtroGradeTabela, setFiltroGradeTabela] = useState<'todas' | 'pendentes' | 'finalizadas'>('todas');
  const [filtroConsultoraTabela, setFiltroConsultoraTabela] = useState<string>('todas');

  // Modal Novo Agendamento
  const [showModalAgendamento, setShowModalAgendamento] = useState(false);
  const [novoAlunoId, setNovoAlunoId] = useState(alunos[0]?.id || '');
  const [novoConsultorId, setNovoConsultorId] = useState(consultorasAtendimento[0]?.id || 'c1');
  const [novoTipo, setNovoTipo] = useState<TipoSessao>('diagnostico_1h');
  const [novaData, setNovaData] = useState(hojeISO);
  const [novoInicio, setNovoInicio] = useState('14:00');
  const [novoFim, setNovoFim] = useState('15:00');
  const [novaSala, setNovaSala] = useState(consultorasAtendimento[0]?.salaPadrao || 'Sala 204 - Bloco Empreendedorismo');
  const [novasNotas, setNovasNotas] = useState('');

  // Modal Bloco de 6 Sessões
  const [showModalBloco6, setShowModalBloco6] = useState(false);
  const [blocoAlunoId, setBlocoAlunoId] = useState(alunos[0]?.id || '');
  const [blocoTrilha, setBlocoTrilha] = useState<Trilha>('Trilha 1: Estruturando o Plano do Negócio');
  const [blocoDataInicio, setBlocoDataInicio] = useState(hojeISO);
  const [blocoHorarioInicio, setBlocoHorarioInicio] = useState('14:00');
  const [blocoHorarioFim, setBlocoHorarioFim] = useState('16:00');
  const [blocoConsultorId, setBlocoConsultorId] = useState('c1');
  const [blocoSala, setBlocoSala] = useState('Sala 204 - Bloco Empreendedorismo');
  const [sessoesCustom, setSessoesCustom] = useState<SessaoCustom[]>(() =>
    gerarSessoesIniciais(hojeISO, '14:00', '16:00', 'c1', 'Sala 204 - Bloco Empreendedorismo')
  );

  // Modal Novo Aluno
  const [showModalNovoAluno, setShowModalNovoAluno] = useState(false);
  const [nomeNovo, setNomeNovo] = useState('');
  const [whatsNovo, setWhatsNovo] = useState('');
  const [emailNovo, setEmailNovo] = useState('');
  const [negocioNovo, setNegocioNovo] = useState('');
  const [ramoNovo, setRamoNovo] = useState('');
  const [meiNovo, setMeiNovo] = useState<StatusMEI>('Informal / Sem CNPJ');

  // Modal Reagendamento
  const [reagendandoAgId, setReagendandoAgId] = useState<string | null>(null);
  const [reagendandoAlunoId, setReagendandoAlunoId] = useState<string>('');
  const [reagendarData, setReagendarData] = useState(hojeISO);
  const [reagendarInicio, setReagendarInicio] = useState('14:00');
  const [reagendarFim, setReagendarFim] = useState('16:00');
  const [reagendarEmCascataAtivo, setReagendarEmCascataAtivo] = useState(true);

  // Modal WhatsApp
  const [showModalWhatsApp, setShowModalWhatsApp] = useState(false);
  const [templateWhatsAppAluno, setTemplateWhatsAppAluno] = useState<Aluno | null>(null);
  const [tipoTemplateWA, setTipoTemplateWA] = useState<'lembrete' | 'resgate' | 'reagendamento' | 'falta'>('lembrete');
  const [copiadoWA, setCopiadoWA] = useState(false);
  const [isDisparandoModalWA, setIsDisparandoModalWA] = useState(false);
  const [disparandoAgId, setDisparandoAgId] = useState<string | null>(null);

  // Métricas (Lembretes 24h filtrados para sessões futuras ordenadas por proximidade)
  const alunosPassivos = getAlunosPassivos();
  const alunosEmRisco = alunos.filter((a) => (a.totalFaltas === 1 || a.totalReagendamentos === 2) && a.statusPrograma !== 'Desligado');
  const alunosPendentesSIG = alunos.filter((a) => a.statusSincronizacaoSIG !== 'sincronizado');
  const agendamentosConfirmados = agendamentos.filter((a) => a.status === 'confirmado');
  const lembretesPendentes = useMemo(
    () =>
      agendamentos
        .filter((a) => !a.lembreteEnviado24h && a.status === 'agendado' && a.data >= hojeISO)
        .sort((a, b) => `${a.data}T${a.horarioInicio}`.localeCompare(`${b.data}T${b.horarioInicio}`)),
    [agendamentos, hojeISO]
  );

  // Grade Tabela ordenada (pendentes futuras primeiro, depois finalizadas mais recentes)
  const agendamentosTabelaOrdenados = useMemo(() => {
    const isPend = (st: string) => st === 'agendado' || st === 'confirmado';
    return [...agendamentos]
      .filter((ag) => {
        if (filtroGradeTabela === 'pendentes' && !isPend(ag.status)) return false;
        if (filtroGradeTabela === 'finalizadas' && isPend(ag.status)) return false;
        if (filtroConsultoraTabela !== 'todas' && normalizeConsultorId(ag.consultorId) !== filtroConsultoraTabela) return false;
        return true;
      })
      .sort((a, b) => {
        const aP = isPend(a.status);
        const bP = isPend(b.status);
        if (aP && !bP) return -1;
        if (!aP && bP) return 1;
        const kA = `${a.data}T${a.horarioInicio}`;
        const kB = `${b.data}T${b.horarioInicio}`;
        return aP ? kA.localeCompare(kB) : kB.localeCompare(kA);
      });
  }, [agendamentos, filtroGradeTabela, filtroConsultoraTabela]);

  const gradePendentesTotal = agendamentos.filter((a) => a.status === 'agendado' || a.status === 'confirmado').length;
  const gradeFinalizadasTotal = agendamentos.length - gradePendentesTotal;

  const calcularFimPorDuracao = (inicio: string, duracaoHoras: number) => {
    const [h, m] = inicio.split(':').map(Number);
    return `${String(h + duracaoHoras).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const handleTipoChange = (t: TipoSessao) => {
    setNovoTipo(t);
    const duracao = t === 'diagnostico_1h' || t === 'triagem' ? 1 : 2;
    setNovoFim(calcularFimPorDuracao(novoInicio, duracao));
  };

  const handleInicioChange = (horario: string) => {
    setNovoInicio(horario);
    const duracao = novoTipo === 'diagnostico_1h' || novoTipo === 'triagem' ? 1 : 2;
    setNovoFim(calcularFimPorDuracao(horario, duracao));
  };

  const handleConsultorAgendamentoChange = (consId: string) => {
    setNovoConsultorId(consId);
    const cons = consultorasAtendimento.find((c) => c.id === consId);
    if (cons) {
      setNovaSala(cons.salaPadrao);
      const inicioSugerido = consId === 'c2' ? '18:00' : '14:00';
      const duracao = novoTipo === 'diagnostico_1h' || novoTipo === 'triagem' ? 1 : 2;
      setNovoInicio(inicioSugerido);
      setNovoFim(calcularFimPorDuracao(inicioSugerido, duracao));
    }
  };

  const handleSalvarAgendamento = (e: React.FormEvent) => {
    e.preventDefault();
    const res = agendarSessao({
      alunoId: novoAlunoId,
      consultorId: novoConsultorId,
      tipo: novoTipo,
      data: novaData,
      horarioInicio: novoInicio,
      horarioFim: novoFim,
      sala: novaSala,
      observacoes: novasNotas,
    });

    if (res.success) {
      toast.success(res.message);
      setShowModalAgendamento(false);
      setNovasNotas('');
    } else {
      toast.error(res.message);
    }
  };

  const recalcularSequenciaQuinzenal = (
    trilhaAtual: Trilha = blocoTrilha,
    consIdAtual: string = blocoConsultorId,
    hIniAtual: string = blocoHorarioInicio,
    hFimAtual: string = blocoHorarioFim,
    salaAtual: string = blocoSala
  ) => {
    setSessoesCustom(
      gerarSessoesIniciais(blocoDataInicio, hIniAtual, hFimAtual, consIdAtual, salaAtual, trilhaAtual)
    );
  };

  const handleBlocoConsultorChange = (consId: string) => {
    setBlocoConsultorId(consId);
    const cons = consultorasAtendimento.find((c) => c.id === consId);
    const novaSalaBloco = cons?.salaPadrao || blocoSala;
    const novoIniBloco = consId === 'c2' ? '18:00' : '14:00';
    const novoFimBloco = consId === 'c2' ? '20:00' : '16:00';
    setBlocoSala(novaSalaBloco);
    setBlocoHorarioInicio(novoIniBloco);
    setBlocoHorarioFim(novoFimBloco);
    recalcularSequenciaQuinzenal(blocoTrilha, consId, novoIniBloco, novoFimBloco, novaSalaBloco);
  };

  const atualizarSessaoCustom = (index: number, campo: keyof SessaoCustom, valor: string) => {
    setSessoesCustom((prev) => prev.map((s, idx) => (idx === index ? { ...s, [campo]: valor } : s)));
  };

  const handleCriarBloco6 = (e: React.FormEvent) => {
    e.preventDefault();
    const aluno = alunos.find((a) => a.id === blocoAlunoId);
    if (!aluno) return;

    atualizarTrilhaAluno(blocoAlunoId, blocoTrilha);

    let criados = 0;
    const falhas: string[] = [];

    for (const sessao of sessoesCustom) {
      const cons = consultorasAtendimento.find((c) => c.id === sessao.consultorId);
      const res = agendarSessao({
        alunoId: blocoAlunoId,
        consultorId: sessao.consultorId,
        tipo: 'mentoria_2h',
        data: sessao.data,
        horarioInicio: sessao.horarioInicio,
        horarioFim: sessao.horarioFim,
        sala: cons?.salaPadrao || sessao.sala,
        observacoes: `${sessao.tema} · ${blocoTrilha}`,
      });
      if (res.success) {
        criados++;
      } else {
        falhas.push(`E${sessao.numero} (${formatarDataAgenda(sessao.data).textoCurto}): ${res.message}`);
      }
    }

    setShowModalBloco6(false);
    if (criados === 6) {
      toast.success(`Todas as 6 sessões da ${blocoTrilha} foram agendadas para ${aluno.nome}.`);
    } else if (criados > 0) {
      toast.warning(`${criados}/6 sessões agendadas para ${aluno.nome}. Puladas (${falhas.length}): ${falhas[0]}`);
    } else {
      toast.error(`Nenhuma sessão pôde ser agendada: ${falhas[0] || 'verifique datas e disponibilidade.'}`);
    }
  };

  const handleSalvarNovoAluno = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeNovo.trim() || !whatsNovo.trim() || !negocioNovo.trim()) {
      toast.error('Preencha nome, WhatsApp e nome do negócio.');
      return;
    }
    const criado = cadastrarAluno({
      nome: nomeNovo.trim(),
      whatsapp: whatsNovo.replace(/\D/g, ''),
      email: emailNovo.trim() || `${nomeNovo.toLowerCase().replace(/\s+/g, '')}@email.com`,
      negocio: negocioNovo.trim(),
      ramo: ramoNovo || 'Geral',
      statusPrograma: 'Inscrito',
      statusMei: meiNovo,
      historicoNotas: 'Cadastrado presencialmente no balcão por Max.',
    });

    toast.success(`Empreendedor ${criado.nome} cadastrado! Acesso ao Portal: ${criado.email} (senha inicial: conexo123).`);
    setShowModalNovoAluno(false);
    setNomeNovo('');
    setWhatsNovo('');
    setEmailNovo('');
    setNegocioNovo('');
    setRamoNovo('');
    setMeiNovo('Informal / Sem CNPJ');
    setNovoAlunoId(criado.id);
    handleTipoChange('triagem');
    setShowModalAgendamento(true);
  };

  const handleExecutarReagendamento = () => {
    if (!reagendandoAgId) return;
    const res = reagendarEmCascataAtivo && reagendandoAlunoId
      ? reagendarEmCascata(reagendandoAlunoId, reagendandoAgId, reagendarData)
      : reagendarSessao(reagendandoAgId, reagendarData, reagendarInicio, reagendarFim);

    if (res.success) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
    setReagendandoAgId(null);
  };

  const gerarTextoWhatsApp = (aluno: Aluno | null, tipo: 'lembrete' | 'resgate' | 'reagendamento' | 'falta') => {
    if (!aluno) return '';
    const nome = aluno.nome.split(' ')[0];
    switch (tipo) {
      case 'lembrete':
        return `Olá, ${nome}! Aqui é Max, da recepção do Co.Nexo SENAC Santo Antônio de Jesus (SAJ). Passando para confirmar seu encontro de mentoria amanhã. Por favor, responda com 1 para CONFIRMAR ou 2 caso tenha algum imprevisto.`;
      case 'resgate':
        return `Olá, ${nome}! Sentimos sua falta no Co.Nexo SENAC SAJ. Notamos que faz mais de 15 dias desde o nosso último contato. Como estão as vendas da ${aluno.negocio}? Temos novos horários de consultoria abertos esta semana.`;
      case 'reagendamento':
        return `Olá, ${nome}! Aqui é Max do Co.Nexo SENAC SAJ. Seu encontro de mentoria foi reagendado com sucesso no sistema e a agenda da sua consultora já foi atualizada.`;
      case 'falta':
        return `Olá, ${nome}! Sentimos sua falta no encontro de mentoria de hoje no Co.Nexo SENAC SAJ. Lembramos que o programa permite até 2 faltas antes do desligamento automático. Entre em contato para reagendarmos.`;
      default:
        return '';
    }
  };

  const textoWhatsAppGerado = gerarTextoWhatsApp(templateWhatsAppAluno, tipoTemplateWA);

  const copiarTextoWhatsApp = () => {
    navigator.clipboard.writeText(textoWhatsAppGerado);
    setCopiadoWA(true);
    toast.success('Texto copiado para a área de transferência.');
    setTimeout(() => setCopiadoWA(false), 2000);
  };

  const handleDispararWhatsAppAutomatico = async () => {
    if (!templateWhatsAppAluno) return;
    setIsDisparandoModalWA(true);
    await dispararMensagemWhatsApp({
      alunoId: templateWhatsAppAluno.id,
      texto: textoWhatsAppGerado,
      tipo: tipoTemplateWA,
    });
    setIsDisparandoModalWA(false);
    setShowModalWhatsApp(false);
  };

  const handleDispararLembreteDireto = async (ag: any, aluno: Aluno) => {
    setDisparandoAgId(ag.id);
    const dataFormatada = new Date(ag.data + 'T12:00:00').toLocaleDateString('pt-BR');
    const texto = `Olá, ${aluno.nome.split(' ')[0]}! Aqui é Max da recepção do Co.Nexo SENAC SAJ. Seu encontro de mentoria está agendado para ${dataFormatada}, às ${ag.horarioInicio}. Responda com 1 para confirmar presença.`;
    await dispararMensagemWhatsApp({
      alunoId: aluno.id,
      agendamentoId: ag.id,
      texto,
      tipo: 'lembrete',
    });
    setDisparandoAgId(null);
  };

  const alunosFiltrados = alunos.filter((a) => {
    const q = searchTerm.toLowerCase();
    const matchBusca =
      !q ||
      a.nome.toLowerCase().includes(q) ||
      a.negocio.toLowerCase().includes(q) ||
      (a.codigoTurmaSIG || '').toLowerCase().includes(q);
    if (!matchBusca) return false;
    if (filtroTabela === 'pendentes_sig') return a.statusSincronizacaoSIG !== 'sincronizado';
    if (filtroTabela === 'em_risco') return (a.totalFaltas === 1 || a.totalReagendamentos === 2) && a.statusPrograma !== 'Desligado';
    if (filtroTabela === 'desligados') return a.statusPrograma === 'Desligado';
    if (filtroTabela === 'confirmados') return agendamentos.some((ag) => ag.alunoId === a.id && ag.status === 'confirmado');
    return true;
  });

  const agendamentoEmReagendamento = reagendandoAgId
    ? agendamentos.find((a) => a.id === reagendandoAgId)
    : null;
  const alunoEmReagendamento = agendamentoEmReagendamento
    ? alunos.find((a) => a.id === agendamentoEmReagendamento.alunoId)
    : null;

  const tabs = [
    { id: 'agenda', label: 'Grade de Atendimentos', icon: <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'passivos', label: `Passivos >15d (${alunosPassivos.length})`, icon: <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'lembretes', label: `Lembretes (${lembretesPendentes.length})`, icon: <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'alunos', label: `Alunos & SIG (${alunos.length})`, icon: <Users className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  ];

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        eyebrow="Operação & Recepção · Max Silva · SENAC SAJ"
        title="Central de Agendamentos & Controle SIG"
        description="Gestão da grade de consultoras, blocos de 6 sessões, resgate de passivos e confirmação via WhatsApp."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowModalNovoAluno(true)}>
              <UserPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
              Novo Aluno
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setShowModalBloco6(true)}>
              <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
              Bloco 6 Sessões
            </Button>
            <Button variant="primary" size="sm" onClick={() => setShowModalAgendamento(true)}>
              <CalendarPlus className="w-3.5 h-3.5" strokeWidth={1.75} />
              Agendar Sessão
            </Button>
          </>
        }
      />

      {/* KPIs da Recepção */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Lembretes Pendentes"
          value={lembretesPendentes.length}
          meta="Sessões futuras (24h)"
          tone={lembretesPendentes.length > 0 ? 'warning' : 'success'}
          icon={<MessageSquare className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('lembretes')}
          actionLabel="Abrir"
        />
        <StatCard
          label="Alunos Passivos (>15d)"
          value={alunosPassivos.length}
          meta="Sem agendamento futuro"
          tone={alunosPassivos.length > 0 ? 'danger' : 'success'}
          icon={<AlertCircle className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('passivos')}
          actionLabel="Resgatar"
        />
        <StatCard
          label="Risco Preventivo"
          value={alunosEmRisco.length}
          meta="1 falta ou 2 reagend."
          tone={alunosEmRisco.length > 0 ? 'warning' : 'neutral'}
          icon={<AlertTriangle className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => {
            setFiltroTabela('em_risco');
            setActiveTab('alunos');
          }}
          actionLabel="Ver lista"
        />
        <StatCard
          label="Sessões Confirmadas"
          value={agendamentosConfirmados.length}
          meta={`Total de ${agendamentos.length} na grade`}
          tone="success"
          icon={<CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('agenda')}
          actionLabel="Grade"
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

      {/* ABA 1: GRADE DE ATENDIMENTOS */}
      {activeTab === 'agenda' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs text-foreground-secondary">
              Clique em qualquer sessão para confirmar presença, registrar falta ou reagendar.
            </div>
            <div className="inline-flex items-center bg-subtle border border-border-subtle rounded-control p-0.5">
              <button
                type="button"
                onClick={() => setModoVisualizacaoAgenda('semana')}
                className={cn(
                  'px-2.5 py-1 text-xs font-medium rounded flex items-center gap-1.5 cursor-pointer transition-colors',
                  modoVisualizacaoAgenda !== 'tabela'
                    ? 'bg-accent text-accent-foreground'
                    : 'text-foreground-secondary hover:text-foreground'
                )}
              >
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
                Calendário
              </button>
              <button
                type="button"
                onClick={() => setModoVisualizacaoAgenda('tabela')}
                className={cn(
                  'px-2.5 py-1 text-xs font-medium rounded flex items-center gap-1.5 cursor-pointer transition-colors',
                  modoVisualizacaoAgenda === 'tabela'
                    ? 'bg-accent text-accent-foreground'
                    : 'text-foreground-secondary hover:text-foreground'
                )}
              >
                <Table2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                Tabela
              </button>
            </div>
          </div>

          {modoVisualizacaoAgenda !== 'tabela' ? (
            <CalendarView
              agendamentos={agendamentos}
              alunos={alunos}
              consultores={consultores}
              viewMode={modoVisualizacaoAgenda}
              onViewModeChange={(m) => setModoVisualizacaoAgenda(m)}
              onMarcarPresenca={(id, st) => {
                if (st === 'realizado' || st === 'falta_injustificada' || st === 'cancelado_menos_24h' || st === 'confirmado') {
                  marcarPresenca(id, st);
                }
              }}
              onReagendar={(agId, dataAtual) => {
                const ag = agendamentos.find((a) => a.id === agId);
                setReagendandoAgId(agId);
                setReagendandoAlunoId(ag?.alunoId || '');
                setReagendarData(dataAtual);
                setReagendarInicio(ag?.horarioInicio || '14:00');
                setReagendarFim(ag?.horarioFim || '16:00');
              }}
              onNovoAgendamentoParaData={(data, hora) => {
                setNovaData(data);
                if (hora) handleInicioChange(hora);
                setShowModalAgendamento(true);
              }}
            />
          ) : (
            <Card>
              <CardHeader className="flex-col sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button variant={filtroGradeTabela === 'todas' ? 'primary' : 'outline'} size="xs" onClick={() => setFiltroGradeTabela('todas')}>
                    Todas ({agendamentos.length})
                  </Button>
                  <Button variant={filtroGradeTabela === 'pendentes' ? 'primary' : 'outline'} size="xs" onClick={() => setFiltroGradeTabela('pendentes')}>
                    Pendentes ({gradePendentesTotal})
                  </Button>
                  <Button variant={filtroGradeTabela === 'finalizadas' ? 'primary' : 'outline'} size="xs" onClick={() => setFiltroGradeTabela('finalizadas')}>
                    Finalizadas ({gradeFinalizadasTotal})
                  </Button>
                </div>
                <div className="w-full sm:w-52">
                  <Select value={filtroConsultoraTabela} onChange={(e) => setFiltroConsultoraTabela(e.target.value)} className="h-8">
                    <option value="todas">Todas as Consultoras</option>
                    {consultorasAtendimento.map((c) => (
                      <option key={c.id} value={c.id}>{c.nome}</option>
                    ))}
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {agendamentosTabelaOrdenados.length === 0 ? (
                  <div className="p-6">
                    <EmptyState title="Nenhum agendamento neste filtro" description="Ajuste os filtros acima ou crie um novo agendamento." />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs tabular-nums">
                      <thead className="bg-subtle/60 text-foreground-muted border-b border-border-subtle">
                        <tr>
                          <th className="py-2.5 px-4">Data / Hora</th>
                          <th className="py-2.5 px-4">Empreendedor</th>
                          <th className="py-2.5 px-4">Consultora</th>
                          <th className="py-2.5 px-4">Tipo</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {agendamentosTabelaOrdenados.map((ag) => {
                          const aluno = alunos.find((a) => a.id === ag.alunoId);
                          const cons = consultores.find((c) => normalizeConsultorId(c.id) === normalizeConsultorId(ag.consultorId));
                          return (
                            <tr key={ag.id} className="hover:bg-subtle/40">
                              <td className="py-3 px-4 font-mono whitespace-nowrap">
                                <div className="font-medium text-foreground">{formatarDataAgenda(ag.data).textoCurto}</div>
                                <div className="text-[11px] text-foreground-muted">{ag.horarioInicio} – {ag.horarioFim}</div>
                              </td>
                              <td className="py-3 px-4 max-w-[200px]">
                                <div className="font-medium text-foreground truncate">{aluno?.nome || 'Aluno'}</div>
                                <div className="text-[11px] text-foreground-muted truncate">{aluno?.negocio}</div>
                              </td>
                              <td className="py-3 px-4 text-foreground-secondary whitespace-nowrap">{cons?.nome}</td>
                              <td className="py-3 px-4">
                                <Badge variant="neutral">
                                  {formatarTipoSessao(ag.tipo)}
                                </Badge>
                              </td>
                              <td className="py-3 px-4">
                                <Badge
                                  variant={
                                    ag.status === 'confirmado' || ag.status === 'realizado'
                                      ? 'success'
                                      : ag.status === 'falta_injustificada' || ag.status === 'cancelado_menos_24h'
                                      ? 'danger'
                                      : 'warning'
                                  }
                                  dot
                                >
                                  {formatarStatusAgendamento(ag.status)}
                                </Badge>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  {(ag.status === 'agendado' || ag.status === 'confirmado') && (
                                    <>
                                      <Button variant="primary" size="xs" onClick={() => marcarPresenca(ag.id, 'realizado')}>
                                        <Check className="w-3 h-3" strokeWidth={1.75} />
                                        Presente
                                      </Button>
                                      <Button variant="danger" size="xs" onClick={() => marcarPresenca(ag.id, 'falta_injustificada')}>
                                        <X className="w-3 h-3" strokeWidth={1.75} />
                                        Falta
                                      </Button>
                                      <Button
                                        variant="outline"
                                        size="xs"
                                        title="Reagendar sessão"
                                        aria-label="Reagendar sessão"
                                        onClick={() => {
                                          setReagendandoAgId(ag.id);
                                          setReagendandoAlunoId(ag.alunoId);
                                          setReagendarData(ag.data >= hojeISO ? ag.data : hojeISO);
                                          setReagendarInicio(ag.horarioInicio);
                                          setReagendarFim(ag.horarioFim);
                                        }}
                                      >
                                        <RefreshCw className="w-3 h-3" strokeWidth={1.75} />
                                      </Button>
                                    </>
                                  )}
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
        </div>
      )}

      {/* ABA 2: PASSIVOS (>15d) */}
      {activeTab === 'passivos' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Empreendedores Passivos (&gt;15 dias sem agendamento)</CardTitle>
              <CardDescription>Acione o resgate via WhatsApp ou agende diretamente o bloco de mentorias.</CardDescription>
            </div>
            <Badge variant={alunosPassivos.length > 0 ? 'danger' : 'success'} className="tabular-nums">
              {alunosPassivos.length} pendentes
            </Badge>
          </CardHeader>
          <CardContent>
            {alunosPassivos.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="w-5 h-5 text-success-dot" strokeWidth={1.75} />}
                title="Nenhum aluno passivo no momento"
                description="Todos os empreendedores ativos possuem sessões programadas dentro da janela de 15 dias."
              />
            ) : (
              <div className="divide-y divide-border-subtle border border-border-subtle rounded-card overflow-hidden">
                {alunosPassivos.map((aluno) => (
                  <div key={aluno.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface hover:bg-subtle/40">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-foreground truncate">{aluno.nome}</span>
                        <Badge variant="warning">{aluno.statusPrograma}</Badge>
                      </div>
                      <div className="text-xs text-foreground-muted mt-0.5 truncate tabular-nums">
                        {aluno.negocio} · WhatsApp: {aluno.whatsapp} · Encontros: {aluno.encontrosRealizados}/6
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                          setTemplateWhatsAppAluno(aluno);
                          setTipoTemplateWA('resgate');
                          setShowModalWhatsApp(true);
                        }}
                      >
                        <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Resgatar WhatsApp
                      </Button>
                      <Button
                        variant="primary"
                        size="xs"
                        onClick={() => {
                          setBlocoAlunoId(aluno.id);
                          setShowModalBloco6(true);
                        }}
                      >
                        <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
                        Agendar Bloco 6
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ABA 3: LEMBRETES WHATSAPP */}
      {activeTab === 'lembretes' && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Fila de Lembretes 24h (WhatsApp)</CardTitle>
              <CardDescription>Sessões futuras pendentes de envio de lembrete, ordenadas por proximidade.</CardDescription>
            </div>
            <Badge variant="warning" className="tabular-nums">{lembretesPendentes.length} pendentes</Badge>
          </CardHeader>
          <CardContent>
            {lembretesPendentes.length === 0 ? (
              <EmptyState
                icon={<CheckCheck className="w-5 h-5 text-success-dot" strokeWidth={1.75} />}
                title="Todos os lembretes foram enviados"
                description="Não há agendamentos futuros pendentes de lembrete 24h."
              />
            ) : (
              <div className="divide-y divide-border-subtle border border-border-subtle rounded-card overflow-hidden">
                {lembretesPendentes.map((ag) => {
                  const aluno = alunos.find((a) => a.id === ag.alunoId);
                  if (!aluno) return null;
                  return (
                    <div key={ag.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface hover:bg-subtle/40">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-foreground truncate">{aluno.nome}</div>
                        <div className="text-xs text-foreground-muted mt-0.5 tabular-nums">
                          {formatarDataAgenda(ag.data).textoCurto} · {ag.horarioInicio}–{ag.horarioFim} · {ag.sala}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            const { link } = enviarLembreteWhatsApp(ag.id);
                            window.open(link, '_blank', 'noopener,noreferrer');
                          }}
                        >
                          <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                          WhatsApp Web
                        </Button>
                        <Button
                          variant="primary"
                          size="xs"
                          loading={disparandoAgId === ag.id}
                          disabled={disparandoAgId !== null && disparandoAgId !== ag.id}
                          onClick={() => handleDispararLembreteDireto(ag, aluno)}
                        >
                          <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Disparar API
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ABA 4: ALUNOS & SIG */}
      {activeTab === 'alunos' && (
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none" strokeWidth={1.75} />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome, negócio ou código SIG..."
                className="pl-8 h-8"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {([
                { id: 'todos', label: 'Todos' },
                { id: 'pendentes_sig', label: `Pendências SIG (${alunosPendentesSIG.length})` },
                { id: 'em_risco', label: 'Em Risco' },
                { id: 'desligados', label: 'Desligados' },
                { id: 'confirmados', label: 'Confirmados' },
              ] as const).map((f) => (
                <Button
                  key={f.id}
                  variant={filtroTabela === f.id ? 'primary' : 'outline'}
                  size="xs"
                  onClick={() => setFiltroTabela(f.id)}
                >
                  {f.label}
                </Button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {alunosFiltrados.length === 0 ? (
              <div className="p-6">
                <EmptyState title="Nenhum empreendedor encontrado" description="Tente ajustar a busca ou o filtro selecionado." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="bg-subtle/60 text-foreground-muted border-b border-border-subtle">
                    <tr>
                      <th className="py-2.5 px-4">Empreendedor</th>
                      <th className="py-2.5 px-4">Status / Trilha</th>
                      <th className="py-2.5 px-4">Assiduidade</th>
                      <th className="py-2.5 px-4">Sincronização SIG</th>
                      <th className="py-2.5 px-4 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {alunosFiltrados.map((a) => {
                      const indisponivelAgendar =
                        a.statusPrograma === 'Desligado' ||
                        a.statusPrograma === 'Concluído' ||
                        a.statusPrograma === 'MEI Formalizado';
                      return (
                        <tr key={a.id} className="hover:bg-subtle/40">
                          <td className="py-3 px-4 max-w-[220px]">
                            <div className="font-medium text-foreground truncate">{a.nome}</div>
                            <div className="text-[11px] text-foreground-muted truncate">{a.negocio} · {a.whatsapp}</div>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={a.statusPrograma === 'Desligado' ? 'danger' : a.statusPrograma === 'Concluído' || a.statusPrograma === 'MEI Formalizado' ? 'success' : 'neutral'}>
                              {a.statusPrograma}
                            </Badge>
                            <div className="text-[11px] text-foreground-muted mt-0.5">{a.trilha || 'Sem trilha'}</div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <Badge variant={a.totalFaltas >= 2 ? 'danger' : a.totalFaltas === 1 ? 'warning' : 'neutral'}>
                                {a.totalFaltas}/2 faltas
                              </Badge>
                              <Badge variant={a.totalReagendamentos >= 3 ? 'danger' : a.totalReagendamentos === 2 ? 'warning' : 'neutral'}>
                                {a.totalReagendamentos}/3 reag.
                              </Badge>
                            </div>
                          </td>
                          <td className="py-3 px-4 min-w-[200px]">
                            <Select
                              value={a.statusSincronizacaoSIG || 'pendente_abertura'}
                              onChange={(e) => atualizarStatusSIG(a.id, e.target.value as StatusSincronizacaoSIG)}
                              className="h-8 text-xs"
                            >
                              <option value="pendente_abertura">Pendente Abertura</option>
                              <option value="sincronizado">Sincronizado</option>
                              <option value="pendente_ajuste_data">Ajuste de Data</option>
                              <option value="pendente_encerramento">Encerramento</option>
                            </Select>
                            {a.codigoTurmaSIG && (
                              <div className="text-[10px] font-mono text-foreground-muted mt-1 truncate">
                                {a.codigoTurmaSIG}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => {
                                  setTemplateWhatsAppAluno(a);
                                  setTipoTemplateWA('lembrete');
                                  setShowModalWhatsApp(true);
                                }}
                                title="Enviar WhatsApp"
                              >
                                <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
                              </Button>
                              <Button
                                variant="outline"
                                size="xs"
                                disabled={indisponivelAgendar}
                                title={indisponivelAgendar ? `Indisponível (${a.statusPrograma})` : 'Agendar sessão'}
                                onClick={() => {
                                  setNovoAlunoId(a.id);
                                  setShowModalAgendamento(true);
                                }}
                              >
                                Agendar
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

      {/* MODAL NOVO AGENDAMENTO */}
      <Dialog
        open={showModalAgendamento}
        onOpenChange={setShowModalAgendamento}
        title="Novo Agendamento Individual"
        description="Validação automática de bloqueios, conflitos de horário e limite de faltas."
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowModalAgendamento(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" type="submit" form="form-agendamento">Confirmar Agendamento</Button>
          </>
        }
      >
        <form id="form-agendamento" onSubmit={handleSalvarAgendamento} className="space-y-3.5">
          <div className="min-w-0">
            <Label htmlFor="ag-aluno">Empreendedor</Label>
            <Select id="ag-aluno" value={novoAlunoId} onChange={(e) => setNovoAlunoId(e.target.value)} className="w-full max-w-full min-w-0 truncate">
              {alunos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome} — {a.negocio} ({a.statusPrograma})
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ag-cons">Consultora</Label>
              <Select id="ag-cons" value={novoConsultorId} onChange={(e) => handleConsultorAgendamentoChange(e.target.value)}>
                {consultorasAtendimento.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome} ({c.turnoPadrao})</option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="ag-tipo">Tipo de Sessão</Label>
              <Select id="ag-tipo" value={novoTipo} onChange={(e) => handleTipoChange(e.target.value as TipoSessao)}>
                <option value="triagem">Entrevista de Triagem (1h)</option>
                <option value="diagnostico_1h">Diagnóstico Inicial (1h)</option>
                <option value="mentoria_2h">Mentoria de Negócios (2h)</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="ag-data">Data</Label>
              <Input id="ag-data" type="date" min={hojeISO} value={novaData} onChange={(e) => setNovaData(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="ag-ini">Início</Label>
              <Input id="ag-ini" type="time" value={novoInicio} onChange={(e) => handleInicioChange(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="ag-fim">Fim</Label>
              <Input id="ag-fim" type="time" value={novoFim} onChange={(e) => setNovoFim(e.target.value)} required />
            </div>
          </div>
          <div>
            <Label htmlFor="ag-sala">Sala</Label>
            <Input id="ag-sala" value={novaSala} onChange={(e) => setNovaSala(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="ag-obs">Observações (opcional)</Label>
            <Textarea id="ag-obs" value={novasNotas} onChange={(e) => setNovasNotas(e.target.value)} placeholder="Notas para a consultora..." />
          </div>
        </form>
      </Dialog>

      {/* MODAL BLOCO DE 6 SESSÕES */}
      <Dialog
        open={showModalBloco6}
        onOpenChange={setShowModalBloco6}
        title="Agendamento em Bloco — 6 Sessões da Trilha"
        description="Configure a consultora, a sequência quinzenal completa e personalize datas individuais se necessário."
        maxWidth="2xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowModalBloco6(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" type="submit" form="form-bloco6">Agendar 6 Encontros</Button>
          </>
        }
      >
        <form id="form-bloco6" onSubmit={handleCriarBloco6} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="min-w-0">
              <Label>Empreendedor</Label>
              <Select value={blocoAlunoId} onChange={(e) => setBlocoAlunoId(e.target.value)} className="w-full max-w-full min-w-0 truncate">
                {alunos.filter((a) => a.statusPrograma !== 'Desligado').map((a) => (
                  <option key={a.id} value={a.id}>{a.nome} — {a.negocio}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Consultora Padrão</Label>
              <Select value={blocoConsultorId} onChange={(e) => handleBlocoConsultorChange(e.target.value)}>
                {consultorasAtendimento.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome} ({c.turnoPadrao})</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Trilha do Programa</Label>
              <Select
                value={blocoTrilha}
                onChange={(e) => {
                  const t = e.target.value as Trilha;
                  setBlocoTrilha(t);
                  recalcularSequenciaQuinzenal(t);
                }}
              >
                <option value="Trilha 1: Estruturando o Plano do Negócio">Trilha 1: Estruturando o Plano do Negócio</option>
                <option value="Trilha 2: Empreendendo um Pequeno Negócio">Trilha 2: Empreendendo um Pequeno Negócio</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
            <div>
              <Label>Data Base (E1)</Label>
              <Input type="date" min={hojeISO} value={blocoDataInicio} onChange={(e) => setBlocoDataInicio(e.target.value)} />
            </div>
            <div>
              <Label>Início</Label>
              <Input type="time" value={blocoHorarioInicio} onChange={(e) => setBlocoHorarioInicio(e.target.value)} />
            </div>
            <div>
              <Label>Fim</Label>
              <Input type="time" value={blocoHorarioFim} onChange={(e) => setBlocoHorarioFim(e.target.value)} />
            </div>
            <Button variant="secondary" size="md" onClick={() => recalcularSequenciaQuinzenal()}>
              Recalcular Datas
            </Button>
          </div>

          <div className="divide-y divide-border-subtle border border-border-subtle rounded-card overflow-hidden">
            {sessoesCustom.map((s, idx) => (
              <div key={s.numero} className="p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-surface">
                <div className="sm:col-span-5 text-xs font-medium text-foreground truncate">{s.tema}</div>
                <div className="sm:col-span-3">
                  <Input
                    type="date"
                    min={hojeISO}
                    value={s.data}
                    onChange={(e) => atualizarSessaoCustom(idx, 'data', e.target.value)}
                    className="h-8"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    type="time"
                    value={s.horarioInicio}
                    onChange={(e) => atualizarSessaoCustom(idx, 'horarioInicio', e.target.value)}
                    className="h-8"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Select
                    value={s.consultorId}
                    onChange={(e) => atualizarSessaoCustom(idx, 'consultorId', e.target.value)}
                    className="h-8"
                  >
                    {consultorasAtendimento.map((c) => (
                      <option key={c.id} value={c.id}>{c.nome.split(' ')[0]}</option>
                    ))}
                  </Select>
                </div>
              </div>
            ))}
          </div>
        </form>
      </Dialog>

      {/* MODAL NOVO ALUNO */}
      <Dialog
        open={showModalNovoAluno}
        onOpenChange={setShowModalNovoAluno}
        title="Cadastro de Empreendedor (Balcão)"
        description="Após o cadastro, o acesso ao Portal e o agendamento de triagem são preparados automaticamente."
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowModalNovoAluno(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" type="submit" form="form-novo-aluno">Cadastrar e Agendar</Button>
          </>
        }
      >
        <form id="form-novo-aluno" onSubmit={handleSalvarNovoAluno} className="space-y-3.5">
          <div>
            <Label>Nome completo</Label>
            <Input value={nomeNovo} onChange={(e) => setNomeNovo(e.target.value)} placeholder="Ex.: Maria Clara Souza" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>WhatsApp (com DDD)</Label>
              <Input value={whatsNovo} onChange={(e) => setWhatsNovo(e.target.value)} placeholder="75999990000" required />
            </div>
            <div>
              <Label>E-mail</Label>
              <Input type="email" value={emailNovo} onChange={(e) => setEmailNovo(e.target.value)} placeholder="opcional@email.com" />
            </div>
          </div>
          <div>
            <Label>Nome do Empreendimento</Label>
            <Input value={negocioNovo} onChange={(e) => setNegocioNovo(e.target.value)} placeholder="Ex.: Doceria Sabor da Bahia" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Ramo de Atividade</Label>
              <SearchableSelect value={ramoNovo} onChange={setRamoNovo} options={RAMOS_ATIVIDADE_OPCOES} placeholder="Selecione o ramo..." />
            </div>
            <div>
              <Label>Situação MEI</Label>
              <Select value={meiNovo} onChange={(e) => setMeiNovo(e.target.value as StatusMEI)}>
                <option value="Informal / Sem CNPJ">Informal / Sem CNPJ</option>
                <option value="Em Análise / Documentação">Em Análise / Documentação</option>
                <option value="MEI Aberto e Ativo">MEI Aberto e Ativo</option>
                <option value="Desistência / Sem Interesse">Desistência / Sem Interesse</option>
              </Select>
            </div>
          </div>
        </form>
      </Dialog>

      {/* MODAL REAGENDAMENTO */}
      <Dialog
        open={!!reagendandoAgId}
        onOpenChange={(open) => !open && setReagendandoAgId(null)}
        title="Reagendar Atendimento"
        description={
          agendamentoEmReagendamento && alunoEmReagendamento
            ? `${alunoEmReagendamento.nome} · Original: ${formatarDataAgenda(agendamentoEmReagendamento.data).textoCurto} (${agendamentoEmReagendamento.horarioInicio}–${agendamentoEmReagendamento.horarioFim})`
            : 'Escolha entre reagendamento individual ou deslocamento em cascata das sessões futuras.'
        }
        maxWidth="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setReagendandoAgId(null)}>Cancelar</Button>
            <Button variant="primary" size="sm" onClick={handleExecutarReagendamento}>Confirmar Reagendamento</Button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div>
            <Label>Nova Data</Label>
            <Input type="date" min={hojeISO} value={reagendarData} onChange={(e) => setReagendarData(e.target.value)} />
          </div>
          {!reagendarEmCascataAtivo && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Início</Label>
                <Input type="time" value={reagendarInicio} onChange={(e) => setReagendarInicio(e.target.value)} />
              </div>
              <div>
                <Label>Fim</Label>
                <Input type="time" value={reagendarFim} onChange={(e) => setReagendarFim(e.target.value)} />
              </div>
            </div>
          )}
          <label className="flex items-start gap-2.5 p-3 rounded-control border border-border-subtle bg-subtle/40 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={reagendarEmCascataAtivo}
              onChange={(e) => setReagendarEmCascataAtivo(e.target.checked)}
              className="mt-0.5 accent-accent"
            />
            <span>
              <strong className="text-foreground block">Reagendar em cascata</strong>
              <span className="text-foreground-muted">Desloca automaticamente todos os encontros futuros deste empreendedor e sinaliza ajuste no SIG.</span>
            </span>
          </label>
        </div>
      </Dialog>

      {/* MODAL WHATSAPP */}
      <Dialog
        open={showModalWhatsApp}
        onOpenChange={setShowModalWhatsApp}
        title={`Mensagem WhatsApp — ${templateWhatsAppAluno?.nome || ''}`}
        description="Selecione o modelo oficial, copie ou dispare automaticamente via API."
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={copiarTextoWhatsApp}>
              {copiadoWA ? <Check className="w-3.5 h-3.5" strokeWidth={1.75} /> : <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />}
              {copiadoWA ? 'Copiado' : 'Copiar Texto'}
            </Button>
            <Button variant="primary" size="sm" loading={isDisparandoModalWA} onClick={handleDispararWhatsAppAutomatico}>
              <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
              Disparar via API
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {([
              { id: 'lembrete', label: 'Lembrete 24h' },
              { id: 'resgate', label: 'Resgate Passivo' },
              { id: 'reagendamento', label: 'Reagendamento' },
              { id: 'falta', label: 'Aviso de Falta' },
            ] as const).map((t) => (
              <Button
                key={t.id}
                variant={tipoTemplateWA === t.id ? 'primary' : 'outline'}
                size="xs"
                onClick={() => setTipoTemplateWA(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </div>
          <Textarea value={textoWhatsAppGerado} readOnly rows={5} className="bg-subtle/40" />
        </div>
      </Dialog>
    </div>
  );
};
