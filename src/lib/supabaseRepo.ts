import { supabase } from './supabase';
import {
  Aluno,
  Consultor,
  Agendamento,
  EntradaDiarioDeBordo,
  DuvidaMentorado,
  MaterialApoio,
  UsuarioSistema,
  BloqueioAgenda,
  RegistroAuditoria,
  Trilha,
} from '../types';
import {
  INITIAL_ALUNOS,
  INITIAL_CONSULTORES,
  INITIAL_AGENDAMENTOS,
  INITIAL_DIARIOS,
  INITIAL_DUVIDAS,
  INITIAL_MATERIAIS,
  INITIAL_USUARIOS,
  INITIAL_BLOQUEIOS,
  INITIAL_AUDITORIA,
} from '../data/initialData';

// ---------- Mapeadores camelCase <-> snake_case ----------

const normalizarTrilha = (t?: string | null): Trilha | undefined => {
  if (!t) return undefined;
  if (t === 'Trilha 1 (Ideação)') return 'Trilha 1: Estruturando o Plano do Negócio';
  if (t === 'Trilha 2 (Operação)' || t === 'Trilha 3 (Tração)') return 'Trilha 2: Empreendendo um Pequeno Negócio';
  return t as Trilha;
};

const toDbUsuario = (u: UsuarioSistema) => ({
  id: u.id,
  nome: u.nome,
  email: u.email,
  senha: u.senha || '',
  role: u.role || 'arthur',
  cargo: u.cargo,
  ativo: u.ativo,
  removido: Boolean(u.removido),
  data_remocao: u.dataRemocao ?? null,
  ultimo_acesso: u.ultimoAcesso ?? null,
});

const fromDbUsuario = (r: any): UsuarioSistema => ({
  id: r.id,
  nome: r.nome,
  email: r.email,
  senha: r.senha,
  role: r.role,
  cargo: r.cargo,
  ativo: Boolean(r.ativo),
  removido: Boolean(r.removido),
  dataRemocao: r.data_remocao ?? undefined,
  ultimoAcesso: r.ultimo_acesso ?? undefined,
});

const toDbConsultor = (c: Consultor) => ({
  id: c.id,
  nome: c.nome,
  email: c.email,
  turno_padrao: c.turnoPadrao,
  sala_padrao: c.salaPadrao,
  especialidade: c.especialidade,
});

const fromDbConsultor = (r: any): Consultor => ({
  id: r.id,
  nome: r.nome,
  email: r.email,
  turnoPadrao: r.turno_padrao,
  salaPadrao: r.sala_padrao,
  especialidade: r.especialidade,
});

const toDbAluno = (a: Aluno) => ({
  id: a.id,
  nome: a.nome,
  whatsapp: a.whatsapp || '',
  email: a.email || '',
  negocio: a.negocio || '',
  ramo: a.ramo || '',
  trilha: normalizarTrilha(a.trilha) ?? null,
  status_programa: a.statusPrograma,
  status_mei: a.statusMei,
  total_faltas: a.totalFaltas ?? 0,
  total_reagendamentos: a.totalReagendamentos ?? 0,
  total_cancelamentos: a.totalCancelamentos ?? 0,
  data_cadastro: a.dataCadastro,
  data_conclusao: a.dataConclusao ?? null,
  data_follow_up_30d: a.dataFollowUp30d ?? null,
  data_follow_up_60d: a.dataFollowUp60d ?? null,
  encontros_realizados: a.encontrosRealizados ?? 0,
  historico_notas: a.historicoNotas ?? null,
  codigo_turma_sig: a.codigoTurmaSIG ?? null,
  status_sincronizacao_sig: a.statusSincronizacaoSIG ?? null,
  cadastrado_rd: Boolean(a.cadastradoRD),
  diagnostico_pdf: a.diagnosticoPdf ?? null,
  diagnostico_pdf_nome: a.diagnosticoPdfNome ?? null,
  diagnostico_pdf_url: a.diagnosticoPdfUrl ?? null,
  conseguiu_vender: a.conseguiuVender ?? null,
  lancou_produto: a.lancouProduto ?? null,
  faturamento_atual: a.faturamentoAtual ?? null,
});

