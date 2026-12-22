import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  ListChecks,
  RotateCcw,
} from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import {
  addDaysISO,
  formatMonthYear,
  formatShortDateLabel,
  getMonthCalendarGrid,
  getWeekDates,
  parseISODate,
} from '../utils/date';

export function TrendsView() {
  const {
    now,
    todayISO,
    routines,
    todayRoutines,
    dailyHistory,
    streakDays,
    getDaySummary,
    setSelectedDateISO,
    setActiveTab,
  } = usePagiku();

  const [chartWeekAnchorISO, setChartWeekAnchorISO] = useState<string>(() => todayISO);
  const [selectedBarISO, setSelectedBarISO] = useState<string>(() => todayISO);
  const [viewYear, setViewYear] = useState<number>(() => now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => now.getMonth());
  const [selectedCalendarISO, setSelectedCalendarISO] = useState<string>(() => todayISO);
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);

  const completedToday = todayRoutines.filter((r) => r.completed).length;
  const totalToday = todayRoutines.length;

  const weekDates = useMemo(
    () => getWeekDates(chartWeekAnchorISO, todayISO),
    [chartWeekAnchorISO, todayISO]
  );

  const weekData = useMemo(
    () =>
      weekDates.map((d) => ({
        ...d,
        summary: getDaySummary(d.iso),
      })),
    [weekDates, getDaySummary]
  );

  const prevWeekData = useMemo(() => {
    const prevAnchor = addDaysISO(chartWeekAnchorISO, -7);
    return getWeekDates(prevAnchor, todayISO).map((d) => ({
      ...d,
      summary: getDaySummary(d.iso),
    }));
  }, [chartWeekAnchorISO, todayISO, getDaySummary]);

  const activeDaysWithRates = weekData.filter((d) => d.summary.rate !== null);
  const weeklyAverage =
    activeDaysWithRates.length > 0
      ? Math.round(
          activeDaysWithRates.reduce((acc, d) => acc + (d.summary.rate || 0), 0) /
            activeDaysWithRates.length
        )
      : 0;

  const prevWeekHasActivity = prevWeekData.some(
    (d) => Boolean(dailyHistory[d.iso]) || d.summary.completedCount > 0
  );
  const prevActiveDays = prevWeekData.filter((d) => d.summary.rate !== null);
  const prevWeeklyAverage =
    prevWeekHasActivity && prevActiveDays.length > 0
      ? Math.round(
          prevActiveDays.reduce((acc, d) => acc + (d.summary.rate || 0), 0) /
            prevActiveDays.length
        )
      : null;

  const weekDelta =
    prevWeeklyAverage !== null && activeDaysWithRates.length > 0
      ? weeklyAverage - prevWeeklyAverage
      : null;

  const selectedDayData =
    weekData.find((d) => d.iso === selectedBarISO) ||
    weekData.find((d) => d.isToday) ||
    weekData[0];

  const isViewingCurrentWeek = weekDates.some((d) => d.iso === todayISO);
  const weekRangeLabel = useMemo(() => {
    const first = parseISODate(weekDates[0].iso);
    const last = parseISODate(weekDates[6].iso);
    const sameMonth = first.getMonth() === last.getMonth() && first.getFullYear() === last.getFullYear();
    if (sameMonth) {
      return `${first.getDate()}–${last.getDate()} ${formatMonthYear(first.getFullYear(), first.getMonth())}`;
    }
    return `${formatShortDateLabel(first)} – ${formatShortDateLabel(last)}`;
  }, [weekDates]);

  // Calendar grid & monthly summaries
  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
  const monthCells = useMemo(
    () => getMonthCalendarGrid(viewYear, viewMonth, todayISO),
    [viewYear, viewMonth, todayISO]
  );

  const inMonthElapsedCells = monthCells.filter(
    (c) => !c.isOutside && !c.isFuture
  );
  const inMonthActiveCells = inMonthElapsedCells.filter(
    (c) => getDaySummary(c.iso).rate !== null
  );
  const fullMonthDaysCount = inMonthActiveCells.filter(
    (c) => getDaySummary(c.iso).status === 'full'
  ).length;
  const monthCompletionRate =
    inMonthActiveCells.length > 0
      ? Math.round(
          inMonthActiveCells.reduce(
            (acc, c) => acc + (getDaySummary(c.iso).rate || 0),
            0
          ) / inMonthActiveCells.length
        )
      : 0;

  const totalCompletedInMonth = useMemo(() => {
    return inMonthElapsedCells.reduce(
      (acc, c) => acc + getDaySummary(c.iso).completedCount,
      0
    );
  }, [inMonthElapsedCells, getDaySummary]);

  // Real routine stats
  const earliestStartTime = useMemo(() => {
    if (routines.length === 0) return '--:--';
    const sorted = [...routines].sort((a, b) => a.startTime.localeCompare(b.startTime));
    return sorted[0].startTime;
  }, [routines]);

  const topRoutineTitle = useMemo(() => {
    const counts = new Map<string, number>();
    const titleById = new Map<string, string>(routines.map((r) => [r.id, r.title]));

    for (const rec of Object.values(dailyHistory)) {
      if (rec.completedRoutineTitles) {
        for (const [rid, t] of Object.entries(rec.completedRoutineTitles)) {
          if (!titleById.has(rid) && t) titleById.set(rid, t);
        }
      }
      for (const rid of rec.completedRoutineIds) {
        counts.set(rid, (counts.get(rid) || 0) + 1);
      }
    }

    let bestTitle = 'Belum ada';
    let bestCount = 0;
    for (const [rid, c] of counts.entries()) {
      const resolvedTitle = titleById.get(rid);
      if (resolvedTitle && c > bestCount) {
        bestCount = c;
        bestTitle = resolvedTitle;
      }
    }
    return bestTitle;
  }, [dailyHistory, routines]);

  // Rolling 7-day consistency target (>=80% completion across scheduled active days)
  const sevenDayStats = useMemo(() => {
    let activeDays = 0;
    let qualifiedDays = 0;
    for (let i = 0; i < 7; i++) {
      const iso = addDaysISO(todayISO, -i);
      const summary = getDaySummary(iso);
      if (summary.rate !== null) {
        activeDays += 1;
        if (summary.rate >= 80) {
          qualifiedDays += 1;
        }
      }
    }
    return { activeDays, qualifiedDays };
  }, [todayISO, getDaySummary]);

  const selectedCalSummary = getDaySummary(selectedCalendarISO);
  const selectedCalDateLabel = formatShortDateLabel(parseISODate(selectedCalendarISO));

  const isViewingCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth();

  const shiftMonth = (delta: number) => {
    const nextDate = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(nextDate.getFullYear());
    setViewMonth(nextDate.getMonth());
    const nextFirstISO = `${nextDate.getFullYear()}-${String(
      nextDate.getMonth() + 1
    ).padStart(2, '0')}-01`;
    setSelectedCalendarISO(
      nextDate.getFullYear() === now.getFullYear() &&
        nextDate.getMonth() === now.getMonth()
        ? todayISO
        : nextFirstISO
    );
  };

  const resetMonthToToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedCalendarISO(todayISO);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-5 pb-28 md:pb-12 flex flex-col gap-4 sm:gap-5">
      {/* Header Section */}
      <div>
        <h2 className="font-display text-[22px] sm:text-[28px] font-bold text-on-surface dark:text-white tracking-tight">
          Tren &amp; Konsistensi
        </h2>
        <p className="text-[12px] sm:text-[13px] text-on-surface-variant dark:text-slate-400 mt-0.5">
          Pantau capaian harian dan konsistensi jadwal pagimu.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left Column */}
        <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-5">
          {/* Summary Card */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none flex flex-col gap-3 sm:gap-4">
            <div className="flex items-center justify-between gap-2 text-[13px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#ba1a1a] dark:text-orange-300">
                <Flame className="w-4 h-4" />
                {streakDays} hari beruntun
              </span>
              <span className="text-secondary dark:text-slate-400 font-medium">
                {formatMonthYear(now.getFullYear(), now.getMonth())}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-display text-[32px] sm:text-[36px] leading-none text-[#0e5fab] dark:text-[#6ca8f9] tracking-tight font-extrabold tabular-nums">
                  {weeklyAverage}%
                </span>
                <span className="text-[13px] sm:text-[14px] text-on-surface-variant dark:text-slate-400 font-medium">
                  rata-rata {isViewingCurrentWeek ? 'minggu ini' : 'minggu dipilih'}
                </span>
              </div>
              {weekDelta !== null ? (
                <span
                  className={`text-[13px] font-bold tabular-nums shrink-0 ${
                    weekDelta >= 0
                      ? 'text-tertiary dark:text-emerald-300'
                      : 'text-error dark:text-rose-300'
                  }`}
                >
                  {weekDelta >= 0 ? `+${weekDelta}%` : `${weekDelta}%`}
                </span>
              ) : (
                <span className="text-[12px] font-semibold text-secondary dark:text-sky-300 tabular-nums shrink-0">
                  {totalToday === 0
                    ? 'Belum ada jadwal hari ini'
                    : `${completedToday}/${totalToday} hari ini`}
                </span>
              )}
            </div>
          </section>

          {/* Weekly Bar Chart */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-[17px] text-on-surface dark:text-white font-bold">
                    Grafik Mingguan
                  </h3>
                  {isViewingCurrentWeek && (
                    <span className="text-[11px] font-semibold text-tertiary dark:text-emerald-300">
                      · Minggu ini
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[12px] font-medium text-on-surface-variant dark:text-slate-400 tabular-nums">
                    {weekRangeLabel}
                  </span>
                  {!isViewingCurrentWeek && (
                    <button
                      type="button"
                      onClick={() => {
                        setChartWeekAnchorISO(todayISO);
                        setSelectedBarISO(todayISO);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-primary-fixed/60 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9] text-[11px] font-semibold active:scale-95 transition-transform cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Ke Minggu Ini</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Minggu sebelumnya"
                  onClick={() => {
                    const prev = addDaysISO(chartWeekAnchorISO, -7);
                    setChartWeekAnchorISO(prev);
                    setSelectedBarISO(prev);
                  }}
                  className="w-10 h-10 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Minggu berikutnya"
                  onClick={() => {
                    const next = addDaysISO(chartWeekAnchorISO, 7);
                    setChartWeekAnchorISO(next);
                    setSelectedBarISO(next);
                  }}
                  className="w-10 h-10 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Bars */}
            <div className="pt-2 pb-1 px-0.5">
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 items-end h-40">
                {weekData.map((day) => {
                  const isUpcoming = day.summary.rate === null;
                  const rate = day.summary.rate ?? 0;
                  const heightPercent = isUpcoming ? 14 : Math.max(14, Math.round(rate * 0.72));
                  const isSelected = selectedBarISO === day.iso;

                  return (
                    <button
                      key={day.iso}
                      type="button"
                      onClick={() => setSelectedBarISO(day.iso)}
                      className={`flex flex-col items-center h-full justify-end group cursor-pointer ${
                        isUpcoming ? 'opacity-55' : ''
                      }`}
                    >
                      <span
                        className={`text-[11px] font-semibold mb-1 tabular-nums ${
                          isUpcoming
                            ? 'text-on-surface-variant dark:text-slate-500'
                            : 'text-[#0e5fab] dark:text-[#6ca8f9]'
                        }`}
                      >
                        {isUpcoming ? '-' : `${rate}%`}
                      </span>
                      <div
                        className={`w-full max-w-[32px] rounded-t-xl transition-all duration-500 ease-spring ${
                          isUpcoming
                            ? 'bg-surface-container dark:bg-slate-800'
                            : isSelected
                            ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] scale-x-105'
                            : 'bg-[#6ca8f9]/75 dark:bg-sky-500/60'
                        }`}
                        style={{ height: `${heightPercent}%` }}
                      />
                      <div className="flex flex-col items-center leading-tight mt-2 tabular-nums">
                        <span
                          className={`text-[10px] ${
                            day.isToday || isSelected
                              ? 'text-[#0e5fab] dark:text-[#6ca8f9] font-bold'
                              : 'text-on-surface-variant dark:text-slate-400 font-medium'
                          }`}
                        >
                          {day.key}
                        </span>
                        <span
                          className={`text-[12px] mt-0.5 ${
                            day.isToday || isSelected
                              ? 'text-[#0e5fab] dark:text-[#6ca8f9] font-extrabold'
                              : 'text-on-surface dark:text-slate-200 font-semibold'
                          }`}
                        >
                          {day.dateNumber}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-surface-container-low dark:bg-slate-800/80 text-on-surface dark:text-slate-200">
              <div className="min-w-0">
                <p className="text-[13px] font-medium truncate">
                  {selectedDayData.fullDateLabel}
                </p>
                <p className="text-[12px] text-on-surface-variant dark:text-slate-400 tabular-nums">
                  {selectedDayData.summary.status === 'upcoming'
                    ? selectedDayData.summary.totalCount === 0
                      ? 'Belum ada jadwal di hari ini'
                      : `${selectedDayData.summary.totalCount} rutinitas dijadwalkan (belum berlangsung)`
                    : selectedDayData.summary.totalCount === 0
                    ? 'Tidak ada rutinitas terjadwal'
                    : `${selectedDayData.summary.completedCount}/${selectedDayData.summary.totalCount} selesai (${selectedDayData.summary.rate ?? 0}%)`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedDateISO(selectedDayData.iso);
                  setActiveTab('rutinitas');
                }}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-[#0e5fab] dark:text-[#6ca8f9] text-[12px] font-semibold shrink-0 cursor-pointer shadow-xs"
              >
                Buka
              </button>
            </div>
          </section>

          {/* 4 Quick Stats */}
          <section className="grid grid-cols-2 gap-3">
            <div className="flex flex-col p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 shadow-xs gap-1.5">
              <Clock className="w-5 h-5 text-secondary dark:text-sky-300" />
              <span className="text-[12px] text-on-surface-variant dark:text-slate-400 mt-1">
                Mulai Pagi
              </span>
              <span className="font-display text-[17px] sm:text-[20px] text-on-surface dark:text-white font-bold tabular-nums">
                {earliestStartTime} WIB
              </span>
            </div>

            <div className="flex flex-col p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 shadow-xs gap-1.5">
              <Heart className="w-5 h-5 text-[#0e5fab] dark:text-[#6ca8f9]" />
              <span className="text-[12px] text-on-surface-variant dark:text-slate-400 mt-1">
                Rutinitas Utama
              </span>
              <span className="font-display text-[16px] sm:text-[18px] text-on-surface dark:text-white font-bold truncate">
                {topRoutineTitle}
              </span>
            </div>

            <div className="flex flex-col p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 shadow-xs gap-1.5">
              <CalendarCheck2 className="w-5 h-5 text-tertiary dark:text-emerald-300" />
              <span className="text-[12px] text-on-surface-variant dark:text-slate-400 mt-1">
                Konsistensi Bulan Ini
              </span>
              <span className="font-display text-[17px] sm:text-[20px] text-on-surface dark:text-white font-bold tabular-nums">
                {monthCompletionRate}% · {fullMonthDaysCount} hr
              </span>
            </div>

            <div className="flex flex-col p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 shadow-xs gap-1.5">
              <ListChecks className="w-5 h-5 text-secondary dark:text-sky-300" />
              <span className="text-[12px] text-on-surface-variant dark:text-slate-400 mt-1">
                Selesai Bulan Ini
              </span>
              <span className="font-display text-[17px] sm:text-[20px] text-on-surface dark:text-white font-bold tabular-nums">
                {totalCompletedInMonth}x
              </span>
            </div>
          </section>
        </div>

        {/* Right Column: Calendar & Target */}
        <div className="lg:col-span-5 flex flex-col gap-4 sm:gap-5">
          {/* Monthly Consistency Calendar */}
          <section className="rounded-3xl bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <h3 className="font-display text-[17px] text-on-surface dark:text-white font-bold">
                  {formatMonthYear(viewYear, viewMonth)}
                </h3>
                {!isViewingCurrentMonth && (
                  <button
                    type="button"
                    onClick={resetMonthToToday}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary-fixed/60 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9] text-[11px] font-semibold active:scale-95 transition-transform cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Ke Bulan Ini</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Bulan sebelumnya"
                  onClick={() => shiftMonth(-1)}
                  className="w-10 h-10 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Bulan berikutnya"
                  onClick={() => shiftMonth(1)}
                  className="w-10 h-10 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-on-surface-variant dark:text-slate-300">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-tertiary-container" />
                Penuh
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#6ca8f9]" />
                Sebagian
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-7 text-center text-[11px] text-on-surface-variant dark:text-slate-400 font-semibold">
                <span>Sn</span>
                <span>Sl</span>
                <span>Rb</span>
                <span>Km</span>
                <span>Jm</span>
                <span>Sb</span>
                <span>Mg</span>
              </div>

              <div className="grid grid-cols-7 gap-y-2 text-center items-center">
                {monthCells.map((cell) => {
                  if (cell.isOutside) {
                    return (
                      <span
                        key={cell.iso}
                        className="text-on-surface-variant/30 dark:text-slate-600 text-[12px] py-1 tabular-nums"
                      >
                        {cell.day}
                      </span>
                    );
                  }

                  const summary = getDaySummary(cell.iso);
                  const isSelected = cell.iso === selectedCalendarISO;

                  const dotColor =
                    summary.status === 'full'
                      ? 'bg-tertiary-container'
                      : summary.status === 'partial'
                      ? 'bg-[#6ca8f9]'
                      : 'bg-surface-container dark:bg-slate-800';

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedCalendarISO(cell.iso)}
                      className="flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl hover:bg-surface-container-low dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <span
                        className={`w-7 h-7 rounded-full text-[12px] flex items-center justify-center tabular-nums transition-all duration-300 ease-spring ${
                          cell.isToday
                            ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-bold shadow-xs scale-105'
                            : isSelected
                            ? 'bg-primary-fixed dark:bg-sky-900/50 text-[#0e5fab] dark:text-sky-200 font-bold scale-110'
                            : cell.isFuture
                            ? 'text-on-surface-variant dark:text-slate-500 font-medium'
                            : 'text-on-surface dark:text-slate-200 font-medium'
                        }`}
                      >
                        {cell.day}
                      </span>
                      <span className={`w-1.5 h-1.5 rounded-full mt-0.5 ${dotColor}`} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-surface-container-low dark:bg-slate-800/80 text-xs text-on-surface-variant dark:text-slate-300 flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <span className="font-semibold text-on-surface dark:text-white">
                  {selectedCalDateLabel}
                </span>
                <span className="text-[#0e5fab] dark:text-[#6ca8f9] font-medium tabular-nums">
                  {selectedCalSummary.status === 'upcoming'
                    ? selectedCalSummary.totalCount === 0
                      ? 'Belum ada jadwal di hari ini'
                      : `${selectedCalSummary.totalCount} rutinitas dijadwalkan`
                    : selectedCalSummary.totalCount === 0
                    ? 'Tidak ada rutinitas terjadwal'
                    : `${selectedCalSummary.completedCount}/${selectedCalSummary.totalCount} selesai`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedDateISO(selectedCalendarISO);
                  setActiveTab('rutinitas');
                }}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 text-[#0e5fab] dark:text-[#6ca8f9] font-semibold cursor-pointer shadow-xs shrink-0"
              >
                Lihat Jadwal
              </button>
            </div>
          </section>

          {/* Target Mingguan Card */}
          <button
            type="button"
            onClick={() => setChallengeModalOpen(true)}
            className="rounded-3xl bg-white dark:bg-slate-900 p-5 shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none flex flex-col gap-3 text-left hover:bg-surface-container-low/60 dark:hover:bg-slate-800/70 active:scale-[0.98] transition-all cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-fixed/60 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9] flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display text-[15px] text-on-surface dark:text-white font-bold">
                    Target Konsistensi 7 Hari
                  </h4>
                  <span className="text-[12px] text-on-surface-variant dark:text-slate-400 tabular-nums">
                    {sevenDayStats.qualifiedDays} dari {sevenDayStats.activeDays} hari aktif · Minimal 80% selesai
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-outline-variant shrink-0" />
            </div>

            <div className="w-full h-2.5 rounded-full bg-surface-container dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0e5fab] dark:bg-[#6ca8f9] transition-all duration-500"
                style={{
                  width: `${
                    sevenDayStats.activeDays > 0
                      ? Math.round((sevenDayStats.qualifiedDays / sevenDayStats.activeDays) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
          </button>
        </div>
      </div>

      {/* Challenge Details Modal */}
      {challengeModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="animate-modal-backdrop fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setChallengeModalOpen(false);
            }}
          >
            <div className="animate-modal-pop w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4">
              <h3 className="font-display font-bold text-lg text-on-surface dark:text-white">
                Target Konsistensi 7 Hari
              </h3>
              <p className="text-sm text-on-surface-variant dark:text-slate-300 leading-relaxed">
                Selesaikan minimal 80% rutinitas harian pada hari terjadwal dalam 7 hari
                terakhir ({sevenDayStats.qualifiedDays}/{sevenDayStats.activeDays} hari aktif tercapai).
              </p>
              <button
                type="button"
                onClick={() => setChallengeModalOpen(false)}
                className="h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
