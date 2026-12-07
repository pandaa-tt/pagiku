import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp, Clock, X } from 'lucide-react';

function parseHHMM(hhmm: string): { hour: number; minute: number } {
  const [rawH, rawM] = hhmm.split(':').map(Number);
  const hour = Number.isFinite(rawH) ? ((rawH % 24) + 24) % 24 : 7;
  const minute = Number.isFinite(rawM) ? ((rawM % 60) + 60) % 60 : 0;
  return { hour, minute };
}

function formatHHMM(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

interface ReactTimeStepperProps {
  value: string; // "HH:MM"
  onChange: (next: string) => void;
  minuteStep?: number;
  compact?: boolean;
}

export function ReactTimeStepper({
  value,
  onChange,
  minuteStep = 1,
  compact = false,
}: ReactTimeStepperProps) {
  const { hour, minute } = parseHHMM(value);
  const [hourFocused, setHourFocused] = useState(false);
  const [minuteFocused, setMinuteFocused] = useState(false);
  const [hourText, setHourText] = useState(() => String(hour).padStart(2, '0'));
  const [minuteText, setMinuteText] = useState(() => String(minute).padStart(2, '0'));
  const minuteInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!hourFocused) {
      setHourText(String(hour).padStart(2, '0'));
    }
  }, [hour, hourFocused]);

  useEffect(() => {
    if (!minuteFocused) {
      setMinuteText(String(minute).padStart(2, '0'));
    }
  }, [minute, minuteFocused]);

  const adjustHour = (delta: number) => {
    const nextH = (hour + delta + 24) % 24;
    onChange(formatHHMM(nextH, minute));
  };

  const adjustMinute = (delta: number) => {
    const nextM = (minute + delta + 60) % 60;
    onChange(formatHHMM(hour, nextM));
  };

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
    if (digits === '') {
      setHourText('');
      return;
    }
    const raw = parseInt(digits, 10);
    const clamped = Math.min(23, Math.max(0, raw));
    setHourText(raw > 23 ? String(clamped).padStart(2, '0') : digits);
    onChange(formatHHMM(clamped, minute));
  };

  const handleHourBlur = () => {
    setHourFocused(false);
    const parsed = parseInt(hourText, 10);
    const clamped = Number.isFinite(parsed) ? Math.min(23, Math.max(0, parsed)) : hour;
    setHourText(String(clamped).padStart(2, '0'));
    onChange(formatHHMM(clamped, minute));
  };

  const handleMinuteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 2);
    if (digits === '') {
      setMinuteText('');
      return;
    }
    const raw = parseInt(digits, 10);
    const clamped = Math.min(59, Math.max(0, raw));
    setMinuteText(raw > 59 ? String(clamped).padStart(2, '0') : digits);
    onChange(formatHHMM(hour, clamped));
  };

  const handleMinuteBlur = () => {
    setMinuteFocused(false);
    const parsed = parseInt(minuteText, 10);
    const clamped = Number.isFinite(parsed) ? Math.min(59, Math.max(0, parsed)) : minute;
    setMinuteText(String(clamped).padStart(2, '0'));
    onChange(formatHHMM(hour, clamped));
  };

  return (
    <div
      className={`bg-surface-container-low dark:bg-slate-800 rounded-2xl flex items-center justify-around ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      {/* Hour column */}
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          aria-label="Tambah jam"
          onClick={() => adjustHour(1)}
          className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center text-on-surface dark:text-white active:scale-90 hover:bg-[#0e5fab] hover:text-white transition-all duration-300 ease-spring cursor-pointer shadow-xs"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <input
          type="text"
          inputMode="numeric"
          maxLength={2}
          aria-label="Jam (00 sampai 23)"
          value={hourText}
          onFocus={(e) => {
            setHourFocused(true);
            e.target.select();
          }}
          onClick={(e) => e.currentTarget.select()}
          onChange={handleHourChange}
          onBlur={handleHourBlur}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              minuteInputRef.current?.focus();
            }
          }}
          className={`bg-white dark:bg-slate-900 border border-surface-container dark:border-slate-700 rounded-2xl text-center font-display leading-tight text-on-surface dark:text-white font-extrabold tabular-nums shadow-xs focus:outline-none focus:ring-2 focus:ring-[#6ca8f9] transition-all ${
            compact ? 'w-16 h-12 text-[26px]' : 'w-20 h-14 text-[32px]'
          }`}
        />
        <button
          type="button"
          aria-label="Kurangi jam"
          onClick={() => adjustHour(-1)}
          className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center text-on-surface dark:text-white active:scale-90 hover:bg-[#0e5fab] hover:text-white transition-all duration-300 ease-spring cursor-pointer shadow-xs"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      <div
        className={`font-display text-[#0e5fab] dark:text-[#6ca8f9] font-extrabold select-none ${
          compact ? 'text-[28px]' : 'text-[34px]'
        }`}
      >
        :
      </div>

      {/* Minute column */}
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          aria-label="Tambah menit"
          onClick={() => adjustMinute(minuteStep)}
          className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center text-on-surface dark:text-white active:scale-90 hover:bg-[#0e5fab] hover:text-white transition-all duration-300 ease-spring cursor-pointer shadow-xs"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <input
          ref={minuteInputRef}
          type="text"
          inputMode="numeric"
          maxLength={2}
          aria-label="Menit (00 sampai 59)"
          value={minuteText}
          onFocus={(e) => {
            setMinuteFocused(true);
            e.target.select();
          }}
          onClick={(e) => e.currentTarget.select()}
          onChange={handleMinuteChange}
          onBlur={handleMinuteBlur}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          className={`bg-white dark:bg-slate-900 border border-surface-container dark:border-slate-700 rounded-2xl text-center font-display leading-tight text-on-surface dark:text-white font-extrabold tabular-nums shadow-xs focus:outline-none focus:ring-2 focus:ring-[#6ca8f9] transition-all ${
            compact ? 'w-16 h-12 text-[26px]' : 'w-20 h-14 text-[32px]'
          }`}
        />
        <button
          type="button"
          aria-label="Kurangi menit"
          onClick={() => adjustMinute(-minuteStep)}
          className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 flex items-center justify-center text-on-surface dark:text-white active:scale-90 hover:bg-[#0e5fab] hover:text-white transition-all duration-300 ease-spring cursor-pointer shadow-xs"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface ReactTimeFieldProps {
  value: string;
  onChange: (next: string) => void;
  ariaLabel: string;
  modalTitle?: string;
  presets?: string[];
  compact?: boolean;
  className?: string;
}

export function ReactTimeField({
  value,
  onChange,
  ariaLabel,
  modalTitle = 'Pilih Waktu',
  presets = ['06:30', '07:00', '07:30', '08:00'],
  compact = false,
  className = '',
}: ReactTimeFieldProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const handleOpen = () => {
    setDraft(value || '07:00');
    setOpen(true);
  };

  const handleConfirm = () => {
    onChange(draft);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={handleOpen}
        className={`${
          compact
            ? 'h-8 px-2 rounded-lg text-[12px] gap-1'
            : 'w-full h-11 px-3.5 rounded-xl text-[14px] justify-between gap-2'
        } bg-surface-container-low dark:bg-slate-800 hover:bg-surface-container dark:hover:bg-slate-700/80 text-on-surface dark:text-white font-semibold flex items-center transition-all duration-300 ease-spring cursor-pointer tabular-nums ${className}`}
      >
        <span>{value || '07:00'}</span>
        {!compact && <Clock className="w-4 h-4 text-[#0e5fab] dark:text-[#6ca8f9] shrink-0" />}
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="animate-modal-backdrop fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div className="animate-modal-pop w-full max-w-sm bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4">
              <div className="w-12 h-1.5 rounded-full bg-surface-variant dark:bg-slate-700 mx-auto -mt-1 sm:hidden" />
              <div className="flex items-center justify-between">
                <h4 className="font-display text-[17px] font-bold text-on-surface dark:text-white">
                  {modalTitle}
                </h4>
                <button
                  type="button"
                  aria-label="Tutup pemilih waktu"
                  onClick={() => setOpen(false)}
                  className="w-9 h-9 rounded-full bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {presets.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {presets.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setDraft(p)}
                      className={`py-2 rounded-xl font-display text-[13px] font-bold tabular-nums transition-all duration-300 ease-spring cursor-pointer ${
                        draft === p
                          ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 scale-[1.03] active:scale-95 shadow-sm'
                          : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 hover:bg-primary-fixed/40'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}

              <ReactTimeStepper value={draft} onChange={setDraft} compact />

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 font-semibold text-sm active:scale-95 transition-transform cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold text-sm active:scale-95 transition-transform cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