const fromDbAluno = (r: any): Aluno => ({
  id: r.id,
  nome: r.nome,
  whatsapp: r.whatsapp || '',
  email: r.email || '',
  negocio: r.negocio || '',
  ramo: r.ramo || '',
  trilha: normalizarTrilha(r.trilha),
  statusPrograma: r.status_programa,
  statusMei: r.status_mei,
  totalFaltas: Number(r.total_faltas ?? 0),
  totalReagendamentos: Number(r.total_reagendamentos ?? 0),
  totalCancelamentos: Number(r.total_cancelamentos ?? 0),
  dataCadastro: r.data_cadastro,
  dataConclusao: r.data_conclusao ?? undefined,
  dataFollowUp30d: r.data_follow_up_30d ?? undefined,
  dataFollowUp60d: r.data_follow_up_60d ?? undefined,
  encontrosRealizados: Number(r.encontros_realizados ?? 0),
  historicoNotas: r.historico_notas ?? undefined,
  codigoTurmaSIG: r.codigo_turma_sig ?? undefined,
  statusSincronizacaoSIG: r.status_sincronizacao_sig ?? undefined,
  cadastradoRD: r.cadastrado_rd ?? undefined,
  diagnosticoPdf: r.diagnostico_pdf ?? undefined,
  diagnosticoPdfNome: r.diagnostico_pdf_nome ?? undefined,
  diagnosticoPdfUrl: r.diagnostico_pdf_url ?? undefined,
  conseguiuVender: r.conseguiu_vender ?? undefined,
  lancouProduto: r.lancou_produto ?? undefined,
  faturamentoAtual: r.faturamento_atual !== null && r.faturamento_atual !== undefined ? Number(r.faturamento_atual) : undefined,
});

const toDbAgendamento = (ag: Agendamento) => ({
  id: ag.id,
  aluno_id: ag.alunoId,
  consultor_id: ag.consultorId,
  tipo: ag.tipo,
  numero_encontro: ag.numeroEncontro ?? null,
  data: ag.data,
  horario_inicio: ag.horarioInicio,
  horario_fim: ag.horarioFim,
  sala: ag.sala || '',
  status: ag.status,
  lembrete_enviado_24h: Boolean(ag.lembreteEnviado24h),
  data_envio_lembrete: ag.dataEnvioLembrete ?? null,
  observacoes: ag.observacoes ?? null,
  sincronizado_sig: Boolean(ag.sincronizadoSIG),
});

const fromDbAgendamento = (r: any): Agendamento => ({
  id: r.id,
  alunoId: r.aluno_id,
  consultorId: r.consultor_id,
  tipo: r.tipo,
  numeroEncontro: r.numero_encontro ?? undefined,
  data: r.data,
  horarioInicio: r.horario_inicio,
  horarioFim: r.horario_fim,
  sala: r.sala || '',
  status: r.status,
  lembreteEnviado24h: Boolean(r.lembrete_enviado_24h),
  dataEnvioLembrete: r.data_envio_lembrete ?? undefined,
  observacoes: r.observacoes ?? undefined,
  sincronizadoSIG: r.sincronizado_sig ?? undefined,
});

const toDbDiario = (d: EntradaDiarioDeBordo) => ({
  id: d.id,
  aluno_id: d.alunoId,
  consultor_id: d.consultorId,
  agendamento_id: d.agendamentoId || '',
  numero_encontro: d.numeroEncontro,
  data: d.data,
  diagnostico_resumo: d.diagnosticoResumo || '',
  orientacoes_prestadas: d.orientacoesPrestadas || '',
  tarefa_proximo_encontro: d.tarefaProximoEncontro || '',
  tarefa_status_anterior: d.tarefaStatusAnterior || 'pendente',
  status_formalizacao_mei: d.statusFormalizacaoMei,
  proximos_passos: d.proximosPassos || '',
  criado_em: d.criadoEm,
  diagnostico_pdf: d.diagnosticoPdf ?? null,
  diagnostico_pdf_nome: d.diagnosticoPdfNome ?? null,
  diagnostico_pdf_url: d.diagnosticoPdfUrl ?? null,
  metricas_saida: d.metricasSaida ?? null,
  lancou_produto: d.lancouProduto ?? null,
  conseguiu_vender: d.conseguiuVender ?? null,
  faturamento_informado: d.faturamentoInformado ?? null,
});

