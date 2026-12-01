import React, { useState, useRef } from 'react';
import { useApp, normalizeConsultorId } from '../context/AppContext';
import { StatusMEI } from '../types';
import { formatarDataAgenda } from '../utils/dateUtils';
import {
  Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle,
  Dialog, EmptyState, Input, Label, PageHeader, Select, StatCard, Textarea
} from '../components/ui';
import { cn, formatarStatusAgendamento } from '../lib/utils';
import {
  BookOpen, Calendar, CheckCircle2, FileText, Send,
  HelpCircle, FileUp, Download, Check, X, Award,
  Users, Plus, ExternalLink, Clock, Copy
} from 'lucide-react';
import { toast } from 'sonner';

export const AlineView: React.FC = () => {
  const {
    role, currentUser,
    alunos, agendamentos, diarios, duvidas, materiais,
    selectedAlunoId, setSelectedAlunoId,
    salvarDiarioDeBordo, responderDuvida, adicionarMaterial,
    marcarPresenca, anexarPdfDiagnostico,
    activeTab, setActiveTab,
  } = useApp();

  const isLaize = role === 'laize' || currentUser?.role === 'laize';
  const consultorIdAtivo = isLaize ? 'c2' : 'c1';
  const consultorNome = isLaize ? 'Laize Oliveira' : 'Aline Silva';
  const consultorTurno = isLaize ? 'Turno Noite (18h–22h)' : 'Turno Tarde (13h–17h)';
  const consultorEspecialidade = isLaize
    ? 'Modelo de Negócios, Validação e Vendas'
    : 'Finanças, Custos e Precificação';

  // Formulário Diário de Bordo
  const [novoEncontroNum, setNovoEncontroNum] = useState<number>(1);
  const [novoDiagnostico, setNovoDiagnostico] = useState('');
  const [novasOrientacoes, setNovasOrientacoes] = useState('');
  const [novaTarefa, setNovaTarefa] = useState('');
  const [statusTarefaAnt, setStatusTarefaAnt] = useState<'cumprida' | 'em_andamento' | 'pendente'>('cumprida');
  const [novoStatusMei, setNovoStatusMei] = useState<StatusMEI>('Informal / Sem CNPJ');
  const [novosPassos, setNovosPassos] = useState('');

  // Métricas de Saída (E6)
  const [fatInicial, setFatInicial] = useState('R$ 2.400,00 / mês');
  const [fatFinal, setFatFinal] = useState('R$ 4.850,00 / mês');
  const [meiFinal, setMeiFinal] = useState(true);
  const [lucroFinal, setLucroFinal] = useState('Margem passou de 12% para 34%');

  // Upload PDF Diagnóstico
  const [modalUploadPdf, setModalUploadPdf] = useState(false);
  const [pdfNome, setPdfNome] = useState('Diagnostico_Inicial_Conexo.pdf');
  const [pdfTamanho, setPdfTamanho] = useState('2.4 MB');
  const [pdfDataUrl, setPdfDataUrl] = useState('');
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Entrevista de Triagem
  const [triagemRamo, setTriagemRamo] = useState('Alimentação / Gastronomia');
  const [triagemTempoNegocio, setTriagemTempoNegocio] = useState('1 ano e meio');
  const [triagemContasSeparadas, setTriagemContasSeparadas] = useState('Não (mistura conta pessoal e negócio)');
  const [triagemMaiorDor, setTriagemMaiorDor] = useState('Dificuldade em formar preço e controlar caixa');
  const [triagemExpectativa, setTriagemExpectativa] = useState('Organizar finanças, definir pró-labore e formalizar MEI');
  const [triagemEncaminhamento, setTriagemEncaminhamento] = useState('Apto para Trilha de 6 Encontros Co.Nexo');

  // Dúvidas
  const [respostaTexto, setRespostaTexto] = useState<Record<string, string>>({});

  // Novo Material
  const [showModalMaterial, setShowModalMaterial] = useState(false);
  const [novoMatTitulo, setNovoMatTitulo] = useState('');
  const [novoMatCat, setNovoMatCat] = useState<'Gestão Financeira' | 'Vendas & Clientes' | 'Formalização MEI' | 'Controles Diários'>('Gestão Financeira');
  const [novoMatDesc, setNovoMatDesc] = useState('');
  const [novoMatLink, setNovoMatLink] = useState('');
  const [novoMatDestinatarioId, setNovoMatDestinatarioId] = useState<string>('todos');

  const alunoAtual = alunos.find((a) => a.id === selectedAlunoId) || alunos[0] || null;
  const diariosDoAluno = alunoAtual ? diarios.filter((d) => d.alunoId === alunoAtual.id) : [];

  const meusAgendamentos = agendamentos.filter((a) => normalizeConsultorId(a.consultorId) === consultorIdAtivo);
  const minhasSessoesRealizadas = meusAgendamentos.filter((a) => a.status === 'realizado');
  const duvidasPendentes = duvidas.filter((d) => normalizeConsultorId(d.consultorId) === consultorIdAtivo || !d.resposta);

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
  const taxaTarefas = meusDiarios.length > 0 ? Math.round((tarefasCumpridasCount / meusDiarios.length) * 100) : 85;

  const processPdfFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      toast.error('Selecione um arquivo válido no formato PDF.');
      return;
    }
    setPdfNome(file.name);
    const sizeStr =
      file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${(file.size / 1024).toFixed(0)} KB`;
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
              faturamentoInicial: fatInicial,
              faturamentoFinal: fatFinal,
              meiFormalizado: meiFinal,
              lucroOrganizado: lucroFinal,
            }
          : undefined,
    });

    setNovoDiagnostico('');
    setNovasOrientacoes('');
    setNovaTarefa('');
    setNovosPassos('');
  };

  const handleUploadPdfDiagnostico = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alunoAtual) return;
    anexarPdfDiagnostico(alunoAtual.id, {
      nome: pdfNome,
      url: pdfDataUrl || `/uploads/diagnosticos/${pdfNome}`,
      dataUpload: new Date().toLocaleDateString('pt-BR'),
      tamanho: pdfTamanho,
    });
    setModalUploadPdf(false);
  };

  const handleSalvarTriagem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alunoAtual) return;
    salvarDiarioDeBordo({
      alunoId: alunoAtual.id,
      consultorId: consultorIdAtivo,
      agendamentoId: `ag_triagem_${Date.now()}`,
      numeroEncontro: 0,
      data: new Date().toISOString().split('T')[0],
      diagnosticoResumo: `[ENTREVISTA DE TRIAGEM] Ramo: ${triagemRamo} | Tempo: ${triagemTempoNegocio} | Contas: ${triagemContasSeparadas} | Maior Dor: ${triagemMaiorDor} | Expectativa: ${triagemExpectativa}`,
      orientacoesPrestadas: `Encaminhamento: ${triagemEncaminhamento}`,
      tarefaProximoEncontro: 'Separar extratos e comprovantes de compras para a primeira sessão de mentoria (E1).',
      tarefaStatusAnterior: 'cumprida',
      statusFormalizacaoMei: alunoAtual.statusMei || 'Informal / Sem CNPJ',
      proximosPassos: 'Agendar bloco de 6 encontros quinzenais na recepção com Max.',
    });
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
    { id: 'grade', label: 'Minha Grade', icon: <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'duvidas', label: `Dúvidas (${duvidasPendentes.filter((d) => d.status === 'aberta').length})`, icon: <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.75} /> },
    { id: 'materiais', label: 'Materiais de Apoio', icon: <FileUp className="w-3.5 h-3.5" strokeWidth={1.75} /> },
  ];

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        eyebrow={`Consultoria de Negócios · ${consultorTurno} · ${consultorEspecialidade}`}
        title={`Estação de Mentoria — ${consultorNome}`}
        description="Prontuário único por empreendedor, anexo de diagnóstico em PDF, controle de presença e biblioteca de apoio."
        actions={
          <>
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
            <Button variant="primary" size="sm" onClick={() => setModalUploadPdf(true)} className="shrink-0">
              <FileUp className="w-3.5 h-3.5" strokeWidth={1.75} />
              Anexar PDF
            </Button>
          </>
        }
      />

      {/* KPIs da Consultora */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Empreendedores na Carteira"
          value={carteiraAlunos.length}
          meta="Acompanhamento ativo"
          tone="accent"
          icon={<Users className="w-4 h-4" strokeWidth={1.75} />}
        />
        <StatCard
          label="Horas de Mentoria"
          value={`${totalHorasConsultora}h`}
          meta={`${minhasSessoesRealizadas.length} sessões realizadas`}
          tone="neutral"
          icon={<Clock className="w-4 h-4" strokeWidth={1.75} />}
        />
        <StatCard
          label="Conversão MEI"
          value={`${taxaMeiConsultora}%`}
          meta={`${meusMeisFormalizados} formalizado(s)`}
          tone="success"
          icon={<Award className="w-4 h-4" strokeWidth={1.75} />}
        />
        <StatCard
          label="Adesão às Tarefas"
          value={`${taxaTarefas}%`}
          meta={`${meusDiarios.length} registros no diário`}
          tone="success"
          icon={<CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />}
        />
      </div>

      {/* Abas */}
      <div className="border-b border-border-subtle flex items-center gap-1 overflow-x-auto">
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
                          <Input value={fatInicial} onChange={(e) => setFatInicial(e.target.value)} />
                        </div>
                        <div>
                          <Label>Faturamento Final</Label>
                          <Input value={fatFinal} onChange={(e) => setFatFinal(e.target.value)} />
                        </div>
                        <div className="sm:col-span-2">
                          <Label>Evolução de Lucro / Margem</Label>
                          <Input value={lucroFinal} onChange={(e) => setLucroFinal(e.target.value)} />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-foreground-secondary cursor-pointer">
                        <input type="checkbox" checked={meiFinal} onChange={(e) => setMeiFinal(e.target.checked)} className="accent-accent" />
                        <span>Empreendedor formalizado como MEI ao final da trilha</span>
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
                      <span className="text-[11px] font-mono text-foreground-muted tabular-nums">{d.data}</span>
                    </div>
                    <p className="text-foreground leading-relaxed">{d.diagnosticoResumo}</p>
                    {d.tarefaProximoEncontro && (
                      <div className="pt-2 border-t border-border-subtle text-[11px] text-foreground-secondary">
                        <strong className="text-foreground">Tarefa:</strong> {d.tarefaProximoEncontro}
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
              <CardDescription>Avaliação inicial para direcionamento de trilha no programa Co.Nexo.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSalvarTriagem} className="space-y-3.5 max-w-3xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label>Ramo de Atividade</Label>
                  <Input value={triagemRamo} onChange={(e) => setTriagemRamo(e.target.value)} />
                </div>
                <div>
                  <Label>Tempo de Operação</Label>
                  <Input value={triagemTempoNegocio} onChange={(e) => setTriagemTempoNegocio(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Separação de Contas (PF vs PJ)</Label>
                <Input value={triagemContasSeparadas} onChange={(e) => setTriagemContasSeparadas(e.target.value)} />
              </div>
              <div>
                <Label>Principal Dor / Gargalo Atual</Label>
                <Textarea value={triagemMaiorDor} onChange={(e) => setTriagemMaiorDor(e.target.value)} />
              </div>
              <div>
                <Label>Expectativa com o Programa</Label>
                <Textarea value={triagemExpectativa} onChange={(e) => setTriagemExpectativa(e.target.value)} />
              </div>
              <div>
                <Label>Encaminhamento Oficial</Label>
                <Input value={triagemEncaminhamento} onChange={(e) => setTriagemEncaminhamento(e.target.value)} />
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
          <CardHeader>
            <div>
              <CardTitle>Minha Grade de Atendimentos ({meusAgendamentos.length})</CardTitle>
              <CardDescription>Registre presença ou falta com um clique diretamente na sessão.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {meusAgendamentos.length === 0 ? (
              <div className="p-6">
                <EmptyState title="Nenhum atendimento na sua grade" description="Os agendamentos atribuídos ao seu turno aparecerão aqui." />
              </div>
            ) : (
              <div className="divide-y divide-border-subtle">
                {meusAgendamentos.map((ag) => {
                  const aluno = alunos.find((a) => a.id === ag.alunoId);
                  return (
                    <div key={ag.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-subtle/40">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground truncate">{aluno?.nome || 'Empreendedor'}</span>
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
          <CardHeader>
            <div>
              <CardTitle>Canal de Dúvidas dos Mentorados</CardTitle>
              <CardDescription>Responda orientações rápidas entre um encontro e outro.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {duvidasPendentes.length === 0 ? (
              <EmptyState title="Nenhuma dúvida pendente" description="Todas as perguntas dos mentorados foram respondidas." />
            ) : (
              duvidasPendentes.map((d) => {
                const aluno = alunos.find((a) => a.id === d.alunoId);
                return (
                  <div key={d.id} className="p-4 rounded-card border border-border-subtle bg-subtle/30 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">{aluno?.nome || 'Empreendedor'}</span>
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
                      <div className="flex gap-2">
                        <Input
                          value={respostaTexto[d.id] || ''}
                          onChange={(e) => setRespostaTexto((prev) => ({ ...prev, [d.id]: e.target.value }))}
                          placeholder="Escreva sua orientação..."
                          className="h-8"
                        />
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            const txt = (respostaTexto[d.id] || '').trim();
                            if (!txt) return;
                            responderDuvida(d.id, txt);
                            setRespostaTexto((prev) => ({ ...prev, [d.id]: '' }));
                          }}
                        >
                          <Send className="w-3.5 h-3.5" strokeWidth={1.75} />
                          Responder
                        </Button>
                      </div>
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
          <CardHeader>
            <div>
              <CardTitle>Biblioteca de Materiais de Apoio ({materiais.length})</CardTitle>
              <CardDescription>Planilhas, guias e checklists compartilhados com a turma ou individualmente.</CardDescription>
            </div>
            <Button variant="primary" size="sm" onClick={() => setShowModalMaterial(true)}>
              <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
              Novo Material
            </Button>
          </CardHeader>
          <CardContent>
            {materiais.length === 0 ? (
              <EmptyState title="Nenhum material publicado" description="Adicione planilhas ou guias para apoiar seus mentorados." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {materiais.map((m) => {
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
        onOpenChange={setModalUploadPdf}
        title="Anexar Diagnóstico em PDF"
        description={`Arquivo vinculado ao prontuário de ${alunoAtual?.nome || ''}.`}
        maxWidth="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalUploadPdf(false)}>Cancelar</Button>
            <Button variant="primary" size="sm" type="submit" form="form-pdf">Anexar ao Prontuário</Button>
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
            <div className="text-xs font-medium text-foreground">Arraste o PDF aqui ou clique para selecionar</div>
            <div className="text-[11px] text-foreground-muted mt-1">{pdfNome} · {pdfTamanho}</div>
          </div>
          <div>
            <Label>Nome de exibição do arquivo</Label>
            <Input value={pdfNome} onChange={(e) => setPdfNome(e.target.value)} required />
          </div>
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
    </div>
  );
};
