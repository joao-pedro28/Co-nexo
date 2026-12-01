import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

/* 1. SKELETON (Loading State) */
export const Skeleton: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, ...props }) => (
  <div
    className={cn('animate-pulse rounded-control bg-subtle border border-border-subtle/50', className)}
    {...props}
  />
);

export const PageSkeleton: React.FC = () => (
  <div className="space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-subtle">
      <div className="space-y-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-6 w-64" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-28" />
      </div>
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-surface border border-border-subtle rounded-card p-4 space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-3 w-36" />
        </div>
      ))}
    </div>
    <div className="bg-surface border border-border-subtle rounded-card p-4 space-y-3">
      <Skeleton className="h-4 w-44" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  </div>
);

/* 2. EMPTY STATE */
export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center text-center py-10 px-4 rounded-card border border-dashed border-border-strong bg-subtle/30',
      className
    )}
  >
    <div className="w-10 h-10 rounded-card bg-surface border border-border-subtle flex items-center justify-center text-foreground-muted mb-3">
      {icon || <Inbox className="w-5 h-5" strokeWidth={1.75} />}
    </div>
    <h4 className="text-sm font-semibold text-foreground">{title}</h4>
    {description && (
      <p className="text-xs text-foreground-secondary mt-1 max-w-sm leading-relaxed">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/* 3. ERROR STATE */
export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Não foi possível carregar esta seção',
  description = 'Ocorreu uma falha inesperada ao processar os dados. Tente novamente.',
  onRetry,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center text-center py-10 px-4 rounded-card border border-danger-border bg-danger-bg/60',
      className
    )}
  >
    <div className="w-10 h-10 rounded-card bg-surface border border-danger-border flex items-center justify-center text-danger-text mb-3">
      <AlertCircle className="w-5 h-5" strokeWidth={1.75} />
    </div>
    <h4 className="text-sm font-semibold text-foreground">{title}</h4>
    <p className="text-xs text-foreground-secondary mt-1 max-w-sm leading-relaxed">{description}</p>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
        <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
        Tentar novamente
      </Button>
    )}
  </div>
);

/* ERROR BOUNDARY RECUPERÁVEL */
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Erro inesperado de renderização.' };
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 max-w-xl mx-auto my-12">
          <ErrorState
            title="Erro ao renderizar esta tela"
            description={this.state.message}
            onRetry={this.handleReset}
          />
        </div>
      );
    }
    return this.props.children;
  }
}
