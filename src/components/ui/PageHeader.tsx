import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  description,
  actions,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-border-subtle',
      className
    )}
  >
    <div className="min-w-0 space-y-1">
      {eyebrow && (
        <p className="text-[11px] font-medium uppercase tracking-wider text-foreground-muted truncate">
          {eyebrow}
        </p>
      )}
      <h1 className="text-xl sm:text-2xl font-semibold text-foreground tracking-tight leading-snug">
        {title}
      </h1>
      {description && (
        <p className="text-xs sm:text-sm text-foreground-secondary max-w-2xl">
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
    )}
  </div>
);

export interface StatCardProps {
  label: string;
  value: string | number;
  meta?: string;
  icon?: React.ReactNode;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'accent';
  onClick?: () => void;
  actionLabel?: string;
}

const iconToneClasses: Record<NonNullable<StatCardProps['tone']>, string> = {
  neutral: 'bg-subtle text-foreground-secondary border-border-subtle',
  accent: 'bg-accent-soft text-accent-soft-text border-accent-soft-border',
  success: 'bg-success-bg text-success-text border-success-border',
  warning: 'bg-warning-bg text-warning-text border-warning-border',
  danger: 'bg-danger-bg text-danger-text border-danger-border',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  meta,
  icon,
  tone = 'neutral',
  onClick,
  actionLabel,
}) => {
  const Component = onClick ? 'button' : 'div';
  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'w-full text-left bg-surface border border-border-subtle rounded-card p-4 transition-colors duration-150',
        onClick && 'hover:border-border-strong cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-foreground-secondary leading-snug">{label}</span>
        {icon && (
          <div className={cn('p-1.5 rounded-control border shrink-0', iconToneClasses[tone])}>
            {icon}
          </div>
        )}
      </div>
      <div className="mt-2.5 text-2xl font-semibold text-foreground tabular-nums tracking-tight">
        {value}
      </div>
      {(meta || actionLabel) && (
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-foreground-muted">
          <span className="truncate">{meta}</span>
          {actionLabel && (
            <span className="inline-flex items-center gap-0.5 text-accent-soft-text font-medium shrink-0 group-hover:underline">
              {actionLabel}
              <ChevronRight className="w-3 h-3" strokeWidth={1.75} />
            </span>
          )}
        </div>
      )}
    </Component>
  );
};
