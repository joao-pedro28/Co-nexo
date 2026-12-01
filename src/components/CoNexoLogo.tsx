import React from 'react';
import { cn } from '../lib/utils';

interface CoNexoLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'light' | 'dark';
  withTagline?: boolean;
  className?: string;
}

export const CoNexoLogo: React.FC<CoNexoLogoProps> = ({
  size = 'md',
  withTagline = false,
  className,
}) => {
  const sizeClasses = {
    sm: { title: 'text-lg', sub: 'text-[9px]' },
    md: { title: 'text-xl', sub: 'text-[10px]' },
    lg: { title: 'text-2xl', sub: 'text-[11px]' },
    xl: { title: 'text-3xl', sub: 'text-xs' },
  };

  const selectedSize = sizeClasses[size];

  return (
    <div className={cn('flex flex-col select-none', className)}>
      <div className={cn('flex items-baseline font-extrabold tracking-tight font-brand leading-none', selectedSize.title)}>
        <span className="text-brand-lime">co.</span>
        <span className="text-brand-navy">nexo</span>
      </div>

      <div className="flex items-center gap-1.5 mt-0.5">
        <span className={cn('font-bold uppercase tracking-wider font-brand text-foreground-secondary', selectedSize.sub)}>
          Senac
        </span>
        <span className="w-1.5 h-1.5 rounded-full bg-brand-lime" />
        {withTagline && (
          <span className={cn('font-medium text-foreground-muted', selectedSize.sub)}>
            Empreendedorismo
          </span>
        )}
      </div>
    </div>
  );
};
