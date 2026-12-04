import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useApp, normalizeConsultorId } from '../context/AppContext';
import { StatusMEI } from '../types';
import { formatarDataAgenda } from '../utils/dateUtils';
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  Dialog, EmptyState, Input, Label, PageHeader, Select, StatCard, Textarea
} from '../components/ui';
import { cn, formatarStatusAgendamento, formatarDataBR, formatarTipoSessao } from '../lib/utils';
import {
  BookOpen, Calendar, CheckCircle2, FileText, Send,
  HelpCircle, FileUp, Download, Check, X, Award,
  Users, Plus, ExternalLink, Clock, Copy, Info, MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';

export const AlineView: React.FC = () => {
  const {
    role, currentUser,
    alunos, agendamentos, diarios, duvidas, materiais,
    selectedAlunoId, setSelectedAlunoId,
    salvarDiarioDeBordo, responderDuvida, adicionarMaterial,
    marcarPresenca, anexarPdfDiagnostico,
    dispararMensagemWhatsApp, enviarMensagemConsultora,
    activeTab, setActiveTab,
  } = useApp();

  const isLaize = role === 'laize' || currentUser?.role === 'laize';
  const consultorIdAtivo = isLaize ? 'c2' : 'c1';
  const consultorNome = isLaize ? 'Laize Oliveira' : 'Aline Silva';
  const consultorTurno = isLaize ? 'Turno Noite (18h–22h)' : 'Turno Tarde (13h–17h)';
  const consultorEspecialidade = isLaize
    ? 'Modelo de Negócios, Validação e Vendas'
    : 'Finanças, Custos e Precificação';

  const alunoAtual = alunos.find((a) => a.id === selectedAlunoId) || alunos[0] || null;
  const diariosDoAluno = alunoAtual ? diarios.filter((d) => d.alunoId === alunoAtual.id) : [];
  const jaTemTriagem = diariosDoAluno.some((d) => d.numeroEncontro === 0);

  // Formulário Diário de Bordo (sincronizado automaticamente ao trocar de aluno)
  const [novoEncontroNum, setNovoEncontroNum] = useState<number>(() =>
    alunoAtual ? Math.min(6, Math.max(1, alunoAtual.encontrosRealizados + 1)) : 1
  );
  const [novoDiagnostico, setNovoDiagnostico] = useState('');
  const [novasOrientacoes, setNovasOrientacoes] = useState('');
  const [novaTarefa, setNovaTarefa] = useState('');
  const [statusTarefaAnt, setStatusTarefaAnt] = useState<'cumprida' | 'em_andamento' | 'pendente'>('cumprida');
  const [novoStatusMei, setNovoStatusMei] = useState<StatusMEI>(
    alunoAtual?.statusMei || 'Informal / Sem CNPJ'
  );
  const [novosPassos, setNovosPassos] = useState('');

  // Métricas de Saída (E6) — iniciam vazias (sem dados fictícios pré-preenchidos)
  const [fatInicial, setFatInicial] = useState('');
  const [fatFinal, setFatFinal] = useState('');
  const [lucroFinal, setLucroFinal] = useState('');

  // Sincroniza Status MEI e número sugerido do encontro sempre que o aluno selecionado mudar
  useEffect(() => {
    if (alunoAtual) {
      setNovoStatusMei(alunoAtual.statusMei || 'Informal / Sem CNPJ');
      setNovoEncontroNum(Math.min(6, Math.max(1, alunoAtual.encontrosRealizados + 1)));
    }
  }, [alunoAtual?.id, alunoAtual?.statusMei, alunoAtual?.encontrosRealizados]);

  // Upload PDF Diagnóstico (exige seleção de arquivo real)
  const [modalUploadPdf, setModalUploadPdf] = useState(false);
  const [pdfNome, setPdfNome] = useState('');
  const [pdfTamanho, setPdfTamanho] = useState('');
  const [pdfDataUrl, setPdfDataUrl] = useState('');
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Entrevista de Triagem (inicia vazia para evitar salvamento acidental de texto fictício)
  const [triagemRamo, setTriagemRamo] = useState('');
  const [triagemTempoNegocio, setTriagemTempoNegocio] = useState('');
  const [triagemContasSeparadas, setTriagemContasSeparadas] = useState('');
  const [triagemMaiorDor, setTriagemMaiorDor] = useState('');
  const [triagemExpectativa, setTriagemExpectativa] = useState('');
  const [triagemEncaminhamento, setTriagemEncaminhamento] = useState('');

  // Filtros de Grade, Dúvidas e Materiais
  const [filtroGrade, setFiltroGrade] = useState<'todas' | 'pendentes' | 'finalizadas'>('todas');
  const [filtroDuvidas, setFiltroDuvidas] = useState<'todas' | 'abertas' | 'respondidas'>('todas');
  const [filtroCategoriaMaterial, setFiltroCategoriaMaterial] = useState<string>('todas');

  // Dúvidas
  const [respostaTexto, setRespostaTexto] = useState<Record<string, string>>({});

  // Enviar Mensagem para o Mentorado (WhatsApp API + Portal do Mentorado)
  const [showModalMensagem, setShowModalMensagem] = useState(false);
  const [msgAlunoId, setMsgAlunoId] = useState<string>(alunoAtual?.id || alunos[0]?.id || '');
  const [msgAssunto, setMsgAssunto] = useState('Acompanhamento de Mentoria');
  const [msgTexto, setMsgTexto] = useState('');
  const [msgEnviarWhatsApp, setMsgEnviarWhatsApp] = useState(true);
  const [msgEnviarPortal, setMsgEnviarPortal] = useState(true);
  const [isEnviandoMsg, setIsEnviandoMsg] = useState(false);

  const abrirModalMensagem = (targetAlunoId?: string) => {
    const idAlvo = targetAlunoId || alunoAtual?.id || alunos[0]?.id || '';
    setMsgAlunoId(idAlvo);
    setMsgAssunto('Acompanhamento de Mentoria');
    setMsgTexto('');
    setMsgEnviarWhatsApp(true);
    setMsgEnviarPortal(true);
    setShowModalMensagem(true);
  };

  const alunoDestinatarioMsg = alunos.find((a) => a.id === msgAlunoId) || alunoAtual;

  const aplicarModeloMensagem = (tipo: 'tarefa' | 'encontro' | 'mei' | 'incentivo') => {
    const nome = alunoDestinatarioMsg?.nome?.split(' ')[0] || 'Empreendedor(a)';
    if (tipo === 'tarefa') {
      setMsgAssunto('Acompanhamento de Tarefa');
      setMsgTexto(`Olá, ${nome}! Aqui é ${consultorNome} do Co.Nexo SENAC SAJ. Passando para saber como está o andamento da tarefa combinada no nosso último encontro. Se tiver qualquer dúvida, pode me responder por aqui!`);
    } else if (tipo === 'encontro') {
      setMsgAssunto('Lembrete do Próximo Encontro');
      setMsgTexto(`Olá, ${nome}! Aqui é ${consultorNome}. Lembrando da nossa próxima sessão de mentoria no Co.Nexo SENAC SAJ. Traga suas anotações e números atualizados do negócio para aproveitarmos ao máximo!`);
    } else if (tipo === 'mei') {
      setMsgAssunto('Orientação sobre Formalização MEI');
      setMsgTexto(`Olá, ${nome}! Aqui é ${consultorNome}. Como está o processo de formalização MEI do seu negócio? Caso precise de apoio com a documentação ou passo a passo no Portal do Empreendedor, me avise!`);
    } else {
      setMsgAssunto('Feedback da Mentoria');
      setMsgTexto(`Olá, ${nome}! Passando para parabenizar pela sua dedicação nos encontros do Co.Nexo. Continue aplicando as melhorias no seu negócio e conte comigo sempre que precisar!`);
    }
  };

  const handleEnviarMensagemMentorado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alunoDestinatarioMsg) {
      toast.error('Selecione um empreendedor destinatário.');
      return;
    }
    if (!msgTexto.trim()) {
      toast.error('Escreva a mensagem antes de enviar.');
      return;
    }
    if (!msgEnviarWhatsApp && !msgEnviarPortal) {
      toast.error('Selecione pelo menos um canal de envio (WhatsApp ou Portal).');
      return;
    }

    setIsEnviandoMsg(true);
    try {
      if (msgEnviarPortal) {
        enviarMensagemConsultora(
          alunoDestinatarioMsg.id,
          consultorIdAtivo,
          consultorNome,
          msgTexto.trim(),
          msgAssunto.trim()
        );
      }
      if (msgEnviarWhatsApp) {
        await dispararMensagemWhatsApp({
          alunoId: alunoDestinatarioMsg.id,
          texto: msgTexto.trim(),
          tipo: 'lembrete',
        });
      }
      const canais = [msgEnviarWhatsApp && 'WhatsApp', msgEnviarPortal && 'Portal do Mentorado']
        .filter(Boolean)
        .join(' e ');
      toast.success(`Mensagem enviada para ${alunoDestinatarioMsg.nome} via ${canais}!`);
      setShowModalMensagem(false);
      setMsgTexto('');
    } finally {
      setIsEnviandoMsg(false);
    }
  };

  // Novo Material
  const [showModalMaterial, setShowModalMaterial] = useState(false);
  const [novoMatTitulo, setNovoMatTitulo] = useState('');
  const [novoMatCat, setNovoMatCat] = useState<'Gestão Financeira' | 'Vendas & Clientes' | 'Formalização MEI' | 'Controles Diários'>('Gestão Financeira');
  const [novoMatDesc, setNovoMatDesc] = useState('');
  const [novoMatLink, setNovoMatLink] = useState('');
  const [novoMatDestinatarioId, setNovoMatDestinatarioId] = useState<string>('todos');

  const meusAgendamentos = useMemo(() => {
    const lista = agendamentos.filter((a) => normalizeConsultorId(a.consultorId) === consultorIdAtivo);
    const isPendente = (st: string) => st === 'agendado' || st === 'confirmado';
    return [...lista].sort((a, b) => {
      const aPend = isPendente(a.status);
      const bPend = isPendente(b.status);
      if (aPend && !bPend) return -1;
      if (!aPend && bPend) return 1;
      const keyA = `${a.data}T${a.horarioInicio}`;
      const keyB = `${b.data}T${b.horarioInicio}`;
      return aPend ? keyA.localeCompare(keyB) : keyB.localeCompare(keyA);
    });
  }, [agendamentos, consultorIdAtivo]);

  const gradePendentesCount = meusAgendamentos.filter((a) => a.status === 'agendado' || a.status === 'confirmado').length;
  const gradeFinalizadasCount = meusAgendamentos.length - gradePendentesCount;

  const agendamentosFiltradosGrade = meusAgendamentos.filter((ag) => {
    const isPend = ag.status === 'agendado' || ag.status === 'confirmado';
    if (filtroGrade === 'pendentes') return isPend;
    if (filtroGrade === 'finalizadas') return !isPend;
    return true;
  });

  const minhasSessoesRealizadas = meusAgendamentos.filter((a) => a.status === 'realizado');

  // Isolamento estrito de dúvidas por consultora (sem vazamento entre Aline e Laize)
  const minhasDuvidas = duvidas.filter((d) => normalizeConsultorId(d.consultorId) === consultorIdAtivo);
  const duvidasAbertasCount = minhasDuvidas.filter((d) => d.status === 'aberta').length;
  const duvidasRespondidasCount = minhasDuvidas.filter((d) => d.status === 'respondida').length;

  const duvidasFiltradas = minhasDuvidas.filter((d) => {
    if (filtroDuvidas === 'abertas') return d.status === 'aberta';
    if (filtroDuvidas === 'respondidas') return d.status === 'respondida';
    return true;
  });

  const materiaisFiltrados = materiais.filter(
    (m) => filtroCategoriaMaterial === 'todas' || m.categoria === filtroCategoriaMaterial
  );

  const alunoIdsConsultora = Array.from(new Set(meusAgendamentos.map((a) => a.alunoId)));
  const meusAlunos = alunos.filter((a) => alunoIdsConsultora.includes(a.id) || a.id === selectedAlunoId);
  const carteiraAlunos = meusAlunos.length > 0 ? meusAlunos : alunos;
  const totalHorasConsultora = minhasSessoesRealizadas.reduce(
    (acc, curr) => acc + (curr.tipo === 'triagem' ? 1 : curr.tipo === 'diagnostico_1h' ? 1 : 2),
    0
  );
  const meusMeisFormalizados = carteiraAlunos.filter(
    (a) => a.statusMei === 'MEI Aberto e Ativo' || a.statusPrograma === 'MEI Formalizado'
  ).length;
  const taxaMeiConsultora = carteiraAlunos.length > 0 ? Math.round((meusMeisFormalizados / carteiraAlunos.length) * 100) : 0;

  const meusDiarios = diarios.filter((d) => normalizeConsultorId(d.consultorId) === consultorIdAtivo);
  const tarefasCumpridasCount = meusDiarios.filter((d) => d.tarefaStatusAnterior === 'cumprida').length;
  const taxaTarefasLabel = meusDiarios.length > 0
    ? `${Math.round((tarefasCumpridasCount / meusDiarios.length) * 100)}%`
    : '—';

  const resetPdfModal = () => {
    setPdfNome('');
    setPdfTamanho('');
    setPdfDataUrl('');
    setIsDraggingPdf(false);
  };

  const processPdfFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      toast.error('Selecione um arquivo válido no formato PDF.');
      return;
    }
    setPdfNome(file.name);
    const sizeStr =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    setPdfTamanho(sizeStr);

    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) setPdfDataUrl(ev.target.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSalvarDiario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alunoAtual) {
      toast.error('Selecione um empreendedor.');
      return;
    }
    if (!novoDiagnostico.trim() || !novaTarefa.trim()) {
      toast.error('Preencha o resumo do diagnóstico e a tarefa para o próximo encontro.');
      return;
    }

    salvarDiarioDeBordo({
      alunoId: alunoAtual.id,
      consultorId: consultorIdAtivo,
      agendamentoId: `ag_mentoria_${Date.now()}`,
      numeroEncontro: novoEncontroNum,
      data: new Date().toISOString().split('T')[0],
      diagnosticoResumo: novoDiagnostico.trim(),
      orientacoesPrestadas: novasOrientacoes.trim(),
      tarefaProximoEncontro: novaTarefa.trim(),
      tarefaStatusAnterior: statusTarefaAnt,
      statusFormalizacaoMei: novoStatusMei,
      proximosPassos: novosPassos.trim(),
      metricasSaida:
        novoEncontroNum === 6
          ? {
              faturamentoInicial: fatInicial.trim() || undefined,
              faturamentoFinal: fatFinal.trim() || undefined,
              meiFormalizado: novoStatusMei === 'MEI Aberto e Ativo',
              lucroOrganizado: lucroFinal.trim() || undefined,
            }
          : undefined,
    });

    setNovoDiagnostico('');
    setNovasOrientacoes('');
    setNovaTarefa('');
    setNovosPassos('');
    setFatInicial('');
    setFatFinal('');
    setLucroFinal('');
  };

  const handleUploadPdfDiagnostico = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alunoAtual) return;
    if (!pdfDataUrl || !pdfNome.trim()) {
      toast.error('Selecione um arquivo PDF real antes de anexar ao prontuário.');
      return;
    }
    anexarPdfDiagnostico(alunoAtual.id, {
      nome: pdfNome.trim(),
      url: pdfDataUrl,
      dataUpload: new Date().toLocaleDateString('pt-BR'),
      tamanho: pdfTamanho || 'PDF',
    });
    setModalUploadPdf(false);
    resetPdfModal();
  };

  const handleSalvarTriagem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alunoAtual) return;
    if (!triagemMaiorDor.trim() || !triagemEncaminhamento.trim()) {
      toast.error('Preencha pelo menos a principal dor/gargalo e o encaminhamento oficial.');
      return;
    }
    salvarDiarioDeBordo({
      alunoId: alunoAtual.id,
      consultorId: consultorIdAtivo,
      agendamentoId: `ag_triagem_${Date.now()}`,
      numeroEncontro: 0,
      data: new Date().toISOString().split('T')[0],
      diagnosticoResumo: `[ENTREVISTA DE TRIAGEM] Ramo: ${triagemRamo.trim() || alunoAtual.ramo} | Tempo: ${triagemTempoNegocio.trim() || 'Não informado'} | Contas: ${triagemContasSeparadas.trim() || 'Não informado'} | Maior Dor: ${triagemMaiorDor.trim()} | Expectativa: ${triagemExpectativa.trim() || 'Não informada'}`,
      orientacoesPrestadas: `Encaminhamento: ${triagemEncaminhamento.trim()}`,
      tarefaProximoEncontro: 'Separar extratos e comprovantes de compras para a primeira sessão de mentoria (E1).',
      tarefaStatusAnterior: 'cumprida',
      statusFormalizacaoMei: alunoAtual.statusMei || 'Informal / Sem CNPJ',
      proximosPassos: 'Agendar bloco de 6 encontros quinzenais na recepção com Max.',
    });
    setTriagemRamo('');
    setTriagemTempoNegocio('');
    setTriagemContasSeparadas('');
    setTriagemMaiorDor('');
    setTriagemExpectativa('');
    setTriagemEncaminhamento('');
    toast.success('Entrevista de triagem salva e integrada ao prontuário.');
    setActiveTab('prontuario');
  };

  const handleSalvarMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoMatTitulo.trim() || !novoMatLink.trim()) {
      toast.error('Informe título e link/conteúdo do material.');
      return;
    }
    adicionarMaterial({
      titulo: novoMatTitulo.trim(),
      categoria: novoMatCat,
      descricao: novoMatDesc.trim(),
      linkOuTexto: novoMatLink.trim(),
      adicionadoPor: consultorNome,
      destinatarioAlunoId: novoMatDestinatarioId !== 'todos' ? novoMatDestinatarioId : undefined,
    });
    toast.success('Material de apoio publicado com sucesso.');
    setShowModalMaterial(false);
    setNovoMatTitulo('');
    setNovoMatDesc('');
    setNovoMatLink('');
    setNovoMatDestinatarioId('todos');
  };

  const tabs = [
    { id: 'prontuario', label: 'Prontuário & Diagnóstico', icon: <BookOpen className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'triagem', label: 'Entrevista de Triagem', icon: <FileText className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'grade', label: `Minha Grade (${gradePendentesCount})`, icon: <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'duvidas', label: `Dúvidas (${duvidasAbertasCount})`, icon: <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'materiais', label: 'Materiais de Apoio', icon: <FileUp className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  ];

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        eyebrow={`Consultoria de Negócios · ${consultorTurno} · ${consultorEspecialidade}`}
        title={`Estação de Mentoria — ${consultorNome}`}
        description="Prontuário único por empreendedor, anexo de diagnóstico em PDF, controle de presença e biblioteca de apoio."
        actions={
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="min-w-0 w-full sm:w-64">
              <Select
                value={alunoAtual?.id || ''}
                onChange={(e) => setSelectedAlunoId(e.target.value)}
                aria-label="Selecionar empreendedor"
                className="h-8 w-full max-w-full min-w-0 truncate"
              >
                {alunos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome} — {a.negocio}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              variant="primary"
              size="sm"
              className="shrink-0"
              onClick={() => abrirModalMensagem(alunoAtual?.id)}
            >
              <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
              Enviar Mensagem
            </Button>
          </div>
        }
      />

      {/* KPIs Clicáveis da Consultora */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Empreendedores na Carteira"
          value={carteiraAlunos.length}
          meta="Acompanhamento ativo"
          actionLabel="Prontuário"
          tone="accent"
          icon={<Users className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('prontuario')}
        />
        <StatCard
          label="Horas de Mentoria"
          value={`${totalHorasConsultora}h`}
          meta={`${minhasSessoesRealizadas.length} sessões realizadas`}
          actionLabel="Minha Grade"
          tone="neutral"
          icon={<Clock className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('grade')}
        />
        <StatCard
          label="Conversão MEI"
          value={`${taxaMeiConsultora}%`}
          meta={`${meusMeisFormalizados} formalizado(s)`}
          actionLabel="Ver ficha"
          tone="success"
          icon={<Award className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('prontuario')}
        />
        <StatCard
          label="Adesão às Tarefas"
          value={taxaTarefasLabel}
          meta={`${meusDiarios.length} registro(s) no diário`}
          actionLabel="Dúvidas"
          tone={meusDiarios.length > 0 ? 'success' : 'neutral'}
          icon={<CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />}
          onClick={() => setActiveTab('duvidas')}
        />
      </div>

      {/* Abas visíveis apenas no mobile (no desktop a Sidebar já provê navegação sem redundância) */}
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

      {/* ABA 1: PRONTUÁRIO & DIAGNÓSTICO */}
      {activeTab === 'prontuario' && alunoAtual && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Coluna Esquerda: Ficha + Novo Registro */}
          <div className="lg:col-span-7 space-y-4">
            <Card className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-semibold text-foreground truncate">{alunoAtual.nome}</h2>
                    <Badge variant={alunoAtual.statusPrograma === 'Desligado' ? 'danger' : 'accent'}>
                      {alunoAtual.statusPrograma}
                    </Badge>
                  </div>
                  <p className="text-xs text-foreground-muted truncate mt-0.5">
                    {alunoAtual.negocio} · {alunoAtual.ramo} · {alunoAtual.trilha || 'Trilha não definida'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <Badge variant={alunoAtual.statusMei === 'MEI Aberto e Ativo' ? 'success' : 'neutral'}>
                    {alunoAtual.statusMei}
                  </Badge>
                  <Badge variant={alunoAtual.totalFaltas > 0 ? 'warning' : 'neutral'}>
                    {alunoAtual.totalFaltas}/2 faltas
                  </Badge>
                </div>
              </div>

              {/* PDF de Diagnóstico Anexado */}
              <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-control bg-subtle/50 border border-border-subtle">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-accent-soft-text shrink-0" strokeWidth={1.75} />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-foreground truncate">
                      {alunoAtual.diagnosticoPdf?.nome || 'Nenhum diagnóstico em PDF anexado'}
                    </div>
                    <div className="text-[11px] text-foreground-muted">
                      {alunoAtual.diagnosticoPdf
                        ? `Enviado em ${alunoAtual.diagnosticoPdf.dataUpload} · ${alunoAtual.diagnosticoPdf.tamanho || 'PDF'}`
                        : 'Anexe o PDF do diagnóstico inicial para liberar ao empreendedor.'}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {alunoAtual.diagnosticoPdf && (
                    <a
                      href={alunoAtual.diagnosticoPdf.url}
                      download={alunoAtual.diagnosticoPdf.nome}
                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-control border border-border-subtle bg-surface text-xs font-medium text-foreground hover:bg-subtle"
                    >
                      <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Baixar
                    </a>
                  )}
                  <Button variant="outline" size="xs" onClick={() => setModalUploadPdf(true)}>
                    <FileUp className="w-3.5 h-3.5" strokeWidth={1.75} />
                    {alunoAtual.diagnosticoPdf ? 'Substituir PDF' : 'Anexar PDF'}
                  </Button>
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Registrar Encontro no Diário de Bordo</CardTitle>
                  <CardDescription>Evolução, tarefa combinada e métricas de saída no Encontro 6.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSalvarDiario} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <Label>Encontro</Label>
                      <Select value={novoEncontroNum} onChange={(e) => setNovoEncontroNum(Number(e.target.value))}>
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <option key={n} value={n}>Encontro {n} {n === 6 ? '(Fechamento)' : ''}</option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <Label>Tarefa Anterior</Label>
                      <Select value={statusTarefaAnt} onChange={(e) => setStatusTarefaAnt(e.target.value as any)}>
                        <option value="cumprida">Cumprida</option>
                        <option value="em_andamento">Em Andamento</option>
                        <option value="pendente">Pendente</option>
                      </Select>
                    </div>
                    <div>
                      <Label>Situação MEI</Label>
                      <Select value={novoStatusMei} onChange={(e) => setNovoStatusMei(e.target.value as StatusMEI)}>
                        <option value="Informal / Sem CNPJ">Informal / Sem CNPJ</option>
                        <option value="Em Análise / Documentação">Em Análise / Documentação</option>
                        <option value="MEI Aberto e Ativo">MEI Aberto e Ativo</option>
                        <option value="Desistência / Sem Interesse">Desistência / Sem Interesse</option>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label>Resumo / Diagnóstico do Encontro</Label>
                    <Textarea
                      value={novoDiagnostico}
                      onChange={(e) => setNovoDiagnostico(e.target.value)}
                      placeholder="Principais pontos observados no negócio..."
                      required
                    />
                  </div>

                  <div>
                    <Label>Orientações Prestadas</Label>
                    <Textarea
                      value={novasOrientacoes}
                      onChange={(e) => setNovasOrientacoes(e.target.value)}
                      placeholder="Recomendações práticas de precificação, vendas ou gestão..."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label>Tarefa para o Próximo Encontro</Label>
                      <Input
                        value={novaTarefa}
                        onChange={(e) => setNovaTarefa(e.target.value)}
                        placeholder="Ex.: Registrar entradas e saídas por 14 dias"
                        required
                      />
                    </div>
                    <div>
                      <Label>Próximos Passos</Label>
                      <Input
                        value={novosPassos}
                        onChange={(e) => setNovosPassos(e.target.value)}
                        placeholder="Ex.: Validar margem de lucro no E3"
                      />
                    </div>
                  </div>

                  {novoEncontroNum === 6 && (
                    <div className="p-3.5 rounded-card border border-accent-soft-border bg-accent-soft/40 space-y-3">
                      <div className="text-xs font-semibold text-foreground">Métricas de Saída — Encerramento (Encontro 6)</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <Label>Faturamento Inicial</Label>
                          <Input value={fatInicial} onChange={(e) => setFatInicial(e.target.value)} placeholder="Ex.: R$ 2.400,00 / mês" />
                        </div>
                        <div>
                          <Label>Faturamento Final</Label>
                          <Input value={fatFinal} onChange={(e) => setFatFinal(e.target.value)} placeholder="Ex.: R$ 4.850,00 / mês" />
                        </div>
                        <div className="sm:col-span-2">
                          <Label>Evolução de Lucro / Margem</Label>
                          <Input value={lucroFinal} onChange={(e) => setLucroFinal(e.target.value)} placeholder="Ex.: Margem passou de 12% para 34%" />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-foreground-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={novoStatusMei === 'MEI Aberto e Ativo'}
                          onChange={(e) =>
                            setNovoStatusMei(e.target.checked ? 'MEI Aberto e Ativo' : 'Em Análise / Documentação')
                          }
                          className="accent-accent"
                        />
                        <span>Empreendedor formalizado como MEI ao final da trilha (sincronizado com Situação MEI)</span>
                      </label>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <Button type="submit" variant="primary" size="sm">
                      Salvar no Prontuário
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Coluna Direita: Histórico do Prontuário */}
          <Card className="lg:col-span-5 h-fit">
            <CardHeader>
              <div>
                <CardTitle>Histórico do Diário ({diariosDoAluno.length})</CardTitle>
                <CardDescription>Linha do tempo de registros pedagógicos.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {diariosDoAluno.length === 0 ? (
                <EmptyState
                  title="Sem registros no diário"
                  description="Preencha o formulário ao lado para iniciar o prontuário deste empreendedor."
                />
              ) : (
                diariosDoAluno.map((d) => (
                  <div key={d.id} className="p-3.5 rounded-card border border-border-subtle bg-subtle/30 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="accent">
                        {d.numeroEncontro === 0 ? 'Triagem' : `Encontro ${d.numeroEncontro}`}
                      </Badge>
                      <span className="text-[11px] font-mono text-foreground-muted tabular-nums">{formatarDataBR(d.data)}</span>
                    </div>
                    <p className="text-foreground leading-relaxed">{d.diagnosticoResumo}</p>
                    {d.tarefaProximoEncontro && (
                      <div className="pt-2 border-t border-border-subtle text-[11px] text-foreground-secondary flex items-start justify-between gap-2">
                        <div>
                          <strong className="text-foreground">Tarefa:</strong> {d.tarefaProximoEncontro}
                        </div>
                        <Badge
                          variant={
                            d.tarefaStatusAnterior === 'cumprida'
                              ? 'success'
                              : d.tarefaStatusAnterior === 'em_andamento'
                              ? 'warning'
                              : 'neutral'
                          }
                          className="shrink-0"
                        >
                          {d.tarefaStatusAnterior === 'cumprida'
                            ? 'Cumprida'
                            : d.tarefaStatusAnterior === 'em_andamento'
                            ? 'Em andamento'
                            : 'Pendente'}
                        </Badge>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ABA 2: TRIAGEM */}
      {activeTab === 'triagem' && alunoAtual && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Entrevista de Triagem (45 min) — {alunoAtual.nome}</CardTitle>
              <CardDescription>
                {alunoAtual.negocio} · {alunoAtual.ramo} · WhatsApp: {alunoAtual.whatsapp}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {jaTemTriagem && (
              <div className="p-3 rounded-control bg-accent-soft/50 border border-accent-soft-border flex items-start gap-2.5 text-xs text-foreground">
                <Info className="w-4 h-4 text-accent-soft-text shrink-0 mt-0.5" strokeWidth={1.75} />
                <div>
                  <span className="font-semibold">Este empreendedor já possui uma Entrevista de Triagem registrada.</span>{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('prontuario')}
                    className="underline text-accent-soft-text font-medium cursor-pointer"
                  >
                    Ver no Prontuário
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSalvarTriagem} className="space-y-3.5 max-w-3xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Ramo de Atividade</Label>
                  <Input value={triagemRamo} onChange={(e) => setTriagemRamo(e.target.value)} placeholder={`Ex.: ${alunoAtual.ramo || 'Alimentação / Gastronomia'}`} />
                </div>
                <div>
                  <Label>Tempo de Operação</Label>
                  <Input value={triagemTempoNegocio} onChange={(e) => setTriagemTempoNegocio(e.target.value)} placeholder="Ex.: 1 ano e meio" />
                </div>
              </div>
              <div>
                <Label>Separação de Contas (PF vs PJ)</Label>
                <Input value={triagemContasSeparadas} onChange={(e) => setTriagemContasSeparadas(e.target.value)} placeholder="Ex.: Não (mistura conta pessoal e negócio)" />
              </div>
              <div>
                <Label>Principal Dor / Gargalo Atual</Label>
                <Textarea value={triagemMaiorDor} onChange={(e) => setTriagemMaiorDor(e.target.value)} placeholder="Ex.: Dificuldade em formar preço e controlar caixa..." required />
              </div>
              <div>
                <Label>Expectativa com o Programa</Label>
                <Textarea value={triagemExpectativa} onChange={(e) => setTriagemExpectativa(e.target.value)} placeholder="Ex.: Organizar finanças, definir pró-labore e formalizar MEI..." />
              </div>
              <div>
                <Label>Encaminhamento Oficial</Label>
                <Input value={triagemEncaminhamento} onChange={(e) => setTriagemEncaminhamento(e.target.value)} placeholder="Ex.: Apto para Trilha de 6 Encontros Co.Nexo" required />
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="sm">
                  Salvar Triagem no Prontuário
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* ABA 3: MINHA GRADE */}
      {activeTab === 'grade' && (
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div>
              <CardTitle>Minha Grade de Atendimentos ({agendamentosFiltradosGrade.length})</CardTitle>
              <CardDescription>Sessões pendentes ordenadas por proximidade. Registre presença ou falta com um clique.</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant={filtroGrade === 'todas' ? 'primary' : 'outline'} size="xs" onClick={() => setFiltroGrade('todas')}>
                Todas ({meusAgendamentos.length})
              </Button>
              <Button variant={filtroGrade === 'pendentes' ? 'primary' : 'outline'} size="xs" onClick={() => setFiltroGrade('pendentes')}>
                Pendentes ({gradePendentesCount})
              </Button>
              <Button variant={filtroGrade === 'finalizadas' ? 'primary' : 'outline'} size="xs" onClick={() => setFiltroGrade('finalizadas')}>
                Finalizadas ({gradeFinalizadasCount})
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {agendamentosFiltradosGrade.length === 0 ? (
              <div className="p-6">
                <EmptyState title="Nenhum atendimento neste filtro" description="Os agendamentos atribuídos ao seu turno aparecerão aqui." />
              </div>
            ) : (
              <div className="divide-y divide-border-subtle">
                {agendamentosFiltradosGrade.map((ag) => {
                  const aluno = alunos.find((a) => a.id === ag.alunoId);
                  return (
                    <div key={ag.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-subtle/40">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground truncate">{aluno?.nome || 'Empreendedor'}</span>
                          <Badge variant="neutral">{formatarTipoSessao(ag.tipo)}</Badge>
                          <Badge variant={ag.status === 'realizado' || ag.status === 'confirmado' ? 'success' : ag.status === 'falta_injustificada' || ag.status === 'cancelado_menos_24h' ? 'danger' : 'warning'} dot>
                            {formatarStatusAgendamento(ag.status)}
                          </Badge>
                        </div>
                        <div className="text-xs text-foreground-muted mt-0.5 tabular-nums">
                          {formatarDataAgenda(ag.data).textoCurto} · {ag.horarioInicio}–{ag.horarioFim} · {ag.sala}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => abrirModalMensagem(aluno?.id)}
                        >
                          <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Mensagem
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            if (aluno) setSelectedAlunoId(aluno.id);
                            setActiveTab('prontuario');
                          }}
                        >
                          Prontuário
                        </Button>
                        {(ag.status === 'agendado' || ag.status === 'confirmado') && (
                          <>
                            <Button variant="primary" size="xs" onClick={() => marcarPresenca(ag.id, 'realizado')}>
                              <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                              Presente
                            </Button>
                            <Button variant="danger" size="xs" onClick={() => marcarPresenca(ag.id, 'falta_injustificada')}>
                              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                              Falta
                            </Button>
                          </>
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

      {/* ABA 4: DÚVIDAS DOS ALUNOS */}
      {activeTab === 'duvidas' && (
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div>
              <CardTitle>Canal de Dúvidas dos Mentorados ({duvidasFiltradas.length})</CardTitle>
              <CardDescription>Perguntas direcionadas à sua carteira ({consultorNome}).</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant={filtroDuvidas === 'todas' ? 'primary' : 'outline'} size="xs" onClick={() => setFiltroDuvidas('todas')}>
                Todas ({minhasDuvidas.length})
              </Button>
              <Button variant={filtroDuvidas === 'abertas' ? 'primary' : 'outline'} size="xs" onClick={() => setFiltroDuvidas('abertas')}>
                Abertas ({duvidasAbertasCount})
              </Button>
              <Button variant={filtroDuvidas === 'respondidas' ? 'primary' : 'outline'} size="xs" onClick={() => setFiltroDuvidas('respondidas')}>
                Respondidas ({duvidasRespondidasCount})
              </Button>
              <Button variant="primary" size="xs" onClick={() => abrirModalMensagem(alunoAtual?.id)}>
                <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
                Nova Mensagem
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {duvidasFiltradas.length === 0 ? (
              <EmptyState title="Nenhuma dúvida neste filtro" description="Não há perguntas pendentes direcionadas a você no momento." />
            ) : (
              duvidasFiltradas.map((d) => {
                const aluno = alunos.find((a) => a.id === d.alunoId);
                return (
                  <div key={d.id} className="p-4 rounded-card border border-border-subtle bg-subtle/30 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-semibold text-foreground truncate">{aluno?.nome || 'Empreendedor'}</span>
                        <span className="text-[11px] text-foreground-muted tabular-nums">{formatarDataBR(d.criadaEm)}</span>
                      </div>
                      <Badge variant={d.status === 'respondida' ? 'success' : 'warning'} dot>
                        {d.status === 'respondida' ? 'Respondida' : 'Aberta'}
                      </Badge>
                    </div>
                    <p className="text-xs text-foreground leading-relaxed">{d.pergunta}</p>

                    {d.resposta ? (
                      <div className="p-3 rounded-control bg-surface border border-border-subtle text-xs text-foreground-secondary">
                        <strong className="text-foreground">Resposta:</strong> {d.resposta}
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const txt = (respostaTexto[d.id] || '').trim();
                          if (!txt) return;
                          responderDuvida(d.id, txt);
                          setRespostaTexto((prev) => ({ ...prev, [d.id]: '' }));
                        }}
                        className="flex gap-2"
                      >
                        <Input
                          value={respostaTexto[d.id] || ''}
                          onChange={(e) => setRespostaTexto((prev) => ({ ...prev, [d.id]: e.target.value }))}
                          placeholder="Escreva sua orientação e pressione Enter..."
                          className="h-8"
                        />
                        <Button type="submit" variant="primary" size="sm">
                          <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Responder
                        </Button>
                      </form>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}

      {/* ABA 5: MATERIAIS DE APOIO */}
      {activeTab === 'materiais' && (
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div>
              <CardTitle>Biblioteca de Materiais de Apoio ({materiaisFiltrados.length})</CardTitle>
              <CardDescription>Planilhas, guias e checklists compartilhados com a turma ou individualmente.</CardDescription>
            </div>
            <Button variant="primary" size="sm" onClick={() => setShowModalMaterial(true)}>
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
              Novo Material
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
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

            {materiaisFiltrados.length === 0 ? (
              <EmptyState title="Nenhum material nesta categoria" description="Adicione planilhas ou guias para apoiar seus mentorados." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {materiaisFiltrados.map((m) => {
                  const dest = m.destinatarioAlunoId ? alunos.find((a) => a.id === m.destinatarioAlunoId) : null;
                  return (
                    <div key={m.id} className="p-4 rounded-card border border-border-subtle bg-subtle/30 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <Badge variant="neutral">{m.categoria}</Badge>
                          <Badge variant={dest ? 'accent' : 'neutral'}>{dest ? dest.nome.split(' ')[0] : 'Geral'}</Badge>
                        </div>
                        <h4 className="text-sm font-semibold text-foreground">{m.titulo}</h4>
                        <p className="text-xs text-foreground-secondary mt-1">{m.descricao}</p>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-foreground-muted pt-2 border-t border-border-subtle gap-2">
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

      {/* MODAL UPLOAD PDF */}
      <Dialog
        open={modalUploadPdf}
        onOpenChange={(open) => {
          setModalUploadPdf(open);
          if (!open) resetPdfModal();
        }}
        title="Anexar Diagnóstico em PDF"
        description={`Arquivo vinculado ao prontuário de ${alunoAtual?.nome || ''}.`}
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => { setModalUploadPdf(false); resetPdfModal(); }}>
              Cancelar
            </Button>
            <Button variant="primary" size="sm" type="submit" form="form-pdf" disabled={!pdfDataUrl}>
              Anexar ao Prontuário
            </Button>
          </>
        }
      >
        <form id="form-pdf" onSubmit={handleUploadPdfDiagnostico} className="space-y-4">
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDraggingPdf(true); }}
            onDragLeave={() => setIsDraggingPdf(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingPdf(false);
              if (e.dataTransfer.files?.[0]) processPdfFile(e.dataTransfer.files[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'p-6 rounded-card border border-dashed text-center cursor-pointer transition-colors',
              isDraggingPdf ? 'border-accent bg-accent-soft/40' : 'border-border-strong bg-subtle/40 hover:bg-subtle'
            )}
          >
            <input ref={fileInputRef} type="file" accept="application/pdf" onChange={(e) => e.target.files?.[0] && processPdfFile(e.target.files[0])} className="hidden" />
            <FileUp className="w-6 h-6 text-foreground-muted mx-auto mb-2" strokeWidth={1.75} />
            <div className="text-xs font-medium text-foreground">
              {pdfDataUrl ? 'PDF selecionado com sucesso (clique para trocar)' : 'Arraste o PDF aqui ou clique para selecionar'}
            </div>
            <div className="text-[11px] text-foreground-muted mt-1">
              {pdfDataUrl ? `${pdfNome} · ${pdfTamanho}` : 'Somente arquivos .pdf'}
            </div>
          </div>
          {pdfDataUrl && (
            <div>
              <Label>Nome de exibição do arquivo</Label>
              <Input value={pdfNome} onChange={(e) => setPdfNome(e.target.value)} required />
            </div>
          )}
        </form>
      </Dialog>

      {/* MODAL NOVO MATERIAL */}
      <Dialog
        open={showModalMaterial}
        onOpenChange={setShowModalMaterial}
        title="Publicar Material de Apoio"
        description="Disponibilize o material para toda a turma ou para um empreendedor específico."
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowModalMaterial(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" type="submit" form="form-material">Publicar Material</Button>
          </>
        }
      >
        <form id="form-material" onSubmit={handleSalvarMaterial} className="space-y-3.5">
          <div>
            <Label>Título do Material</Label>
            <Input value={novoMatTitulo} onChange={(e) => setNovoMatTitulo(e.target.value)} placeholder="Ex.: Planilha de Precificação MEI" required />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Categoria</Label>
              <Select value={novoMatCat} onChange={(e) => setNovoMatCat(e.target.value as any)}>
                <option value="Gestão Financeira">Gestão Financeira</option>
                <option value="Vendas & Clientes">Vendas &amp; Clientes</option>
                <option value="Formalização MEI">Formalização MEI</option>
                <option value="Controles Diários">Controles Diários</option>
              </Select>
            </div>
            <div>
              <Label>Destinatário</Label>
              <Select value={novoMatDestinatarioId} onChange={(e) => setNovoMatDestinatarioId(e.target.value)}>
                <option value="todos">Todos os Empreendedores</option>
                {alunos.map((a) => (
                  <option key={a.id} value={a.id}>{a.nome}</option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea value={novoMatDesc} onChange={(e) => setNovoMatDesc(e.target.value)} placeholder="Resumo de como usar este material..." />
          </div>
          <div>
            <Label>Link ou Instrução</Label>
            <Input value={novoMatLink} onChange={(e) => setNovoMatLink(e.target.value)} placeholder="https://..." required />
          </div>
        </form>
      </Dialog>

      {/* MODAL ENVIAR MENSAGEM AO MENTORADO */}
      <Dialog
        open={showModalMensagem}
        onOpenChange={setShowModalMensagem}
        title="Enviar Mensagem ao Mentorado"
        description={`Envie orientações diretas como ${consultorNome} via WhatsApp e/ou Portal do Mentorado.`}
        maxWidth="lg"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowModalMensagem(false)}>
              Cancelar
            </Button>
            {alunoDestinatarioMsg?.whatsapp && msgTexto.trim() && (
              <a
                href={`https://wa.me/55${alunoDestinatarioMsg.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(msgTexto.trim())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-control border border-border-subtle bg-surface hover:bg-subtle text-xs font-medium text-foreground transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                WhatsApp Web
              </a>
            )}
            <Button
              variant="primary"
              size="sm"
              type="submit"
              form="form-mensagem-mentorado"
              disabled={isEnviandoMsg || !msgTexto.trim()}
            >
              <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
              {isEnviandoMsg ? 'Enviando...' : 'Enviar Mensagem'}
            </Button>
          </>
        }
      >
        <form id="form-mensagem-mentorado" onSubmit={handleEnviarMensagemMentorado} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <Label htmlFor="msg-aluno">Empreendedor Destinatário</Label>
              <Select
                id="msg-aluno"
                value={msgAlunoId}
                onChange={(e) => setMsgAlunoId(e.target.value)}
                className="w-full max-w-full min-w-0 truncate"
              >
                {alunos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome} — {a.negocio}
                  </option>
                ))}
              </Select>
              {alunoDestinatarioMsg?.whatsapp && (
                <p className="text-[11px] text-foreground-muted mt-1 font-mono">
                  WhatsApp: {alunoDestinatarioMsg.whatsapp}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="msg-assunto">Assunto / Contexto</Label>
              <Input
                id="msg-assunto"
                value={msgAssunto}
                onChange={(e) => setMsgAssunto(e.target.value)}
                placeholder="Ex.: Acompanhamento de Tarefa"
              />
            </div>
          </div>

          <div>
            <Label>Modelos rápidos (1 clique)</Label>
            <div className="flex flex-wrap gap-1.5 mt-1">
              <Button type="button" variant="outline" size="xs" onClick={() => aplicarModeloMensagem('tarefa')}>
                Cobrar / Apoiar Tarefa
              </Button>
              <Button type="button" variant="outline" size="xs" onClick={() => aplicarModeloMensagem('encontro')}>
                Lembrete de Encontro
              </Button>
              <Button type="button" variant="outline" size="xs" onClick={() => aplicarModeloMensagem('mei')}>
                Orientação MEI
              </Button>
              <Button type="button" variant="outline" size="xs" onClick={() => aplicarModeloMensagem('incentivo')}>
                Feedback / Incentivo
              </Button>
            </div>
          </div>

          <div>
            <Label htmlFor="msg-texto">Mensagem</Label>
            <Textarea
              id="msg-texto"
              value={msgTexto}
              onChange={(e) => setMsgTexto(e.target.value)}
              placeholder="Escreva a orientação ou recado para o empreendedor..."
              rows={4}
              required
            />
          </div>

          <div className="p-3 rounded-card border border-border-subtle bg-subtle/40 space-y-2 text-xs">
            <div className="font-medium text-foreground">Canais de envio</div>
            <label className="flex items-center gap-2 cursor-pointer text-foreground-secondary">
              <input
                type="checkbox"
                checked={msgEnviarWhatsApp}
                onChange={(e) => setMsgEnviarWhatsApp(e.target.checked)}
                className="accent-accent"
              />
              <span>Disparar automaticamente via WhatsApp API (com registro em auditoria)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-foreground-secondary">
              <input
                type="checkbox"
                checked={msgEnviarPortal}
                onChange={(e) => setMsgEnviarPortal(e.target.checked)}
                className="accent-accent"
              />
              <span>Publicar no Portal do Mentorado (aparece na aba Dúvidas do aluno em tempo real)</span>
            </label>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
