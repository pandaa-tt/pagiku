import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  GraduationCap,
  Pencil,
  Play,
  Plus,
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
    toggleSubtask,
    deleteRoutine,
    setOverlay,
    campusAgenda,
    updateCampusAgenda,
  } = usePagiku();

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<RoutineCategory | 'Semua'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCategoryDrawer, setShowCategoryDrawer] = useState(false);
  const [expandedSubtasksId, setExpandedSubtasksId] = useState<string | null>(null);
  const [routineToDelete, setRoutineToDelete] = useState<RoutineWithStatus | null>(null);
  const [editingAgenda, setEditingAgenda] = useState(false);
  const [agendaDraft, setAgendaDraft] = useState(campusAgenda);

  const selectedDayInfo =
    weekDates.find((d) => d.iso === selectedDateISO) || weekDates[0];

  const dayRoutines = useMemo(
    () => getRoutinesForDate(selectedDateISO),
    [getRoutinesForDate, selectedDateISO]
  );

  const totalCount = dayRoutines.length;
  const completedCount = dayRoutines.filter((r) => r.completed).length;
  const pendingCount = totalCount - completedCount;
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const remainingMinutes = dayRoutines
    .filter((r) => !r.completed)
    .reduce((sum, r) => sum + r.durationMinutes, 0);

  const filteredRoutines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dayRoutines.filter((r) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'completed' && r.completed) ||
        (statusFilter === 'pending' && !r.completed);
      const matchesCat = categoryFilter === 'Semua' || r.category === categoryFilter;
      const matchesSearch =
        !q || r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q);
      return matchesStatus && matchesCat && matchesSearch;
    });
  }, [dayRoutines, statusFilter, categoryFilter, searchQuery]);

  const firstPendingRoutine = dayRoutines.find((r) => !r.completed);
  const departureDelta = formatMinutesDelta(profile.targetDepartureTime, now);

  const handleSaveAgenda = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTime = agendaDraft.time.trim();
    const formattedAgendaTime = cleanTime.includes('WIB')
      ? cleanTime
      : `${cleanTime || '08:30'} WIB`;
    updateCampusAgenda({
      title: agendaDraft.title.trim() || 'Kuliah Pagi',
      time: formattedAgendaTime,
      location: agendaDraft.location.trim() || 'Kampus',
    });
    setEditingAgenda(false);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* Top Context Header */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-secondary dark:text-sky-300">
                <Calendar className="w-4 h-4 text-[#0e5fab] dark:text-[#6ca8f9]" />
                <span className="text-[12px] font-medium">
                  {selectedDayInfo.fullDateLabel}
                </span>
                {selectedDateISO !== todayISO && (
                  <button
                    type="button"
                    onClick={goToToday}
                    className="text-[11px] font-semibold text-[#0e5fab] dark:text-[#6ca8f9] hover:underline cursor-pointer"
                  >
                    · Hari Ini
                  </button>
                )}
              </div>

              {firstPendingRoutine && (
                <button
                  type="button"
                  onClick={() =>
                    setOverlay({ type: 'active-session', routineId: firstPendingRoutine.id })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0e5fab]/10 dark:bg-sky-900/40 text-[#0e5fab] dark:text-sky-200 hover:bg-[#0e5fab]/15 transition-colors cursor-pointer whitespace-nowrap shrink-0 text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Mulai Sesi</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-[24px] sm:text-[28px] font-bold tracking-tight text-on-surface dark:text-white">
                Daftar Rutinitas
              </h2>

              <button
                type="button"
                aria-label="Filter kategori"
                onClick={() => setShowCategoryDrawer((v) => !v)}
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-xs transition-all cursor-pointer ${
                  categoryFilter !== 'Semua'
                    ? 'bg-[#0e5fab] text-white'
                    : 'bg-white dark:bg-slate-900 text-secondary dark:text-sky-300 hover:text-[#0e5fab]'
                }`}
              >
                <SlidersHorizontal className="w-5 h-5" />
              </button>
            </div>

            {showCategoryDrawer && (
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('Semua')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors min-h-[40px] ${
                    categoryFilter === 'Semua'
                      ? 'bg-[#0e5fab] text-white'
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
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer transition-colors min-h-[40px] ${
                      categoryFilter === cat.name
                        ? 'bg-[#0e5fab] text-white'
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

          {/* Horizontal Weekly Calendar Strip with Week Navigation */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Minggu sebelumnya"
              onClick={() => shiftWeek(-1)}
              className="w-9 h-11 rounded-xl bg-white/80 dark:bg-slate-900/80 flex items-center justify-center text-secondary dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex-1 overflow-x-auto no-scrollbar grid grid-cols-7 gap-1.5 py-1">
              {weekDates.map((day) => {
                const isSelected = day.iso === selectedDateISO;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    onClick={() => setSelectedDateISO(day.iso)}
                    className={`flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all cursor-pointer relative ${
                      isSelected
                        ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 shadow-md'
                        : 'bg-white/90 dark:bg-slate-900/90 text-on-surface-variant dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-[11px] font-medium">{day.key}</span>
                    <span className="font-display text-[16px] font-bold mt-0.5 tabular-nums">
                      {day.dateNumber}
                    </span>
                    {day.isToday && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-1 ${
                          isSelected ? 'bg-white dark:bg-slate-950' : 'bg-tertiary-container'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Minggu berikutnya"
              onClick={() => shiftWeek(1)}
              className="w-9 h-11 rounded-xl bg-white/80 dark:bg-slate-900/80 flex items-center justify-center text-secondary dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Progress Banner */}
          <div className="lg:hidden">
            <DailyProgressCard
              completedCount={completedCount}
              totalCount={totalCount}
              percentage={percentage}
              remainingMinutes={remainingMinutes}
              targetDepartureTime={profile.targetDepartureTime}
              departureLabel={selectedDayInfo.isToday ? departureDelta.label : undefined}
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
                placeholder="Cari rutinitas..."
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
                  { id: 'all', label: 'Semua', count: totalCount },
                  { id: 'pending', label: 'Belum', count: pendingCount },
                  { id: 'completed', label: 'Selesai', count: completedCount },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] tabular-nums ${
                      active
                        ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold'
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
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center bg-white/80 dark:bg-slate-900/70 rounded-3xl">
                <Search className="w-7 h-7 text-outline dark:text-slate-400 mb-2" />
                <h3 className="font-display font-bold text-[16px] text-on-surface dark:text-white">
                  Tidak ada rutinitas
                </h3>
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
                    className={`rounded-2xl p-4 transition-all duration-200 ${
                      routine.completed
                        ? 'bg-white/75 dark:bg-slate-900/70 shadow-xs'
                        : 'bg-white dark:bg-slate-900 shadow-[0_4px_16px_rgba(70,115,180,0.08)] dark:shadow-none'
                    }`}
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-3.5">
                        {/* Checkbox */}
                        <button
                          type="button"
                          aria-label={
                            routine.completed
                              ? `Batalkan ${routine.title}`
                              : `Selesaikan ${routine.title}`
                          }
                          onClick={() => toggleRoutine(routine.id, selectedDateISO)}
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 active:scale-90 transition-all cursor-pointer ${
                            routine.completed
                              ? 'bg-tertiary-container text-white'
                              : 'bg-surface-container dark:bg-slate-800 text-[#0e5fab] dark:text-[#6ca8f9] hover:bg-primary-fixed dark:hover:bg-slate-700'
                          }`}
                        >
                          {routine.completed && <Check className="w-5 h-5" strokeWidth={2.8} />}
                        </button>

                        {/* Content */}
                        <div className="flex-1 min-w-0 flex flex-col">
                          <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                            <span className="font-semibold text-[#0e5fab] dark:text-sky-300">
                              {routine.category}
                            </span>
                            <span aria-hidden="true" className="text-outline-variant">
                              ·
                            </span>
                            <span className="font-medium text-secondary dark:text-slate-300 tabular-nums">
                              {routine.startTime} · {routine.durationMinutes} mnt
                            </span>
                            {hasSubtasks && (
                              <>
                                <span aria-hidden="true" className="text-outline-variant">
                                  ·
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedSubtasksId(isExpanded ? null : routine.id)
                                  }
                                  className="text-secondary dark:text-sky-300 font-medium hover:underline cursor-pointer tabular-nums"
                                >
                                  {completedSubtasks}/{routine.subtasks.length} langkah
                                </button>
                              </>
                            )}
                          </div>

                          <h4
                            className={`font-display text-[16px] font-bold transition-all truncate mt-0.5 ${
                              routine.completed
                                ? 'line-through text-outline dark:text-slate-500'
                                : 'text-on-surface dark:text-white'
                            }`}
                          >
                            {routine.title}
                          </h4>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-0.5 shrink-0">
                          {!routine.completed && (
                            <button
                              type="button"
                              aria-label={`Mulai ${routine.title}`}
                              onClick={() =>
                                setOverlay({ type: 'active-session', routineId: routine.id })
                              }
                              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                                isFirstPending
                                  ? 'bg-[#0e5fab]/10 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9]'
                                  : 'text-[#0e5fab] dark:text-[#6ca8f9] hover:bg-primary-fixed/40 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Play className="w-4 h-4 fill-current" />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Ubah ${routine.title}`}
                            onClick={() =>
                              setOverlay({ type: 'edit-routine', routineId: routine.id })
                            }
                            className="w-10 h-10 rounded-full flex items-center justify-center text-outline dark:text-slate-400 hover:text-on-surface dark:hover:text-white hover:bg-surface-container-low dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${routine.title}`}
                            onClick={() => setRoutineToDelete(routine)}
                            className="w-10 h-10 rounded-full flex items-center justify-center text-outline dark:text-slate-400 hover:text-error hover:bg-error-container/40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Subtasks Expandable Checklist */}
                      {hasSubtasks && isExpanded && (
                        <div className="pl-14 pr-2 pt-1 flex flex-col gap-1.5">
                          {routine.subtasks.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => toggleSubtask(routine.id, st.id, selectedDateISO)}
                              className="flex items-center gap-2.5 p-2 rounded-xl bg-surface-container-low dark:bg-slate-800/80 hover:bg-surface-container dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
                            >
                              {st.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-tertiary-container shrink-0" />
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

          {/* Mobile Campus Agenda Card */}
          <div className="lg:hidden">
            <CampusAgendaCard
              campusAgenda={campusAgenda}
              onEdit={() => {
                setAgendaDraft({
                  ...campusAgenda,
                  time: campusAgenda.time.replace(' WIB', '').trim(),
                });
                setEditingAgenda(true);
              }}
            />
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
            departureLabel={selectedDayInfo.isToday ? departureDelta.label : undefined}
          />

          <CampusAgendaCard
            campusAgenda={campusAgenda}
            onEdit={() => {
              setAgendaDraft({
                ...campusAgenda,
                time: campusAgenda.time.replace(' WIB', '').trim(),
              });
              setEditingAgenda(true);
            }}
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
      {routineToDelete && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRoutineToDelete(null);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
            <h3 className="font-display font-bold text-lg text-on-surface dark:text-white">
              Hapus “{routineToDelete.title}”?
            </h3>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setRoutineToDelete(null)}
                className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteRoutine(routineToDelete.id);
                  setRoutineToDelete(null);
                }}
                className="h-12 rounded-2xl bg-error text-white font-semibold cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Campus Agenda Modal */}
      {editingAgenda && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingAgenda(false);
          }}
        >
          <form
            onSubmit={handleSaveAgenda}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-on-surface dark:text-white">
                Agenda Kampus
              </h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setEditingAgenda(false)}
                className="w-10 h-10 rounded-full bg-surface-container-low dark:bg-slate-800 flex items-center justify-center text-on-surface-variant dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                  Mata Kuliah
                </label>
                <input
                  type="text"
                  value={agendaDraft.title}
                  onChange={(e) => setAgendaDraft((p) => ({ ...p, title: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                    Jam Masuk
                  </label>
                  <input
                    type="time"
                    value={agendaDraft.time.replace(' WIB', '').trim()}
                    onChange={(e) => setAgendaDraft((p) => ({ ...p, time: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6ca8f9] tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                    Ruangan
                  </label>
                  <input
                    type="text"
                    value={agendaDraft.location}
                    onChange={(e) => setAgendaDraft((p) => ({ ...p, location: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setEditingAgenda(false)}
                className="h-11 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 font-semibold text-sm cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-11 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold text-sm cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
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
  departureLabel,
}: {
  completedCount: number;
  totalCount: number;
  percentage: number;
  remainingMinutes: number;
  targetDepartureTime: string;
  departureLabel?: string;
}) {
  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[0_4px_16px_rgba(70,115,180,0.08)] dark:shadow-none flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-[12px] font-medium text-secondary dark:text-sky-300 tabular-nums">
            Target {targetDepartureTime}
            {departureLabel ? ` · ${departureLabel}` : ''}
            {remainingMinutes > 0 ? ` · Sisa ${remainingMinutes} mnt` : ''}
          </span>
          <h3 className="font-display text-[20px] font-bold text-on-surface dark:text-white mt-0.5 tabular-nums">
            {completedCount}/{totalCount} Selesai
          </h3>
        </div>
        <span className="font-display text-[18px] font-extrabold text-tertiary dark:text-emerald-300 tabular-nums">
          {percentage}%
        </span>
      </div>

      <div className="w-full h-2.5 rounded-full bg-surface-container-high dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-tertiary-container rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function CampusAgendaCard({
  campusAgenda,
  onEdit,
}: {
  campusAgenda: { title: string; time: string; location: string };
  onEdit: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onEdit}
      className="w-full rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-[0_4px_16px_rgba(70,115,180,0.06)] dark:shadow-none flex items-center justify-between gap-3 cursor-pointer hover:bg-surface-container-low dark:hover:bg-slate-800 transition-colors text-left"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9] flex items-center justify-center shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-[11px] font-medium text-secondary dark:text-sky-300">
            Kelas Pertama
          </span>
          <span className="font-display text-[15px] font-bold text-on-surface dark:text-white truncate">
            {campusAgenda.title}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-end shrink-0">
        <span className="text-[13px] font-bold text-[#0e5fab] dark:text-sky-300 tabular-nums">
          {campusAgenda.time}
        </span>
        <span className="text-[11px] text-secondary dark:text-slate-400">
          {campusAgenda.location}
        </span>
      </div>
    </button>
  );
}