const fromDbDiario = (r: any): EntradaDiarioDeBordo => ({
  id: r.id,
  alunoId: r.aluno_id,
  consultorId: r.consultor_id,
  agendamentoId: r.agendamento_id || '',
  numeroEncontro: Number(r.numero_encontro ?? 1),
  data: r.data,
  diagnosticoResumo: r.diagnostico_resumo || '',
  orientacoesPrestadas: r.orientacoes_prestadas || '',
  tarefaProximoEncontro: r.tarefa_proximo_encontro || '',
  tarefaStatusAnterior: r.tarefa_status_anterior || 'pendente',
  statusFormalizacaoMei: r.status_formalizacao_mei,
  proximosPassos: r.proximos_passos || '',
  criadoEm: r.criado_em,
  diagnosticoPdf: r.diagnostico_pdf ?? undefined,
  diagnosticoPdfNome: r.diagnostico_pdf_nome ?? undefined,
  diagnosticoPdfUrl: r.diagnostico_pdf_url ?? undefined,
  metricasSaida: r.metricas_saida ?? undefined,
  lancouProduto: r.lancou_produto ?? undefined,
  conseguiuVender: r.conseguiu_vender ?? undefined,
  faturamentoInformado:
    r.faturamento_informado !== null && r.faturamento_informado !== undefined
      ? Number(r.faturamento_informado)
      : undefined,
});

const toDbDuvida = (d: DuvidaMentorado) => ({
  id: d.id,
  aluno_id: d.alunoId,
  consultor_id: d.consultorId,
  pergunta: d.pergunta,
  resposta: d.resposta ?? null,
  status: d.status,
  criada_em: d.criadaEm,
  respondida_em: d.respondidaEm ?? null,
});

const fromDbDuvida = (r: any): DuvidaMentorado => ({
  id: r.id,
  alunoId: r.aluno_id,
  consultorId: r.consultor_id,
  pergunta: r.pergunta,
  resposta: r.resposta ?? undefined,
  status: r.status,
  criadaEm: r.criada_em,
  respondidaEm: r.respondida_em ?? undefined,
});

const toDbMaterial = (m: MaterialApoio) => ({
  id: m.id,
  titulo: m.titulo,
  categoria: m.categoria,
  descricao: m.descricao || '',
  link_ou_texto: m.linkOuTexto || '',
  adicionado_por: m.adicionadoPor,
  destinatario_aluno_id: m.destinatarioAlunoId ?? null,
  criado_em: m.criadoEm,
});

const fromDbMaterial = (r: any): MaterialApoio => ({
  id: r.id,
  titulo: r.titulo,
  categoria: r.categoria,
  descricao: r.descricao || '',
  linkOuTexto: r.link_ou_texto || '',
  adicionadoPor: r.adicionado_por,
  destinatarioAlunoId: r.destinatario_aluno_id ?? undefined,
  criadoEm: r.criado_em,
});

const toDbBloqueio = (b: BloqueioAgenda) => ({
  id: b.id,
  consultor_id: b.consultorId ?? 'todos',
  tipo: b.tipo,
  data_inicio: b.dataInicio,
  data_fim: b.dataFim,
  motivo: b.motivo || '',
  ativo: b.ativo !== false,
});

const fromDbBloqueio = (r: any): BloqueioAgenda => ({
  id: r.id,
  consultorId: r.consultor_id ?? 'todos',
  tipo: r.tipo,
  dataInicio: r.data_inicio,
  dataFim: r.data_fim,
  motivo: r.motivo || '',
  ativo: r.ativo !== false,
});

const toDbAuditoria = (a: RegistroAuditoria) => ({
  id: a.id,
  usuario_nome: a.usuarioNome,
  role: a.role ?? null,
  acao: a.acao,
  detalhes: a.detalhes || '',
  data_hora: a.dataHora,
  tipo: a.tipo ?? null,
  ip: a.ip ?? null,
});

const fromDbAuditoria = (r: any): RegistroAuditoria => ({
  id: r.id,
  usuarioNome: r.usuario_nome,
  role: r.role ?? undefined,
  acao: r.acao,
  detalhes: r.detalhes || '',
  dataHora: r.data_hora,
  tipo: r.tipo ?? undefined,
  ip: r.ip ?? undefined,
});

// ---------- Operações do Repositório ----------

