import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { StatusAgendamento, BloqueioAgenda, TipoSessao, StatusSincronizacaoSIG, Role } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const STATUS_AGENDAMENTO_LABELS: Record<StatusAgendamento, string> = {
  agendado: 'Agendado',
  confirmado: 'Confirmado',
  realizado: 'Realizado',
  falta_injustificada: 'Falta Injustificada',
  cancelado_menos_24h: 'Cancelado (<24h)',
  cancelado: 'Cancelado',
  reagendado: 'Reagendado'
};

export function formatarStatusAgendamento(status: StatusAgendamento | string): string {
  return STATUS_AGENDAMENTO_LABELS[status as StatusAgendamento] || status;
}

const TIPO_BLOQUEIO_LABELS: Record<BloqueioAgenda['tipo'], string> = {
  ferias: 'Férias',
  licenca: 'Licença',
  feriado: 'Feriado',
  recesso: 'Recesso',
  manutencao: 'Manutenção',
  acao_educacional: 'Ação Educacional',
  feriado_recesso: 'Feriado / Recesso'
};

export function formatarTipoBloqueio(tipo: BloqueioAgenda['tipo'] | string): string {
  return TIPO_BLOQUEIO_LABELS[tipo as BloqueioAgenda['tipo']] || tipo;
}

const TIPO_SESSAO_LABELS: Record<TipoSessao, string> = {
  triagem: 'Entrevista de Triagem',
  entrevista_triagem: 'Entrevista de Triagem',
  diagnostico_1h: 'Diagnóstico 1h',
  mentoria_2h: 'Mentoria 2h'
};

export function formatarTipoSessao(tipo: TipoSessao | string): string {
  return TIPO_SESSAO_LABELS[tipo as TipoSessao] || tipo;
}

export function formatarDataBR(valor?: string): string {
  if (!valor) return '—';
  const matchDateTime = valor.match(/^(\d{4})-(\d{2})-(\d{2})(.*)$/);
  if (matchDateTime) {
    const [, ano, mes, dia, resto] = matchDateTime;
    return `${dia}/${mes}/${ano}${resto}`;
  }
  return valor;
}

const STATUS_SIG_LABELS: Record<StatusSincronizacaoSIG, string> = {
  pendente_abertura: 'Pendente Abertura',
  sincronizado: 'Sincronizado',
  pendente_ajuste_data: 'Ajuste de Data',
  pendente_encerramento: 'Pendente Encerramento',
};

export function formatarStatusSIG(status?: StatusSincronizacaoSIG | string): string {
  if (!status) return 'Pendente Abertura';
  return STATUS_SIG_LABELS[status as StatusSincronizacaoSIG] || status;
}

const ROLE_LABELS: Record<Exclude<Role, null>, string> = {
  superadmin: 'Super Admin',
  regis: 'Gestão',
  max: 'Recepção',
  aline: 'Consultoria Tarde',
  laize: 'Consultoria Noite',
  arthur: 'Mentorado',
};

export function formatarRole(role?: Role | string): string {
  if (!role) return 'Sistema';
  return ROLE_LABELS[role as Exclude<Role, null>] || role;
}
