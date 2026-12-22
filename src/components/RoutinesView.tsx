import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import { CATEGORY_OPTIONS } from '../data/initialData';
import { RoutineCategory, RoutineWithStatus } from '../types/pagiku';
import { formatMinutesDelta } from '../utils/date';
import { AppIcon } from './AppIcon';

export function RoutinesView() {
  const {
    now,
    todayISO,
    profile,
    selectedDateISO,
    setSelectedDateISO,
    goToToday,
    shiftWeek,
    weekDates,
    getRoutinesForDate,
    toggleRoutine,
    redoRoutine,
    toggleSubtask,
    deleteRoutine,
    setOverlay,
    routineResetSignal,
  } = usePagiku();

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<RoutineCategory | 'Semua'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCategoryDrawer, setShowCategoryDrawer] = useState(false);
  const [expandedSubtasksId, setExpandedSubtasksId] = useState<string | null>(null);
  const [routineToDelete, setRoutineToDelete] = useState<RoutineWithStatus | null>(null);

  useEffect(() => {
    if (routineResetSignal === 0) return;
    setStatusFilter('all');
    setCategoryFilter('Semua');
    setSearchQuery('');
  }, [routineResetSignal]);

  const isToday = selectedDateISO === todayISO;
  const isPast = selectedDateISO < todayISO;
  const dayMode: 'today' | 'past' | 'future' = isToday ? 'today' : isPast ? 'past' : 'future';

  const selectedDayInfo =
    weekDates.find((d) => d.iso === selectedDateISO) || weekDates[0];

  const dayRoutines = useMemo(
    () => getRoutinesForDate(selectedDateISO),
    [getRoutinesForDate, selectedDateISO]
  );

  const totalCount = dayRoutines.length;
  const completedCount = dayRoutines.filter((r) => r.completed).length;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const remainingMinutes = dayRoutines
    .filter((r) => !r.completed)
    .reduce((sum, r) => sum + r.durationMinutes, 0);

  const scopedRoutines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dayRoutines.filter((r) => {
      const matchesCat = categoryFilter === 'Semua' || r.category === categoryFilter;
      const matchesSearch =
        !q || r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [dayRoutines, categoryFilter, searchQuery]);

  const scopedTotalCount = scopedRoutines.length;
  const scopedCompletedCount = scopedRoutines.filter((r) => r.completed).length;
  const scopedPendingCount = scopedTotalCount - scopedCompletedCount;

  const filteredRoutines = useMemo(() => {
    return scopedRoutines.filter((r) => {
      if (statusFilter === 'completed') return r.completed;
      if (statusFilter === 'pending') return !r.completed;
      return true;
    });
  }, [scopedRoutines, statusFilter]);

  const hasActiveFilters =
    categoryFilter !== 'Semua' || statusFilter !== 'all' || searchQuery.trim().length > 0;

  const firstPendingRoutine = dayRoutines.find((r) => !r.completed);
  const departureDelta = formatMinutesDelta(profile.targetDepartureTime, now);
  const nextUpcomingRoutine = useMemo(() => {
    if (!isToday) return undefined;
    return dayRoutines.find(
      (r) => !r.completed && formatMinutesDelta(r.startTime, now).diffMinutes >= 0
    );
  }, [dayRoutines, isToday, now]);
  const nextRoutineDelta = nextUpcomingRoutine
    ? formatMinutesDelta(nextUpcomingRoutine.startTime, now)
    : undefined;

  return (
    <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-5 pb-36 md:pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 flex flex-col gap-4 sm:gap-5">
          {/* Top Context Header */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-secondary dark:text-sky-300 flex-wrap min-w-0">
                <Calendar className="w-4 h-4 text-[#0e5fab] dark:text-[#6ca8f9] shrink-0" />
                <span className="text-[12px] font-medium">
                  {selectedDayInfo.fullDateLabel}
                </span>
                {!isToday && (
                  <span className="text-[12px] font-medium text-on-surface-variant dark:text-slate-400">
                    · {isPast ? 'Hari sudah lewat' : 'Jadwal mendatang'}
                  </span>
                )}
              </div>

              {isToday ? (
                firstPendingRoutine && (
                  <button
                    type="button"
                    onClick={() =>
                      setOverlay({ type: 'active-session', routineId: firstPendingRoutine.id })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0e5fab]/10 dark:bg-sky-900/40 text-[#0e5fab] dark:text-sky-200 hover:bg-[#0e5fab]/15 active:scale-95 transition-all duration-300 ease-spring cursor-pointer whitespace-nowrap shrink-0 text-xs font-semibold min-h-[36px]"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Mulai Sesi</span>
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={goToToday}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0e5fab]/10 dark:bg-sky-900/40 text-[#0e5fab] dark:text-sky-200 hover:bg-[#0e5fab]/15 active:scale-95 transition-all duration-300 ease-spring cursor-pointer whitespace-nowrap shrink-0 text-xs font-semibold min-h-[36px]"
                >
                  <span>Hari Ini</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[22px] sm:text-[28px] font-bold tracking-tight text-on-surface dark:text-white">
                Daftar Rutinitas
              </h2>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  aria-label="Minggu sebelumnya"
                  onClick={() => shiftWeek(-1)}
                  className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center text-secondary dark:text-slate-300 shadow-xs hover:bg-surface-container-low dark:hover:bg-slate-800 active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Minggu berikutnya"
                  onClick={() => shiftWeek(1)}
                  className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center text-secondary dark:text-slate-300 shadow-xs hover:bg-surface-container-low dark:hover:bg-slate-800 active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Filter kategori"
                  onClick={() => setShowCategoryDrawer((v) => !v)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs transition-all duration-300 ease-spring cursor-pointer ${
                    categoryFilter !== 'Semua' || showCategoryDrawer
                      ? 'bg-[#0e5fab] text-white scale-[1.03] active:scale-95'
                      : 'bg-white dark:bg-slate-900 text-secondary dark:text-sky-300 hover:text-[#0e5fab]'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>

            {showCategoryDrawer && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 animate-dropdown-pop">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('Semua')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all duration-300 ease-spring min-h-[40px] ${
                    categoryFilter === 'Semua'
                      ? 'bg-[#0e5fab] text-white scale-[1.03] active:scale-95 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-on-surface-variant dark:text-slate-300'
                  }`}
                >
                  Semua
                </button>
                {CATEGORY_OPTIONS.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setCategoryFilter(cat.name)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer transition-all duration-300 ease-spring min-h-[40px] ${
                      categoryFilter === cat.name
                        ? 'bg-[#0e5fab] text-white scale-[1.03] active:scale-95 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-on-surface-variant dark:text-slate-300'
                    }`}
                  >
                    <AppIcon name={cat.icon} className="w-3.5 h-3.5" />
                    <span>{cat.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Full-Width 7-Day Horizontal Weekly Calendar Strip */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {weekDates.map((day) => {
              const isSelected = day.iso === selectedDateISO;
              return (
                <button
                  key={day.iso}
                  type="button"
                  onClick={() => setSelectedDateISO(day.iso)}
                  className={`flex flex-col items-center justify-between py-2.5 px-1 rounded-2xl transition-all duration-300 ease-spring cursor-pointer min-h-[66px] ${
                    isSelected
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 shadow-md scale-[1.03] active:scale-95'
                      : 'bg-white/95 dark:bg-slate-900/90 text-on-surface-variant dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 shadow-xs'
                  }`}
                >
                  <span className="text-[11px] font-medium leading-none">{day.key}</span>
                  <span className="font-display text-[16px] sm:text-[17px] font-bold leading-none tabular-nums my-1">
                    {day.dateNumber}
                  </span>
                  <span className="h-1.5 flex items-center justify-center">
                    {day.isToday && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-white dark:bg-slate-950' : 'bg-tertiary-container'
                        }`}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Mobile Progress Banner */}
          <div className="lg:hidden">
            <DailyProgressCard
              completedCount={completedCount}
              totalCount={totalCount}
              percentage={percentage}
              remainingMinutes={remainingMinutes}
              targetDepartureTime={profile.targetDepartureTime}
              dayMode={dayMode}
              departureLabel={isToday ? departureDelta.label : undefined}
              nextRoutineInfo={
                nextUpcomingRoutine && nextRoutineDelta
                  ? `${nextUpcomingRoutine.title} (${nextUpcomingRoutine.startTime} · ${nextRoutineDelta.label})`
                  : undefined
              }
            />
          </div>

          {/* Search & Interactive Filters */}
          <div className="flex flex-col gap-3">
            <div className="relative w-full flex items-center">
              <Search className="w-4 h-4 absolute left-4 text-outline dark:text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari rutinitas atau kategori..."
                className="w-full h-11 pl-11 pr-11 rounded-2xl bg-white dark:bg-slate-900 text-on-surface dark:text-white text-[14px] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]/50 transition-all placeholder:text-outline dark:placeholder:text-slate-400"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  aria-label="Hapus pencarian"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 w-8 h-8 rounded-full bg-surface-variant dark:bg-slate-700 flex items-center justify-center text-on-surface-variant dark:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              {(
                [
                  { id: 'all', label: 'Semua', count: scopedTotalCount },
                  { id: 'pending', label: 'Belum', count: scopedPendingCount },
                  { id: 'completed', label: 'Selesai', count: scopedCompletedCount },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] transition-all duration-300 ease-spring whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] tabular-nums ${
                      active
                        ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold scale-[1.03] active:scale-95 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-on-surface-variant dark:text-slate-300 font-medium hover:bg-surface-container-low dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="opacity-80">{tab.count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Routine Cards List */}
          <div className="flex flex-col gap-3">
            {filteredRoutines.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center bg-white/80 dark:bg-slate-900/70 rounded-3xl gap-2">
                <Search className="w-7 h-7 text-outline dark:text-slate-400" />
                <h3 className="font-display font-bold text-[16px] text-on-surface dark:text-white">
                  Tidak ada rutinitas
                </h3>
                <p className="text-xs text-on-surface-variant dark:text-slate-400 max-w-xs">
                  {hasActiveFilters
                    ? 'Tidak ada jadwal yang cocok dengan filter atau pencarian saat ini.'
                    : 'Tambahkan rutinitas untuk mulai menyusun jadwal hari ini.'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('Semua');
                      setStatusFilter('all');
                      setSearchQuery('');
                    }}
                    className="mt-1 px-4 h-9 rounded-xl bg-surface-container-low dark:bg-slate-800 text-[#0e5fab] dark:text-[#6ca8f9] text-xs font-semibold hover:bg-primary-fixed/40 active:scale-95 transition-all cursor-pointer"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            ) : (
              filteredRoutines.map((routine) => {
                const isFirstPending = firstPendingRoutine?.id === routine.id;
                const hasSubtasks = routine.subtasks.length > 0;
                const isExpanded = expandedSubtasksId === routine.id;
                const completedSubtasks = routine.subtasks.filter((s) => s.completed).length;

                return (
                  <div
                    key={routine.id}
                    className={`rounded-2xl p-3.5 sm:p-4 transition-all duration-200 ${
                      routine.completed
                        ? 'bg-white/75 dark:bg-slate-900/70 shadow-xs'
                        : 'bg-white dark:bg-slate-900 shadow-[0_4px_16px_rgba(70,115,180,0.08)] dark:shadow-none'
                    }`}
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex items-start sm:items-center gap-3">
                        {/* Checkbox (interactive only on Today) */}
                        <button
                          type="button"
                          disabled={!isToday}
                          aria-label={
                            !isToday
                              ? routine.completed
                                ? `${routine.title} selesai`
                                : `${routine.title} tidak dapat diubah`
                              : routine.completed
                              ? `Ulangi ${routine.title}`
                              : `Selesaikan ${routine.title}`
                          }
                          onClick={() => {
                            if (isToday) {
                              toggleRoutine(routine.id, todayISO);
                            }
                          }}
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                            !isToday
                              ? routine.completed
                                ? 'bg-tertiary-container/80 text-white cursor-default'
                                : 'bg-surface-container-low dark:bg-slate-800/70 text-outline/50 cursor-default'
                              : routine.completed
                              ? 'bg-tertiary-container text-white hover:brightness-95 active:scale-90 transition-all duration-300 ease-spring cursor-pointer'
                              : 'bg-surface-container dark:bg-slate-800 text-[#0e5fab] dark:text-[#6ca8f9] hover:bg-primary-fixed dark:hover:bg-slate-700 active:scale-90 transition-all duration-300 ease-spring cursor-pointer'
                          }`}
                        >
                          {routine.completed && (
                            <Check
                              className={`w-5 h-5 ${isToday ? 'animate-check-pop' : ''}`}
                              strokeWidth={2.8}
                            />
                          )}
                        </button>

                        {/* Content */}
                        <div className="flex-1 min-w-0 flex flex-col">
                          <div className="flex items-center gap-1.5 text-[11px] sm:text-[12px] leading-snug">
                            <span className="font-semibold text-[#0e5fab] dark:text-sky-300 shrink-0">
                              {routine.category}
                            </span>
                            <span aria-hidden="true" className="text-outline-variant shrink-0">
                              ·
                            </span>
                            <span className="font-medium text-secondary dark:text-slate-300 tabular-nums truncate">
                              {routine.startTime} · {routine.durationMinutes} mnt
                            </span>
                          </div>

                          <h4
                            className={`font-display text-[15px] sm:text-[16px] font-bold leading-snug transition-all line-clamp-2 mt-0.5 ${
                              routine.completed
                                ? 'line-through text-outline dark:text-slate-500'
                                : 'text-on-surface dark:text-white'
                            }`}
                          >
                            {routine.title}
                          </h4>

                          {hasSubtasks && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSubtasksId(isExpanded ? null : routine.id)
                              }
                              className="self-start mt-1 text-[11px] sm:text-[12px] text-[#0e5fab] dark:text-sky-300 font-semibold hover:underline cursor-pointer tabular-nums"
                            >
                              {isExpanded ? 'Tutup' : 'Lihat'} {completedSubtasks}/
                              {routine.subtasks.length} langkah
                            </button>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-0.5 shrink-0 -mr-1">
                          {isToday && !routine.completed && (
                            <button
                              type="button"
                              aria-label={`Mulai ${routine.title}`}
                              onClick={() =>
                                setOverlay({ type: 'active-session', routineId: routine.id })
                              }
                              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center active:scale-90 transition-all duration-300 ease-spring cursor-pointer ${
                                isFirstPending
                                  ? 'bg-[#0e5fab]/10 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9]'
                                  : 'text-[#0e5fab] dark:text-[#6ca8f9] hover:bg-primary-fixed/40 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Play className="w-4 h-4 fill-current" />
                            </button>
                          )}
                          {isToday && routine.completed && (
                            <button
                              type="button"
                              title="Ulangi rutinitas"
                              aria-label={`Ulangi ${routine.title}`}
                              onClick={() => redoRoutine(routine.id, todayISO)}
                              className="group w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[#0e5fab] dark:text-[#6ca8f9] hover:bg-primary-fixed/40 dark:hover:bg-slate-800 active:scale-90 transition-all duration-300 ease-spring cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4 transition-transform duration-300 ease-spring group-hover:-rotate-45" />
                            </button>
                          )}
                          {!isPast && (
                            <>
                              <button
                                type="button"
                                aria-label={`Ubah ${routine.title}`}
                                onClick={() =>
                                  setOverlay({ type: 'edit-routine', routineId: routine.id })
                                }
                                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-outline dark:text-slate-400 hover:text-on-surface dark:hover:text-white hover:bg-surface-container-low dark:hover:bg-slate-800 active:scale-90 transition-all duration-300 ease-spring cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Hapus ${routine.title}`}
                                onClick={() => setRoutineToDelete(routine)}
                                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-outline dark:text-slate-400 hover:text-error hover:bg-error-container/40 active:scale-90 transition-all duration-300 ease-spring cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Subtasks Expandable Checklist */}
                      {hasSubtasks && isExpanded && (
                        <div className="pl-12 sm:pl-14 pr-1 pt-1 max-h-48 overflow-y-auto flex flex-col gap-1.5 animate-view-pop">
                          {routine.subtasks.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              disabled={!isToday}
                              onClick={() => {
                                if (isToday) {
                                  toggleSubtask(routine.id, st.id, todayISO);
                                }
                              }}
                              className={`flex items-center gap-2.5 p-2 rounded-xl bg-surface-container-low dark:bg-slate-800/80 transition-colors text-left ${
                                isToday
                                  ? 'hover:bg-surface-container dark:hover:bg-slate-800 cursor-pointer'
                                  : 'cursor-default opacity-80'
                              }`}
                            >
                              {st.completed ? (
                                <CheckCircle2
                                  className={`w-4 h-4 text-tertiary-container shrink-0 ${
                                    isToday ? 'animate-check-pop' : ''
                                  }`}
                                />
                              ) : (
                                <Circle className="w-4 h-4 text-outline dark:text-slate-400 shrink-0" />
                              )}
                              <span
                                className={`text-xs font-medium ${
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
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Desktop Sidebar Column */}
        <aside className="hidden lg:flex lg:col-span-4 flex-col gap-5 sticky top-20">
          <DailyProgressCard
            completedCount={completedCount}
            totalCount={totalCount}
            percentage={percentage}
            remainingMinutes={remainingMinutes}
            targetDepartureTime={profile.targetDepartureTime}
            dayMode={dayMode}
            departureLabel={isToday ? departureDelta.label : undefined}
            nextRoutineInfo={
              nextUpcomingRoutine && nextRoutineDelta
                ? `${nextUpcomingRoutine.title} (${nextUpcomingRoutine.startTime} · ${nextRoutineDelta.label})`
                : undefined
            }
          />

          <button
            type="button"
            onClick={() => setOverlay({ type: 'add-routine' })}
            className="w-full h-13 px-5 rounded-2xl bg-[#0e5fab] hover:bg-[#0c5396] dark:bg-[#6ca8f9] text-white dark:text-slate-950 flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer font-display font-bold text-[15px]"
          >
            <Plus className="w-5 h-5" />
            <span>Tambah Rutinitas</span>
          </button>
        </aside>
      </div>

      {/* Mobile Floating Add Routine Button */}
      <div className="lg:hidden fixed bottom-20 right-4 z-30">
        <button
          type="button"
          aria-label="Tambah Rutinitas"
          onClick={() => setOverlay({ type: 'add-routine' })}
          className="h-12 px-4 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 flex items-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer font-display font-bold text-[14px]"
        >
          <Plus className="w-5 h-5" />
          <span>Tambah</span>
        </button>
      </div>

      {/* Delete Confirmation Modal */}
      {routineToDelete &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setRoutineToDelete(null);
            }}
          >
            <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 animate-modal-pop">
              <div className="flex flex-col gap-1">
                <h3 className="font-display font-bold text-lg text-on-surface dark:text-white">
                  Hapus “{routineToDelete.title}”?
                </h3>
                <p className="text-sm text-on-surface-variant dark:text-slate-300">
                  Rutinitas dan riwayat centang hari ini akan dihapus.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setRoutineToDelete(null)}
                  className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 font-semibold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteRoutine(routineToDelete.id);
                    setRoutineToDelete(null);
                  }}
                  className="h-12 rounded-2xl bg-error text-white font-semibold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

function DailyProgressCard({
  completedCount,
  totalCount,
  percentage,
  remainingMinutes,
  targetDepartureTime,
  dayMode,
  departureLabel,
  nextRoutineInfo,
}: {
  completedCount: number;
  totalCount: number;
  percentage: number;
  remainingMinutes: number;
  targetDepartureTime: string;
  dayMode: 'today' | 'past' | 'future';
  departureLabel?: string;
  nextRoutineInfo?: string;
}) {
  const allDone = totalCount > 0 && completedCount === totalCount;
  const subtitle =
    dayMode === 'past'
      ? 'Hari sudah lewat · Mode riwayat'
      : dayMode === 'future'
      ? 'Jadwal mendatang · Pratinjau'
      : totalCount === 0
      ? 'Belum ada rutinitas terjadwal hari ini'
      : allDone
      ? `Semua selesai · Target berangkat ${targetDepartureTime} WIB`
      : `Target berangkat ${targetDepartureTime}${departureLabel ? ` · ${departureLabel}` : ''}${
          remainingMinutes > 0 ? ` · Sisa ${remainingMinutes} mnt` : ''
        }`;

  const headline =
    dayMode === 'future'
      ? `${totalCount} Terjadwal`
      : totalCount === 0 && dayMode === 'today'
      ? 'Belum Ada Jadwal'
      : `${completedCount}/${totalCount} Selesai`;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[0_4px_16px_rgba(70,115,180,0.08)] dark:shadow-none flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex flex-col min-w-0">
          <span className="text-[12px] font-medium text-secondary dark:text-sky-300 tabular-nums">
            {subtitle}
          </span>
          <h3 className="font-display text-[20px] font-bold text-on-surface dark:text-white mt-0.5 tabular-nums">
            {headline}
          </h3>
          {nextRoutineInfo && !allDone && (
            <span className="text-[11px] font-medium text-on-surface-variant dark:text-slate-400 mt-0.5 truncate tabular-nums">
              Berikutnya: {nextRoutineInfo}
            </span>
          )}
        </div>
        {dayMode !== 'future' && totalCount > 0 && (
          <span className="font-display text-[18px] font-extrabold text-tertiary dark:text-emerald-300 tabular-nums shrink-0">
            {percentage}%
          </span>
        )}
      </div>

      <div className="w-full h-2.5 rounded-full bg-surface-container-high dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-tertiary-container rounded-full transition-all duration-500 ease-out"
          style={{ width: `${dayMode === 'future' || totalCount === 0 ? 0 : percentage}%` }}
        />
      </div>
    </div>
  );
}