export interface BaseCompletaSupabase {
  usuarios: UsuarioSistema[];
  consultores: Consultor[];
  alunos: Aluno[];
  agendamentos: Agendamento[];
  diarios: EntradaDiarioDeBordo[];
  duvidas: DuvidaMentorado[];
  materiais: MaterialApoio[];
  bloqueios: BloqueioAgenda[];
  auditoria: RegistroAuditoria[];
  gradeAbertaAte: string;
}

export async function seedBancoInicial(): Promise<void> {
  if (!supabase) return;
  await supabase.from('usuarios').upsert(INITIAL_USUARIOS.map(toDbUsuario));
  await supabase.from('consultores').upsert(INITIAL_CONSULTORES.map(toDbConsultor));
  await supabase.from('alunos').upsert(INITIAL_ALUNOS.map(toDbAluno));
  await supabase.from('agendamentos').upsert(INITIAL_AGENDAMENTOS.map(toDbAgendamento));
  await supabase.from('diarios').upsert(INITIAL_DIARIOS.map(toDbDiario));
  await supabase.from('duvidas').upsert(INITIAL_DUVIDAS.map(toDbDuvida));
  await supabase.from('materiais').upsert(INITIAL_MATERIAIS.map(toDbMaterial));
  await supabase.from('bloqueios').upsert(INITIAL_BLOQUEIOS.map(toDbBloqueio));
  await supabase.from('auditoria').upsert(INITIAL_AUDITORIA.map(toDbAuditoria));
  await supabase.from('configuracoes').upsert({ chave: 'grade_aberta_ate', valor: '31 de Janeiro de 2027' });
}

export async function carregarBaseCompleta(): Promise<BaseCompletaSupabase | null> {
  if (!supabase) return null;

  const [
    resUsuarios,
    resConsultores,
    resAlunos,
    resAgendamentos,
    resDiarios,
    resDuvidas,
    resMateriais,
    resBloqueios,
    resAuditoria,
    resConfig,
  ] = await Promise.all([
    supabase.from('usuarios').select('*').order('created_at', { ascending: true }),
    supabase.from('consultores').select('*').order('id', { ascending: true }),
    supabase.from('alunos').select('*').order('created_at', { ascending: false }),
    supabase.from('agendamentos').select('*').order('data', { ascending: true }),
    supabase.from('diarios').select('*').order('created_at', { ascending: false }),
    supabase.from('duvidas').select('*').order('created_at', { ascending: false }),
    supabase.from('materiais').select('*').order('created_at', { ascending: false }),
    supabase.from('bloqueios').select('*').order('created_at', { ascending: false }),
    supabase.from('auditoria').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('configuracoes').select('*'),
  ]);

  if (resUsuarios.error || resAlunos.error) {
    console.error('[Supabase] Erro ao carregar base:', resUsuarios.error || resAlunos.error);
    return null;
  }

  // Primeira execução com banco vazio: popula automaticamente com os dados iniciais do Co.Nexo
  if ((resUsuarios.data?.length ?? 0) === 0 && (resAlunos.data?.length ?? 0) === 0) {
    await seedBancoInicial();
    return {
      usuarios: INITIAL_USUARIOS,
      consultores: INITIAL_CONSULTORES,
      alunos: INITIAL_ALUNOS,
      agendamentos: INITIAL_AGENDAMENTOS,
      diarios: INITIAL_DIARIOS,
      duvidas: INITIAL_DUVIDAS,
      materiais: INITIAL_MATERIAIS,
      bloqueios: INITIAL_BLOQUEIOS,
      auditoria: INITIAL_AUDITORIA,
      gradeAbertaAte: '31 de Janeiro de 2027',
    };
  }

  const gradeRow = (resConfig.data || []).find((c: any) => c.chave === 'grade_aberta_ate');

  return {
    usuarios: (resUsuarios.data || []).map(fromDbUsuario),
    consultores: (resConsultores.data || []).length > 0 ? (resConsultores.data || []).map(fromDbConsultor) : INITIAL_CONSULTORES,
    alunos: (resAlunos.data || []).map(fromDbAluno),
    agendamentos: (resAgendamentos.data || []).map(fromDbAgendamento),
    diarios: (resDiarios.data || []).map(fromDbDiario),
    duvidas: (resDuvidas.data || []).map(fromDbDuvida),
    materiais: (resMateriais.data || []).map(fromDbMaterial),
    bloqueios: (resBloqueios.data || []).map(fromDbBloqueio),
    auditoria: (resAuditoria.data || []).map(fromDbAuditoria),
    gradeAbertaAte: gradeRow?.valor || '31 de Janeiro de 2027',
  };
}

