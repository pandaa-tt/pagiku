import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Bus,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import { CATEGORY_OPTIONS, MORNING_SUNRISE_IMG } from '../data/initialData';
import { playGentleChime, triggerHaptic } from '../utils/audio';
import { formatMinutesDelta } from '../utils/date';
import { AppIcon } from './AppIcon';
import { UserAvatar } from './UserAvatar';

interface ActiveSessionViewProps {
  routineId: string;
}

export function ActiveSessionView({ routineId }: ActiveSessionViewProps) {
  const {
    now,
    todayISO,
    getRoutinesForDate,
    profile,
    toggleRoutine,
    toggleSubtask,
    setOverlay,
    showToast,
  } = usePagiku();

  const dayRoutines = getRoutinesForDate(todayISO);
  const currentIndex = dayRoutines.findIndex((r) => r.id === routineId);
  const currentRoutine = currentIndex >= 0 ? dayRoutines[currentIndex] : dayRoutines[0];

  const [activeId, setActiveId] = useState(currentRoutine?.id || routineId);
  const activeRoutine = dayRoutines.find((r) => r.id === activeId) || currentRoutine;

  const initialSeconds = (activeRoutine?.durationMinutes ?? 15) * 60;
  const [totalDurationSec, setTotalDurationSec] = useState(initialSeconds);
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(initialSeconds > 0);
  const [confirmSkipOpen, setConfirmSkipOpen] = useState(false);

  const endTimestampRef = useRef<number>(Date.now() + initialSeconds * 1000);
  const chimedZeroRef = useRef<boolean>(false);

  // Reset timer when switching active routine
  useEffect(() => {
    const nextSec = (activeRoutine?.durationMinutes ?? 15) * 60;
    setTotalDurationSec(nextSec);
    setSecondsLeft(nextSec);
    setIsRunning(nextSec > 0);
    endTimestampRef.current = Date.now() + nextSec * 1000;
    chimedZeroRef.current = false;
  }, [activeId, activeRoutine?.durationMinutes]);

  // Timestamp-accurate countdown interval
  useEffect(() => {
    if (!isRunning) return;
    endTimestampRef.current = Date.now() + secondsLeft * 1000;

    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining === 0 && !chimedZeroRef.current) {
        chimedZeroRef.current = true;
        setIsRunning(false);
        if (profile.dailyReminderEnabled) {
          playGentleChime(activeRoutine?.alarmSound || profile.alarmSound);
        }
        triggerHaptic(profile.hapticEnabled);
        showToast(`Waktu "${activeRoutine?.title || 'sesi'}" selesai`);
      }
    }, 250);

    return () => window.clearInterval(id);
  }, [
    isRunning,
    profile.dailyReminderEnabled,
    profile.alarmSound,
    profile.hapticEnabled,
    activeRoutine?.alarmSound,
    activeRoutine?.title,
    showToast,
  ]);

  if (!activeRoutine) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-b from-[#D5E6FF] via-[#EAF3FF] to-[#F5F9FF] dark:from-[#0b1322] dark:via-[#111c30] dark:to-[#162238] text-on-surface dark:text-slate-100 flex flex-col items-center justify-center p-6 text-center gap-4">
        <h2 className="font-display text-lg font-bold text-on-surface dark:text-white">
          Belum ada rutinitas terjadwal hari ini
        </h2>
        <button
          type="button"
          onClick={() => setOverlay({ type: 'none' })}
          className="px-5 h-11 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold text-sm cursor-pointer"
        >
          Kembali ke Jadwal
        </button>
      </div>
    );
  }

  const activeIndex = dayRoutines.findIndex((r) => r.id === activeRoutine.id);
  const nextPendingRoutine =
    dayRoutines.slice(activeIndex + 1).find((r) => !r.completed) ||
    dayRoutines.slice(0, activeIndex).find((r) => !r.completed);

  const nextIconName = nextPendingRoutine
    ? CATEGORY_OPTIONS.find((c) => c.name === nextPendingRoutine.category)?.icon || 'sun'
    : 'sun';

  const completedCount = dayRoutines.filter((r) => r.completed).length;
  const totalCount = dayRoutines.length;
  const overallProgress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const circumference = 2 * Math.PI * 102;
  const fraction =
    totalDurationSec > 0 ? Math.max(0, Math.min(1, secondsLeft / totalDurationSec)) : 0;
  const dashOffset = circumference * (1 - fraction);

  const minutes = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedCountdown = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const departureDelta = formatMinutesDelta(profile.targetDepartureTime, now);

  const handleAddFiveMinutes = () => {
    triggerHaptic(profile.hapticEnabled);
    const wasZeroMode = totalDurationSec === 0;
    const nextLeft = secondsLeft + 300;
    setSecondsLeft(nextLeft);
    setTotalDurationSec((t) => Math.max(t, nextLeft));
    endTimestampRef.current = Date.now() + nextLeft * 1000;
    chimedZeroRef.current = false;
    if (wasZeroMode) {
      setIsRunning(true);
    }
    showToast('+5 menit ditambahkan');
  };

  const handleResetTimer = () => {
    triggerHaptic(profile.hapticEnabled);
    const full = (activeRoutine.durationMinutes ?? 15) * 60;
    setTotalDurationSec(full);
    setSecondsLeft(full);
    endTimestampRef.current = Date.now() + full * 1000;
    chimedZeroRef.current = false;
    setIsRunning(false);
  };

  const handleCompleteCurrent = () => {
    if (!activeRoutine.completed) {
      toggleRoutine(activeRoutine.id, todayISO);
    }

    if (nextPendingRoutine) {
      showToast(`Lanjut: ${nextPendingRoutine.title}`);
      setActiveId(nextPendingRoutine.id);
    } else {
      showToast('Semua rutinitas pagi selesai');
      setOverlay({ type: 'none' });
    }
  };

  const handleConfirmSkip = () => {
    setConfirmSkipOpen(false);
    if (nextPendingRoutine) {
      setActiveId(nextPendingRoutine.id);
      showToast(`Beralih ke ${nextPendingRoutine.title}`);
    } else {
      setOverlay({ type: 'none' });
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#D5E6FF] via-[#EAF3FF] to-[#F5F9FF] dark:from-[#0b1322] dark:via-[#111c30] dark:to-[#162238] text-on-surface dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 w-full z-40 pt-safe bg-surface/90 dark:bg-slate-900/95 backdrop-blur-md border-b border-primary-fixed/40 dark:border-slate-800">
        <div className="max-w-5xl mx-auto h-14 px-3.5 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Kembali"
              onClick={() => setOverlay({ type: 'none' })}
              className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full text-on-surface dark:text-white hover:bg-surface-container-low dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-display text-[17px] font-bold text-on-surface dark:text-white">
              Sesi Aktif
            </h1>
          </div>

          <UserAvatar
            name={profile.name}
            className="w-8 h-8 rounded-full ring-2 ring-[#6ca8f9]/40"
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
          {/* Timer Column */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="w-full rounded-3xl bg-white dark:bg-slate-900 shadow-lg p-5 sm:p-8 flex flex-col items-center">
              <div className="text-[12px] font-semibold text-secondary dark:text-sky-300 mb-2 sm:mb-3 tabular-nums">
                {activeRoutine.category} ·{' '}
                {totalDurationSec === 0
                  ? 'Tanpa timer'
                  : `${Math.round(totalDurationSec / 60)} mnt`}
              </div>

              {/* SVG Circular Gauge */}
              <div className="relative w-56 h-56 sm:w-68 sm:h-68 flex items-center justify-center my-1">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 240 240">
                  <defs>
                    <linearGradient id="timerBlueGradient" x1="0%" x2="100%" y1="0%" y2="100%">
                      <stop offset="0%" stopColor="#6ca8f9" />
                      <stop offset="100%" stopColor="#0e5fab" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="120"
                    cy="120"
                    r="102"
                    fill="none"
                    className="stroke-[#EFF4FD] dark:stroke-slate-800"
                    strokeWidth="12"
                  />
                  <circle
                    cx="120"
                    cy="120"
                    r="102"
                    fill="none"
                    stroke="url(#timerBlueGradient)"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-300 ease-linear"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none pointer-events-none px-5">
                  <span className="text-[11px] text-outline dark:text-slate-400 font-medium mb-0.5">
                    {totalDurationSec === 0
                      ? 'Tanpa Timer'
                      : secondsLeft === 0
                      ? 'Waktu Habis'
                      : isRunning
                      ? 'Sisa Waktu'
                      : 'Dijeda'}
                  </span>
                  <span className="font-mono text-[42px] leading-tight text-on-surface dark:text-white font-bold tracking-tight tabular-nums">
                    {formattedCountdown}
                  </span>
                  <h2 className="font-display text-[16px] text-[#0e5fab] dark:text-[#6ca8f9] font-bold mt-1 max-w-[180px] truncate">
                    {activeRoutine.title}
                  </h2>
                </div>
              </div>

              {/* Timer Controls */}
              <div className="flex items-center justify-center gap-4 sm:gap-6 mt-4 sm:mt-5 w-full max-w-sm">
                <button
                  type="button"
                  onClick={handleResetTimer}
                  className="flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-surface-container-low dark:bg-slate-800 hover:bg-surface-container dark:hover:bg-slate-700 flex items-center justify-center text-on-surface-variant dark:text-slate-300 transition-colors">
                    <RotateCcw className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] text-outline dark:text-slate-400">Ulang</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddFiveMinutes}
                  className="flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-surface-container-low dark:bg-slate-800 hover:bg-surface-container dark:hover:bg-slate-700 flex items-center justify-center text-[#0e5fab] dark:text-[#6ca8f9] font-display font-bold text-xs transition-colors">
                    +5m
                  </div>
                  <span className="text-[11px] text-outline dark:text-slate-400">Tambah</span>
                </button>

                {totalDurationSec === 0 ? (
                  <button
                    type="button"
                    aria-label="Selesaikan rutinitas"
                    onClick={handleCompleteCurrent}
                    className="w-16 h-16 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 ease-spring cursor-pointer bg-tertiary-container text-white scale-105 shadow-xl active:scale-95"
                  >
                    <Check className="w-7 h-7" strokeWidth={2.8} />
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label={isRunning ? 'Jeda' : 'Lanjutkan'}
                    onClick={() => {
                      if (!isRunning && secondsLeft === 0) {
                        const full = totalDurationSec;
                        setSecondsLeft(full);
                        endTimestampRef.current = Date.now() + full * 1000;
                        chimedZeroRef.current = false;
                        setIsRunning(true);
                      } else {
                        setIsRunning((r) => !r);
                      }
                    }}
                    className={`w-16 h-16 rounded-full shadow-lg flex items-center justify-center transition-all duration-300 ease-spring cursor-pointer ${
                      isRunning
                        ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 scale-100'
                        : 'bg-tertiary-container text-white scale-105 shadow-xl'
                    }`}
                  >
                    {isRunning ? (
                      <Pause className="w-7 h-7 fill-current" />
                    ) : (
                      <Play className="w-7 h-7 fill-current ml-0.5" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setConfirmSkipOpen(true)}
                  className="flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
                >
                  <div className="w-11 h-11 rounded-full bg-surface-container-low dark:bg-slate-800 hover:bg-surface-container dark:hover:bg-slate-700 flex items-center justify-center text-on-surface-variant dark:text-slate-300 transition-colors">
                    <SkipForward className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] text-outline dark:text-slate-400">Lewati</span>
                </button>
              </div>
            </div>

            {/* Primary Complete CTA */}
            <button
              type="button"
              onClick={handleCompleteCurrent}
              className="w-full h-14 px-6 rounded-2xl bg-tertiary-container hover:brightness-95 text-white flex items-center justify-center gap-2.5 shadow-md active:scale-[0.98] transition-all cursor-pointer font-display text-[16px] font-bold"
            >
              <Check className="w-5 h-5" strokeWidth={2.8} />
              <span>Selesai &amp; Lanjut</span>
            </button>

            {/* Mobile-First Checklist (directly under timer CTA) */}
            {activeRoutine.subtasks.length > 0 && (
              <div className="lg:hidden w-full rounded-2xl bg-white dark:bg-slate-900 shadow-sm p-4 flex flex-col gap-2">
                <span className="text-[12px] font-bold text-on-surface dark:text-white">
                  Checklist
                </span>
                {activeRoutine.subtasks.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleSubtask(activeRoutine.id, st.id, todayISO)}
                    className="flex items-center gap-2.5 p-2.5 min-h-[42px] rounded-xl bg-surface-container-low dark:bg-slate-800 hover:bg-surface-container dark:hover:bg-slate-700 text-left transition-colors cursor-pointer"
                  >
                    {st.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-tertiary-container shrink-0 animate-check-pop" />
                    ) : (
                      <Circle className="w-4 h-4 text-outline dark:text-slate-400 shrink-0" />
                    )}
                    <span
                      className={`text-sm ${
                        st.completed
                          ? 'line-through text-outline dark:text-slate-500'
                          : 'text-on-surface dark:text-slate-200'
                      }`}
                    >
                      {st.title}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Context Column */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {/* Morning Photo Card with live departure countdown */}
            <div className="w-full h-36 rounded-2xl overflow-hidden relative shadow-sm">
              <img
                src={MORNING_SUNRISE_IMG}
                alt="Suasana pagi cerah"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent flex items-end p-4">
                <div className="flex items-center justify-between w-full text-white">
                  <div className="flex items-center gap-2">
                    <Bus className="w-4 h-4 text-sky-300" />
                    <div className="flex flex-col">
                      <span className="text-xs font-medium">Target Berangkat</span>
                      <span className="text-[11px] text-white/80 tabular-nums">
                        {departureDelta.label}
                      </span>
                    </div>
                  </div>
                  <span className="font-display font-bold text-base tabular-nums">
                    {profile.targetDepartureTime} WIB
                  </span>
                </div>
              </div>
            </div>

            {/* Desktop Subtasks */}
            {activeRoutine.subtasks.length > 0 && (
              <div className="hidden lg:flex w-full rounded-2xl bg-white dark:bg-slate-900 shadow-sm p-4 flex-col gap-2">
                <span className="text-[12px] font-bold text-on-surface dark:text-white">
                  Checklist
                </span>
                {activeRoutine.subtasks.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleSubtask(activeRoutine.id, st.id, todayISO)}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-surface-container-low dark:bg-slate-800 hover:bg-surface-container dark:hover:bg-slate-700 text-left transition-colors cursor-pointer"
                  >
                    {st.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-tertiary-container shrink-0 animate-check-pop" />
                    ) : (
                      <Circle className="w-4 h-4 text-outline dark:text-slate-400 shrink-0" />
                    )}
                    <span
                      className={`text-sm ${
                        st.completed
                          ? 'line-through text-outline dark:text-slate-500'
                          : 'text-on-surface dark:text-slate-200'
                      }`}
                    >
                      {st.title}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Overall Session Progress */}
            <div className="w-full rounded-2xl bg-white dark:bg-slate-900 shadow-sm p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-on-surface dark:text-white font-semibold">
                  Progres Pagi
                </span>
                <span className="font-bold text-[#0e5fab] dark:text-[#6ca8f9] tabular-nums">
                  {completedCount}/{totalCount} ({overallProgress}%)
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-surface-container-high dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0e5fab] dark:bg-[#6ca8f9] transition-all duration-500"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            </div>

            {/* Next Up Card */}
            {nextPendingRoutine && (
              <button
                type="button"
                onClick={() => setActiveId(nextPendingRoutine.id)}
                className="w-full rounded-2xl bg-white dark:bg-slate-900 shadow-sm p-4 flex items-center justify-between text-left hover:bg-surface-container-low dark:hover:bg-slate-800 active:scale-[0.98] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-secondary-fixed/40 dark:bg-sky-900/40 text-on-secondary-fixed-variant dark:text-sky-200 flex items-center justify-center shrink-0">
                    <AppIcon name={nextIconName} className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] text-outline dark:text-slate-400 font-medium">
                      Berikutnya
                    </span>
                    <span className="text-[14px] text-on-surface dark:text-white font-bold truncate">
                      {nextPendingRoutine.title}
                    </span>
                    <span className="text-[11px] text-on-surface-variant dark:text-slate-400 tabular-nums">
                      {nextPendingRoutine.durationMinutes} mnt · {nextPendingRoutine.startTime}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-outline-variant shrink-0" />
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Skip Confirmation Modal (Portaled to body so viewport-fixed regardless of scroll/animation) */}
      {confirmSkipOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="animate-modal-backdrop fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmSkipOpen(false);
            }}
          >
            <div className="animate-modal-pop w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="font-display font-bold text-lg text-on-surface dark:text-white">
                  Lewati “{activeRoutine.title}”?
                </h3>
                <p className="text-sm text-on-surface-variant dark:text-slate-300">
                  {nextPendingRoutine
                    ? `Sesi akan beralih ke "${nextPendingRoutine.title}".`
                    : 'Sesi aktif akan ditutup dan kembali ke daftar jadwal.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmSkipOpen(false)}
                  className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 font-semibold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSkip}
                  className="h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  Lewati
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
