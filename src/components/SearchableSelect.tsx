import React, { useState, useRef, useEffect } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Search, ChevronDown, Check, Plus, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  className?: string;
  allowCustom?: boolean;
  align?: 'left' | 'right';
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Selecione uma categoria...',
  className = '',
  allowCustom = true,
  align = 'left',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const normalize = (str: string) =>
    str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const filteredOptions = options.filter((opt) =>
    normalize(opt).includes(normalize(searchTerm))
  );

  const exactMatch = options.some(
    (opt) => normalize(opt) === normalize(searchTerm.trim())
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [searchTerm, isOpen]);

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setSearchTerm('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => Math.min(prev + 1, Math.max(filteredOptions.length - 1, 0)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredOptions[activeIndex]) {
        handleSelect(filteredOptions[activeIndex]);
      } else if (allowCustom && searchTerm.trim()) {
        handleSelect(searchTerm.trim());
      }
    }
  };

  return (
    <PopoverPrimitive.Root open={isOpen} onOpenChange={setIsOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          className={cn(
            'w-full h-9 px-3 bg-surface border border-border-subtle rounded-control text-xs text-left',
            'flex items-center justify-between gap-2 text-foreground',
            'hover:border-border-strong focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors cursor-pointer',
            className
          )}
        >
          <span className={cn('truncate', !value ? 'text-foreground-muted' : 'font-medium')}>
            {value || placeholder}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            {value && (
              <span
                role="button"
                tabIndex={-1}
                onClick={handleClear}
                className="p-0.5 hover:bg-subtle rounded text-foreground-muted hover:text-foreground"
                title="Limpar seleção"
              >
                <X className="w-3 h-3" strokeWidth={1.75} />
              </span>
            )}
            <ChevronDown
              className={cn('w-3.5 h-3.5 text-foreground-muted transition-transform', isOpen && 'rotate-180')}
              strokeWidth={1.75}
            />
          </div>
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align={align === 'right' ? 'end' : 'start'}
          sideOffset={4}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            searchInputRef.current?.focus();
          }}
          className="z-50 w-[var(--radix-popover-trigger-width)] min-w-[260px] bg-surface border border-border-subtle rounded-card shadow-sm overflow-hidden"
        >
          <div className="p-2 border-b border-border-subtle bg-subtle/50 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-foreground-muted shrink-0" strokeWidth={1.75} />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Pesquisar..."
              className="w-full bg-transparent text-xs text-foreground focus:outline-none placeholder:text-foreground-muted border-none p-0"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-foreground-muted hover:text-foreground cursor-pointer"
                aria-label="Limpar busca"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
            {allowCustom && searchTerm.trim() && !exactMatch && (
              <button
                type="button"
                onClick={() => handleSelect(searchTerm.trim())}
                className="w-full px-2.5 py-1.5 text-xs text-left rounded-control text-accent-soft-text bg-accent-soft hover:opacity-90 font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span className="truncate">Usar: &ldquo;{searchTerm.trim()}&rdquo;</span>
              </button>
            )}

            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt, idx) => {
                const isSelected = value === opt;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelect(opt)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={cn(
                      'w-full px-2.5 py-1.5 text-xs text-left rounded-control flex items-center justify-between gap-2 transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-accent text-accent-foreground font-medium'
                        : isActive
                        ? 'bg-subtle text-foreground'
                        : 'text-foreground-secondary hover:bg-subtle hover:text-foreground'
                    )}
                  >
                    <span className="truncate">{opt}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />}
                  </button>
                );
              })
            ) : !allowCustom || !searchTerm.trim() ? (
              <div className="p-3 text-center text-xs text-foreground-muted">
                Nenhuma opção encontrada
              </div>
            ) : null}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
};