export const dbSync = {
  upsertUsuario: async (u: UsuarioSistema) => {
    if (!supabase) return;
    await supabase.from('usuarios').upsert(toDbUsuario(u));
  },
  upsertAluno: async (a: Aluno) => {
    if (!supabase) return;
    await supabase.from('alunos').upsert(toDbAluno(a));
  },
  upsertAgendamento: async (ag: Agendamento) => {
    if (!supabase) return;
    await supabase.from('agendamentos').upsert(toDbAgendamento(ag));
  },
  upsertAgendamentos: async (ags: Agendamento[]) => {
    if (!supabase || ags.length === 0) return;
    await supabase.from('agendamentos').upsert(ags.map(toDbAgendamento));
  },
  upsertDiario: async (d: EntradaDiarioDeBordo) => {
    if (!supabase) return;
    await supabase.from('diarios').upsert(toDbDiario(d));
  },
  upsertDuvida: async (d: DuvidaMentorado) => {
    if (!supabase) return;
    await supabase.from('duvidas').upsert(toDbDuvida(d));
  },
  upsertMaterial: async (m: MaterialApoio) => {
    if (!supabase) return;
    await supabase.from('materiais').upsert(toDbMaterial(m));
  },
  upsertBloqueio: async (b: BloqueioAgenda) => {
    if (!supabase) return;
    await supabase.from('bloqueios').upsert(toDbBloqueio(b));
  },
  deleteBloqueio: async (id: string) => {
    if (!supabase) return;
    await supabase.from('bloqueios').delete().eq('id', id);
  },
  insertAuditoria: async (a: RegistroAuditoria) => {
    if (!supabase) return;
    await supabase.from('auditoria').upsert(toDbAuditoria(a));
  },
  salvarConfig: async (chave: string, valor: string) => {
    if (!supabase) return;
    await supabase.from('configuracoes').upsert({ chave, valor, updated_at: new Date().toISOString() });
  },
  resetarParaDemo: async () => {
    if (!supabase) return;
    // Remove registros na ordem de dependências FK e repopula com dados demo
    await supabase.from('diarios').delete().neq('id', '');
    await supabase.from('duvidas').delete().neq('id', '');
    await supabase.from('agendamentos').delete().neq('id', '');
    await supabase.from('materiais').delete().neq('id', '');
    await supabase.from('bloqueios').delete().neq('id', '');
    await supabase.from('auditoria').delete().neq('id', '');
    await supabase.from('alunos').delete().neq('id', '');
    await supabase.from('usuarios').delete().neq('id', '');
    await seedBancoInicial();
  },
  restaurarBackup: async (dump: Partial<BaseCompletaSupabase>) => {
    if (!supabase) return;
    if (dump.usuarios?.length) await supabase.from('usuarios').upsert(dump.usuarios.map(toDbUsuario));
    if (dump.alunos?.length) await supabase.from('alunos').upsert(dump.alunos.map(toDbAluno));
    if (dump.agendamentos?.length) await supabase.from('agendamentos').upsert(dump.agendamentos.map(toDbAgendamento));
    if (dump.diarios?.length) await supabase.from('diarios').upsert(dump.diarios.map(toDbDiario));
    if (dump.duvidas?.length) await supabase.from('duvidas').upsert(dump.duvidas.map(toDbDuvida));
    if (dump.materiais?.length) await supabase.from('materiais').upsert(dump.materiais.map(toDbMaterial));
    if (dump.bloqueios?.length) await supabase.from('bloqueios').upsert(dump.bloqueios.map(toDbBloqueio));
    if (dump.auditoria?.length) await supabase.from('auditoria').upsert(dump.auditoria.map(toDbAuditoria));
  },
  uploadPdfDiagnostico: async (alunoId: string, file: File): Promise<string | null> => {
    if (!supabase) return null;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${alunoId}/${Date.now()}_${safeName}`;
    const { error } = await supabase.storage.from('diagnosticos-pdf').upload(path, file, {
      contentType: 'application/pdf',
      upsert: true,
    });
    if (error) {
      console.error('[Supabase Storage] Falha ao enviar PDF:', error);
      return null;
    }
    const { data } = supabase.storage.from('diagnosticos-pdf').getPublicUrl(path);
    return data.publicUrl;
  },
};
