import { useEffect, useState } from 'react';

const DURATION_PRESETS = [10, 15, 25, 45];
const MAX_TYPED_MINUTES = 240;
const SLIDER_MAX = 60;

interface DurationControlProps {
  value: number;
  onChange: (next: number) => void;
  label?: string;
  ariaLabel?: string;
  surface?: 'card' | 'nested';
}

export function DurationControl({
  value,
  onChange,
  label = 'Durasi',
  ariaLabel = 'Slider durasi menit',
  surface = 'card',
}: DurationControlProps) {
  const [textDraft, setTextDraft] = useState(String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setTextDraft(String(value));
    }
  }, [value, isFocused]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d]/g, '');
    setTextDraft(raw);
    if (raw === '') return;
    const parsed = parseInt(raw, 10);
    if (Number.isFinite(parsed)) {
      onChange(Math.min(MAX_TYPED_MINUTES, Math.max(0, parsed)));
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (textDraft.trim() === '') {
      onChange(0);
      setTextDraft('0');
      return;
    }
    const parsed = parseInt(textDraft, 10);
    const clamped = Number.isFinite(parsed)
      ? Math.min(MAX_TYPED_MINUTES, Math.max(0, parsed))
      : 0;
    onChange(clamped);
    setTextDraft(String(clamped));
  };

  const isNested = surface === 'nested';

  const inactivePresetClass = isNested
    ? 'bg-white dark:bg-slate-900 text-on-surface dark:text-slate-200 font-medium hover:bg-primary-fixed/30 dark:hover:bg-slate-700'
    : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 font-medium hover:bg-surface-container dark:hover:bg-slate-700';

  const inputBgClass = isNested
    ? 'bg-white dark:bg-slate-900'
    : 'bg-surface-container-low dark:bg-slate-800';

  const sliderBgClass = isNested
    ? 'bg-white dark:bg-slate-900'
    : 'bg-surface-container-low dark:bg-slate-800';

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span
          className={
            isNested
              ? 'text-[12px] font-semibold text-on-surface-variant dark:text-slate-300'
              : 'font-display text-[15px] font-semibold text-on-surface dark:text-white'
          }
        >
          {label}
        </span>

        <label className="flex items-center gap-1.5 cursor-text">
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={3}
            value={textDraft}
            onFocus={(e) => {
              setIsFocused(true);
              e.currentTarget.select();
            }}
            onChange={handleTextChange}
            onBlur={handleBlur}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            aria-label={`${label} dalam menit`}
            className={`w-14 h-9 px-2 rounded-xl text-center font-display text-[14px] font-bold text-[#0e5fab] dark:text-[#6ca8f9] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#6ca8f9] transition-all ${inputBgClass}`}
          />
          <span className="text-[12px] font-semibold text-on-surface-variant dark:text-slate-400">
            mnt
          </span>
        </label>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {DURATION_PRESETS.map((preset) => {
          const selected = value === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(preset)}
              className={`rounded-xl text-center text-[13px] active:scale-95 transition-all duration-300 ease-spring cursor-pointer whitespace-nowrap tabular-nums ${
                isNested ? 'py-2 px-1 min-h-[38px]' : 'py-2.5 px-1 min-h-[42px]'
              } ${
                selected
                  ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-bold scale-[1.03] shadow-sm'
                  : inactivePresetClass
              }`}
            >
              {preset}m
            </button>
          );
        })}
      </div>

      <div className="pt-0.5 flex flex-col gap-1">
        <input
          type="range"
          min={0}
          max={SLIDER_MAX}
          step={1}
          value={Math.min(SLIDER_MAX, value)}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={ariaLabel}
          className={`w-full h-2 rounded-lg cursor-pointer accent-[#0e5fab] dark:accent-[#6ca8f9] ${sliderBgClass}`}
        />
        <div className="flex justify-between text-[11px] text-on-surface-variant dark:text-slate-400 px-0.5 tabular-nums">
          <span>0m</span>
          <span>{value === 0 ? 'Tanpa timer' : value > SLIDER_MAX ? `${value}m` : '30m'}</span>
          <span>60m</span>
        </div>
      </div>
    </div>
  );
}
