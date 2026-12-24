import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { normalizeSearch } from '../data/presets';
import type { QuestionOption } from '../types/funnel';

interface StatePickerModalProps {
  open: boolean;
  options: QuestionOption[];
  excludeLabel?: string;
  onClose: () => void;
  onSelect: (option: QuestionOption, index: number) => void;
}

export function StatePickerModal({
  open,
  options,
  excludeLabel = 'São Paulo',
  onClose,
  onSelect,
}: StatePickerModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const normalized = normalizeSearch(query.trim());
    return options
      .map((option, index) => ({ option, index }))
      .filter(({ option }) => option.label !== excludeLabel)
      .filter(({ option }) => normalizeSearch(option.label).includes(normalized));
  }, [options, excludeLabel, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="state-picker-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-sheet)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="state-picker-title" className="text-base font-semibold text-ink">
            Selecione o estado
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar seletor de estados"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative mb-3">
          <Search
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Pesquisar estado"
            aria-label="Pesquisar estado"
            className="h-11 w-full rounded-xl border border-line bg-surface-subtle pr-3 pl-9 text-sm text-ink placeholder:text-ink-muted focus:border-emerald-brand focus:bg-surface focus:outline-none"
          />
        </div>

        <div
          className="max-h-[52dvh] overflow-y-auto pr-1"
          role="listbox"
          aria-label="Lista de estados"
        >
          {filtered.map(({ option, index }) => (
            <button
              key={option.id}
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => {
                onSelect(option, index);
                onClose();
              }}
              className="flex min-h-[44px] w-full items-center rounded-lg px-3 text-left text-sm text-ink transition-colors hover:bg-emerald-soft hover:text-emerald-brand"
            >
              {option.label}
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-ink-muted">
              Nenhum estado encontrado.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
