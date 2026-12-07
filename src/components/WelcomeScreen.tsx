import { useState } from 'react';
import { ArrowLeft, ArrowRight, Pencil, User } from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import { MORNING_DESK_IMG } from '../data/initialData';
import { formatFullDateLabel } from '../utils/date';
import { ReactTimeStepper } from './ReactTimePicker';

const QUICK_DEPARTURE_PRESETS = ['06:30', '07:00', '07:30', '08:00'];

export function WelcomeScreen() {
  const {
    now,
    currentTimeHHMM,
    profile,
    welcomePreview,
    completeOnboarding,
    closeWelcomePreview,
  } = usePagiku();
  const [nickname, setNickname] = useState(profile.name || 'Julianto');
  const [targetTime, setTargetTime] = useState(profile.targetDepartureTime || '07:30');
  const [nameError, setNameError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = nickname.trim();
    if (!clean) {
      setNameError('Nama panggilan wajib diisi.');
      return;
    }
    completeOnboarding(clean, targetTime);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#D5E6FF] via-[#EAF3FF] to-[#F5F9FF] dark:from-[#0b1322] dark:via-[#111c30] dark:to-[#162238] text-on-surface dark:text-slate-100 flex flex-col justify-center px-3.5 sm:px-5 py-5 sm:py-8 lg:py-12 transition-colors">
      {welcomePreview && (
        <div className="w-full max-w-5xl mx-auto mb-3 sm:mb-4">
          <button
            type="button"
            onClick={closeWelcomePreview}
            className="inline-flex items-center gap-1.5 px-3.5 h-11 rounded-2xl bg-white/90 dark:bg-slate-900 text-on-surface dark:text-white text-[13px] font-semibold shadow-xs active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>
        </div>
      )}
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-center">
        {/* Hero Column */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left">
          <div className="w-full max-w-[260px] sm:max-w-sm lg:max-w-md aspect-[16/9] sm:aspect-[16/10] rounded-3xl overflow-hidden shadow-[0_12px_32px_rgba(70,115,180,0.14)] mb-4 sm:mb-6 border border-white/70 dark:border-slate-800">
            <img
              src={MORNING_DESK_IMG}
              alt="Meja persiapan pagi dengan catatan dan minuman hangat"
              className="w-full h-full object-cover"
            />
          </div>

          <h1 className="font-display text-[28px] sm:text-[32px] lg:text-[42px] leading-[1.15] font-bold tracking-tight text-on-surface dark:text-white mb-1.5 sm:mb-2">
            Pagiku
          </h1>

          <p className="text-[12px] sm:text-[13px] font-semibold text-[#0e5fab] dark:text-[#6ca8f9] mb-1.5 sm:mb-2 tabular-nums">
            {formatFullDateLabel(now)} · {currentTimeHHMM} WIB
          </p>

          <p className="text-[14px] sm:text-[15px] lg:text-[17px] text-on-surface-variant dark:text-slate-300 max-w-md leading-relaxed">
            Atur rutinitas pagi dan berangkat kuliah tepat waktu.
          </p>
        </div>

        {/* Setup Card Column */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-8 shadow-[0_12px_36px_rgba(70,115,180,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.35)] flex flex-col gap-4 sm:gap-5"
          >
            {/* Nickname Input */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="input-nickname"
                className="text-[13px] font-medium text-on-surface-variant dark:text-slate-300"
              >
                Nama Panggilan
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 absolute left-4 text-secondary dark:text-sky-300 pointer-events-none" />
                <input
                  id="input-nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => {
                    setNickname(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  placeholder="Masukkan nama"
                  className={`w-full h-12 pl-11 pr-10 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white font-display font-semibold text-[15px] placeholder:text-outline-variant focus:outline-none focus:ring-2 transition-all ${
                    nameError ? 'ring-2 ring-error/60 focus:ring-error' : 'focus:ring-[#6ca8f9]/50'
                  }`}
                />
                <Pencil className="w-4 h-4 absolute right-3.5 text-outline dark:text-slate-400 pointer-events-none" />
              </div>
              {nameError && <p className="text-xs text-error font-medium">{nameError}</p>}
            </div>

            {/* Direct Target Departure Selector (inline, zero extra modal) */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-on-surface-variant dark:text-slate-300">
                  Target Berangkat
                </span>
                <span className="font-display text-[13px] font-bold text-[#0e5fab] dark:text-[#6ca8f9] tabular-nums">
                  {targetTime} WIB
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {QUICK_DEPARTURE_PRESETS.map((preset) => {
                  const selected = targetTime === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTargetTime(preset)}
                      className={`min-h-[42px] py-2 rounded-xl font-display text-[13px] font-bold tabular-nums transition-all duration-300 ease-spring cursor-pointer ${
                        selected
                          ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 scale-[1.03] active:scale-95 shadow-sm'
                          : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 hover:bg-primary-fixed/40'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              <ReactTimeStepper value={targetTime} onChange={setTargetTime} compact />
            </div>

            {/* Primary CTA */}
            <button
              type="submit"
              className="w-full h-13 mt-1 rounded-2xl bg-[#0e5fab] hover:bg-[#0c5396] dark:bg-[#6ca8f9] dark:hover:bg-[#5b99ec] text-white dark:text-slate-950 font-display font-bold text-[16px] flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-md"
            >
              <span>Mulai</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
