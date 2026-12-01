import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { StatusAgendamento, BloqueioAgenda } from '../types';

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
