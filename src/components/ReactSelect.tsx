import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
  hint?: string;
}

interface ReactSelectProps<T extends string | number> {
  value: T;
  options: SelectOption<T>[];
  onChange: (next: T) => void;
  ariaLabel: string;
  title?: string;
  disabled?: boolean;
  presentation?: 'dropdown' | 'sheet';
  compact?: boolean;
  className?: string;
}

export function ReactSelect<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  title,
  disabled = false,
  presentation = 'dropdown',
  compact = false,
  className = '',
}: ReactSelectProps<T>) {
  const [open, setOpen] = useState(false);

  const selected = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open]);

  const handleSelect = (val: T) => {
    onChange(val);
    setOpen(false);
  };

  return (
    <div className={`relative ${compact ? 'inline-block' : 'w-full'}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`flex items-center justify-between gap-2 text-left transition-all duration-300 ease-spring focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]/50 ${
          compact
            ? 'h-8 px-2.5 rounded-lg text-[11px] font-semibold'
            : 'w-full h-11 px-3.5 rounded-xl text-[14px]'
        } ${
          disabled
            ? 'bg-surface-container-low/70 dark:bg-slate-800/50 text-on-surface-variant/60 dark:text-slate-500 cursor-default'
            : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white hover:bg-surface-container dark:hover:bg-slate-700/80 cursor-pointer'
        } ${open && !disabled ? 'ring-2 ring-[#6ca8f9]/60' : ''} ${className}`}
      >
        <span className="truncate">{selected?.label ?? String(value)}</span>
        <ChevronDown
          className={`shrink-0 text-on-surface-variant dark:text-slate-400 transition-transform duration-300 ease-spring ${
            compact ? 'w-3.5 h-3.5' : 'w-4 h-4'
          } ${open ? 'rotate-180' : 'rotate-0'}`}
        />
      </button>

      {/* Inline Dropdown Popover */}
      {open && presentation === 'dropdown' && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="listbox"
            aria-label={ariaLabel}
            className="animate-dropdown-pop absolute left-0 right-0 top-[calc(100%+6px)] z-50 min-w-[160px] rounded-2xl bg-white dark:bg-slate-900 border border-surface-container dark:border-slate-700 shadow-xl p-1.5 flex flex-col gap-1 max-h-60 overflow-y-auto"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelect(opt.value)}
                  className={`w-full px-3 py-2.5 rounded-xl text-left text-[13px] flex items-center justify-between gap-2 transition-all duration-300 ease-spring cursor-pointer ${
                    isSelected
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold active:scale-[0.97]'
                      : 'text-on-surface dark:text-slate-200 hover:bg-surface-container-low dark:hover:bg-slate-800 font-medium'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-4 h-4 shrink-0 animate-check-pop" strokeWidth={2.6} />}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Portal Sheet Modal (never clipped by overflow-y-auto parents on mobile) */}
      {open &&
        presentation === 'sheet' &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="animate-modal-backdrop fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div
              role="listbox"
              aria-label={ariaLabel}
              className="animate-modal-pop w-full max-w-sm bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-5 shadow-2xl flex flex-col gap-3"
            >
              <div className="w-12 h-1.5 rounded-full bg-surface-variant dark:bg-slate-700 mx-auto sm:hidden" />
              <div className="flex items-center justify-between">
                <h4 className="font-display text-[16px] font-bold text-on-surface dark:text-white">
                  {title || ariaLabel}
                </h4>
                <button
                  type="button"
                  aria-label="Tutup pilihan"
                  onClick={() => setOpen(false)}
                  className="w-9 h-9 rounded-full bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto pr-0.5">
                {options.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(opt.value)}
                      className={`w-full px-3.5 py-3 rounded-xl text-left text-[14px] flex items-center justify-between gap-2 transition-all duration-300 ease-spring cursor-pointer ${
                        isSelected
                          ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold scale-[1.01] active:scale-[0.98]'
                          : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 hover:bg-surface-container dark:hover:bg-slate-700 font-medium'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      {isSelected && (
                        <Check className="w-4 h-4 shrink-0 animate-check-pop" strokeWidth={2.8} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
