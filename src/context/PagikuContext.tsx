import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createDefaultUserProfile,
  createInitialHistory,
  DEFAULT_CAMPUS_AGENDA,
  DEFAULT_ROUTINES,
  DEFAULT_TEMPLATES,
} from '../data/initialData';
import {
  ActiveOverlay,
  AppTab,
  CampusAgenda,
  DailyHistoryMap,
  MorningTemplate,
  Routine,
  RoutineWithStatus,
  UserProfile,
  WeekDayInfo,
} from '../types/pagiku';
import { playGentleChime, triggerHaptic } from '../utils/audio';
import {
  addDaysISO,
  formatMemberSince,
  formatTimeHHMM,
  getDayOfWeekIndex,
  getTodayISO,
  getWeekDates,
  parseISODate,
} from '../utils/date';

export interface DaySummary {
  iso: string;
  completedCount: number;
  totalCount: number;
  rate: number | null; // null if upcoming or no scheduled routines
  status: 'full' | 'partial' | 'none' | 'upcoming';
}

interface PagikuContextValue {
  now: Date;
  todayISO: string;
  currentTimeHHMM: string;
  onboarded: boolean;
  completeOnboarding: (name: string, targetDepartureTime: string) => void;
  openWelcomePreview: () => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  overlay: ActiveOverlay;
  setOverlay: (overlay: ActiveOverlay) => void;
  profile: UserProfile;
  updateProfile: (patch: Partial<UserProfile>) => void;
  routines: Routine[];
  todayRoutines: RoutineWithStatus[];
  selectedDateISO: string;
  setSelectedDateISO: (iso: string) => void;
  goToToday: () => void;
  shiftWeek: (deltaWeeks: number) => void;
  weekDates: WeekDayInfo[];
  getRoutinesForDate: (dateISO: string) => RoutineWithStatus[];
  getDaySummary: (dateISO: string) => DaySummary;
  dailyHistory: DailyHistoryMap;
  streakDays: number;
  toggleRoutine: (id: string, dateISO?: string) => void;
  toggleSubtask: (routineId: string, subtaskId: string, dateISO?: string) => void;
  addRoutine: (routine: Omit<Routine, 'id'>) => void;
  updateRoutine: (id: string, patch: Partial<Routine>) => void;
  deleteRoutine: (id: string) => void;
  resetTodayProgress: () => void;
  templates: MorningTemplate[];
  activeTemplateId: string;
  applyTemplate: (templateId: string) => void;
  createCustomTemplate: (data: {
    title: string;
    category: 'kuliah' | 'olahraga' | 'weekend' | 'custom';
    targetReadyTime: string;
    steps?: { title: string; durationMinutes: number }[];
  }) => void;
  deleteTemplate: (templateId: string) => void;
  campusAgenda: CampusAgenda;
  updateCampusAgenda: (agenda: CampusAgenda) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  triggerBackup: () => void;
  restoreBackup: (jsonText: string) => void;
  exportScheduleICS: () => void;
}

const STORAGE_KEY_V2 = 'pagiku_app_state_v2';
const STORAGE_KEY_V1 = 'pagiku_app_state_v1';

interface PersistedStateV2 {
  onboarded: boolean;
  profile: UserProfile;
  routines: Routine[];
  dailyHistory: DailyHistoryMap;
  templates: MorningTemplate[];
  activeTemplateId: string;
  campusAgenda: CampusAgenda;
}

function sanitizeRoutines(rawRoutines: unknown[]): Routine[] {
  return rawRoutines.map((r) => {
    const item = r as Routine & { completed?: boolean };
    return {
      id: String(item.id || `routine-${Date.now()}`),
      title: String(item.title || 'Rutinitas'),
      category: item.category || 'Lainnya',
      startTime: String(item.startTime || '06:00'),
      durationMinutes: Number(item.durationMinutes) || 15,
      repeatDays:
        Array.isArray(item.repeatDays) && item.repeatDays.length === 7
          ? item.repeatDays
          : [true, true, true, true, true, true, true],
      reminderEnabled: item.reminderEnabled !== false,
      alarmSound: String(item.alarmSound || 'Melodi Pagi'),
      hapticEnabled: item.hapticEnabled !== false,
      subtasks: Array.isArray(item.subtasks)
        ? item.subtasks.map((st) => ({
            id: String(st.id),
            title: String(st.title),
            completed: Boolean(st.completed),
          }))
        : [],
    };
  });
}

function loadInitialState(): PersistedStateV2 {
  const now = new Date();
  const todayISO = getTodayISO(now);
  const defaults = createDefaultUserProfile(now);

  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<PersistedStateV2>;
      return {
        onboarded: Boolean(parsed.onboarded),
        profile: { ...defaults, ...(parsed.profile || {}) },
        routines:
          Array.isArray(parsed.routines) && parsed.routines.length > 0
            ? sanitizeRoutines(parsed.routines)
            : DEFAULT_ROUTINES,
        dailyHistory: parsed.dailyHistory || createInitialHistory(now),
        templates:
          Array.isArray(parsed.templates) && parsed.templates.length > 0
            ? parsed.templates
            : DEFAULT_TEMPLATES,
        activeTemplateId: parsed.activeTemplateId || 'tpl-kuliah-08',
        campusAgenda: parsed.campusAgenda || DEFAULT_CAMPUS_AGENDA,
      };
    }

    // Migrate cleanly from v1 if present (removing hardcoded 2024 dates)
    const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
    if (rawV1) {
      const parsed = JSON.parse(rawV1) as {
        onboarded?: boolean;
        profile?: Partial<UserProfile>;
        routines?: (Routine & { completed?: boolean })[];
        templates?: MorningTemplate[];
        activeTemplateId?: string;
        campusAgenda?: CampusAgenda;
      };
      const migratedRoutines =
        Array.isArray(parsed.routines) && parsed.routines.length > 0
          ? sanitizeRoutines(parsed.routines)
          : DEFAULT_ROUTINES;

      const completedIds = Array.isArray(parsed.routines)
        ? parsed.routines.filter((r) => r.completed).map((r) => r.id)
        : [];

      const migratedProfile: UserProfile = {
        ...defaults,
        ...(parsed.profile || {}),
        memberSince: formatMemberSince(now),
        lastBackupTime: 'Belum dicadangkan',
      };

      return {
        onboarded: Boolean(parsed.onboarded),
        profile: migratedProfile,
        routines: migratedRoutines,
        dailyHistory: {
          [todayISO]: {
            completedRoutineIds: completedIds,
            completedSubtasks: {},
          },
        },
        templates:
          Array.isArray(parsed.templates) && parsed.templates.length > 0
            ? parsed.templates
            : DEFAULT_TEMPLATES,
        activeTemplateId: parsed.activeTemplateId || 'tpl-kuliah-08',
        campusAgenda: parsed.campusAgenda || DEFAULT_CAMPUS_AGENDA,
      };
    }
  } catch {
    // Fallback to fresh defaults if storage unavailable or corrupted
  }

  return {
    onboarded: false,
    profile: defaults,
    routines: DEFAULT_ROUTINES,
    dailyHistory: createInitialHistory(now),
    templates: DEFAULT_TEMPLATES,
    activeTemplateId: 'tpl-kuliah-08',
    campusAgenda: DEFAULT_CAMPUS_AGENDA,
  };
}

const PagikuContext = createContext<PagikuContextValue | null>(null);

export function PagikuProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);

  const [now, setNow] = useState<Date>(() => new Date());
  const todayISO = getTodayISO(now);
  const currentTimeHHMM = formatTimeHHMM(now);

  const [onboarded, setOnboarded] = useState<boolean>(initial.onboarded);
  const [profile, setProfile] = useState<UserProfile>(initial.profile);
  const [routines, setRoutines] = useState<Routine[]>(initial.routines);
  const [dailyHistory, setDailyHistory] = useState<DailyHistoryMap>(initial.dailyHistory);
  const [templates, setTemplates] = useState<MorningTemplate[]>(initial.templates);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(initial.activeTemplateId);
  const [campusAgenda, setCampusAgenda] = useState<CampusAgenda>(initial.campusAgenda);

  const [activeTab, setActiveTab] = useState<AppTab>('rutinitas');
  const [overlay, setOverlay] = useState<ActiveOverlay>({ type: 'none' });
  const [selectedDateISO, setSelectedDateISO] = useState<string>(() => getTodayISO(new Date()));
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggeredAlarmsRef = useRef<Set<string>>(new Set());

  // Live clock tick every second
  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === 'slate-navy') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile.theme]);

  // Persist state to localStorage
  useEffect(() => {
    try {
      const payload: PersistedStateV2 = {
        onboarded,
        profile,
        routines,
        dailyHistory,
        templates,
        activeTemplateId,
        campusAgenda,
      };
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [onboarded, profile, routines, dailyHistory, templates, activeTemplateId, campusAgenda]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const getRoutinesForDate = useCallback(
    (dateISO: string): RoutineWithStatus[] => {
      const dateObj = parseISODate(dateISO);
      const dowIndex = getDayOfWeekIndex(dateObj);
      const record = dailyHistory[dateISO];
      const completedSet = new Set(record?.completedRoutineIds || []);
      const subtaskMap = record?.completedSubtasks || {};

      return routines
        .filter((r) => {
          if (!r.repeatDays || r.repeatDays.length < 7) return true;
          return r.repeatDays[dowIndex];
        })
        .map((r) => {
          const doneSubs = new Set(subtaskMap[r.id] || []);
          return {
            ...r,
            completed: completedSet.has(r.id),
            subtasks: r.subtasks.map((st) => ({
              ...st,
              completed: doneSubs.has(st.id),
            })),
          };
        });
    },
    [routines, dailyHistory]
  );

  const todayRoutines = useMemo(
    () => getRoutinesForDate(todayISO),
    [getRoutinesForDate, todayISO]
  );

  // Live scheduled alarm / reminder check at exact HH:MM
  useEffect(() => {
    if (!onboarded || !profile.dailyReminderEnabled) return;

    for (const r of todayRoutines) {
      if (!r.completed && r.reminderEnabled && r.startTime === currentTimeHHMM) {
        const key = `${todayISO}_${r.id}_${r.startTime}`;
        if (!triggeredAlarmsRef.current.has(key)) {
          triggeredAlarmsRef.current.add(key);
          playGentleChime(r.alarmSound || profile.alarmSound);
          triggerHaptic(r.hapticEnabled && profile.hapticEnabled);
          showToast(`Pengingat ${r.startTime}: ${r.title}`);
        }
      }
    }
  }, [
    onboarded,
    profile.dailyReminderEnabled,
    profile.alarmSound,
    profile.hapticEnabled,
    todayRoutines,
    currentTimeHHMM,
    todayISO,
    showToast,
  ]);

  const getDaySummary = useCallback(
    (dateISO: string): DaySummary => {
      const scheduled = getRoutinesForDate(dateISO);
      const totalCount = scheduled.length;

      if (dateISO > todayISO) {
        return {
          iso: dateISO,
          completedCount: 0,
          totalCount,
          rate: null,
          status: 'upcoming',
        };
      }

      if (totalCount === 0) {
        return {
          iso: dateISO,
          completedCount: 0,
          totalCount: 0,
          rate: null,
          status: 'none',
        };
      }

      const completedCount = scheduled.filter((r) => r.completed).length;
      const rate = Math.round((completedCount / totalCount) * 100);
      const status =
        completedCount === totalCount
          ? 'full'
          : completedCount > 0
          ? 'partial'
          : 'none';

      return {
        iso: dateISO,
        completedCount,
        totalCount,
        rate,
        status,
      };
    },
    [getRoutinesForDate, todayISO]
  );

  // Real consecutive streak days computed from dailyHistory
  const streakDays = useMemo(() => {
    let count = 0;
    const todaySummary = getDaySummary(todayISO);

    let cursorISO = todayISO;
    // If today has completions >= 50%, count starts at today; otherwise check from yesterday so active morning streak isn't zeroed before completion
    if (todaySummary.rate !== null && todaySummary.rate >= 50) {
      count = 1;
      cursorISO = addDaysISO(todayISO, -1);
    } else {
      cursorISO = addDaysISO(todayISO, -1);
    }

    // Look back up to 365 days
    for (let i = 0; i < 365; i++) {
      const summary = getDaySummary(cursorISO);
      if (summary.totalCount === 0) {
        // Skip rest days with 0 scheduled routines if we already have streak or break? Skip only if record exists or stop if no completions
        break;
      }
      if (summary.rate !== null && summary.rate >= 50) {
        count += 1;
        cursorISO = addDaysISO(cursorISO, -1);
      } else {
        break;
      }
    }

    return count;
  }, [getDaySummary, todayISO]);

  const weekDates = useMemo(
    () => getWeekDates(selectedDateISO, todayISO),
    [selectedDateISO, todayISO]
  );

  const goToToday = () => {
    setSelectedDateISO(todayISO);
  };

  const shiftWeek = (deltaWeeks: number) => {
    setSelectedDateISO((prev) => addDaysISO(prev, deltaWeeks * 7));
  };

  const completeOnboarding = (name: string, targetDepartureTime: string) => {
    const cleanName = name.trim() || 'Julianto';
    setProfile((prev) => ({
      ...prev,
      name: cleanName,
      targetDepartureTime,
    }));
    setOnboarded(true);
    setSelectedDateISO(todayISO);
    setActiveTab('rutinitas');
    showToast(`Selamat pagi, ${cleanName}`);
  };

  const openWelcomePreview = () => {
    setOnboarded(false);
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const toggleRoutine = (id: string, dateISO: string = selectedDateISO) => {
    triggerHaptic(profile.hapticEnabled);
    const routineObj = routines.find((r) => r.id === id);

    setDailyHistory((prev) => {
      const existing = prev[dateISO] || { completedRoutineIds: [], completedSubtasks: {} };
      const set = new Set(existing.completedRoutineIds);
      const willComplete = !set.has(id);

      if (willComplete) {
        set.add(id);
        if (profile.dailyReminderEnabled && routineObj) {
          playGentleChime(routineObj.alarmSound || profile.alarmSound);
        }
      } else {
        set.delete(id);
      }

      return {
        ...prev,
        [dateISO]: {
          ...existing,
          completedRoutineIds: Array.from(set),
        },
      };
    });
  };

  const toggleSubtask = (
    routineId: string,
    subtaskId: string,
    dateISO: string = selectedDateISO
  ) => {
    triggerHaptic(profile.hapticEnabled);
    setDailyHistory((prev) => {
      const existing = prev[dateISO] || { completedRoutineIds: [], completedSubtasks: {} };
      const currentSubs = new Set(existing.completedSubtasks[routineId] || []);
      if (currentSubs.has(subtaskId)) {
        currentSubs.delete(subtaskId);
      } else {
        currentSubs.add(subtaskId);
      }

      return {
        ...prev,
        [dateISO]: {
          ...existing,
          completedSubtasks: {
            ...existing.completedSubtasks,
            [routineId]: Array.from(currentSubs),
          },
        },
      };
    });
  };

  const addRoutine = (routineData: Omit<Routine, 'id'>) => {
    const newRoutine: Routine = {
      ...routineData,
      id: `routine-${Date.now()}`,
    };
    setRoutines((prev) =>
      [...prev, newRoutine].sort((a, b) => a.startTime.localeCompare(b.startTime))
    );
    showToast(`"${newRoutine.title}" ditambahkan`);
  };

  const updateRoutine = (id: string, patch: Partial<Routine>) => {
    setRoutines((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, ...patch } : item))
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
    );
    showToast('Rutinitas disimpan');
  };

  const deleteRoutine = (id: string) => {
    setRoutines((prev) => prev.filter((item) => item.id !== id));
    setDailyHistory((prev) => {
      const next: DailyHistoryMap = {};
      for (const [dateKey, rec] of Object.entries(prev)) {
        const { [id]: _removed, ...restSubs } = rec.completedSubtasks;
        next[dateKey] = {
          completedRoutineIds: rec.completedRoutineIds.filter((rid) => rid !== id),
          completedSubtasks: restSubs,
        };
      }
      return next;
    });
    showToast('Rutinitas dihapus');
  };

  const resetTodayProgress = () => {
    setDailyHistory((prev) => ({
      ...prev,
      [todayISO]: {
        completedRoutineIds: [],
        completedSubtasks: {},
      },
    }));
    showToast('Progres hari ini direset');
  };

  const applyTemplate = (templateId: string) => {
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;

    setActiveTemplateId(templateId);
    const mappedRoutines: Routine[] = tpl.steps.map((step, index) => ({
      id: `tpl-step-${Date.now()}-${index}`,
      title: step.title,
      category: step.category,
      startTime: step.startTime,
      durationMinutes: step.durationMinutes,
      repeatDays:
        tpl.category === 'weekend'
          ? [false, false, false, false, false, true, true]
          : [true, true, true, true, true, false, false],
      reminderEnabled: true,
      alarmSound: profile.alarmSound,
      hapticEnabled: profile.hapticEnabled,
      subtasks: (step.subtasks || []).map((st, sIdx) => ({
        id: `sub-${Date.now()}-${index}-${sIdx}`,
        title: st,
        completed: false,
      })),
    }));

    setRoutines(mappedRoutines);
    if (tpl.targetReadyTime !== 'Fleksibel') {
      const timeOnly = tpl.targetReadyTime.replace(' WIB', '').trim();
      setProfile((prev) => ({ ...prev, targetDepartureTime: timeOnly }));
    }
    showToast(`Template "${tpl.title}" diterapkan`);
  };

  const createCustomTemplate = (data: {
    title: string;
    category: 'kuliah' | 'olahraga' | 'weekend' | 'custom';
    targetReadyTime: string;
    steps?: { title: string; durationMinutes: number }[];
  }) => {
    const stepList =
      data.steps && data.steps.length > 0
        ? data.steps
        : [
            { title: 'Ibadah Pagi', durationMinutes: 15 },
            { title: 'Mandi & Sarapan', durationMinutes: 25 },
            { title: 'Siapkan Tas', durationMinutes: 10 },
          ];
    const totalDuration = stepList.reduce((sum, s) => sum + s.durationMinutes, 0);

    const newTemplate: MorningTemplate = {
      id: `tpl-custom-${Date.now()}`,
      title: data.title.trim() || 'Jadwal Kustom',
      subtitle: 'Jadwal Pribadi',
      description: 'Template jadwal pagi buatan sendiri.',
      category: data.category === 'custom' ? 'kuliah' : data.category,
      badgeLabel: 'Kustom',
      secondaryTag: 'Pribadi',
      icon:
        data.category === 'olahraga'
          ? 'directions_run'
          : data.category === 'weekend'
          ? 'coffee'
          : 'edit_calendar',
      totalDurationMinutes: totalDuration,
      targetReadyTime: `${data.targetReadyTime} WIB`,
      isCustom: true,
      steps: stepList.map((s, idx) => ({
        title: s.title,
        category: idx === 0 ? 'Ibadah' : idx === 1 ? 'Kebersihan' : 'Kuliah',
        durationMinutes: s.durationMinutes,
        icon: idx === 0 ? 'spa' : idx === 1 ? 'shower' : 'backpack',
        startTime: `${String(Math.min(23, 5 + idx)).padStart(2, '0')}:00`,
      })),
    };

    setTemplates((prev) => [newTemplate, ...prev]);
    showToast(`Template "${newTemplate.title}" dibuat`);
  };

  const deleteTemplate = (templateId: string) => {
    setTemplates((prev) => prev.filter((t) => t.id !== templateId));
    if (activeTemplateId === templateId) {
      setActiveTemplateId('tpl-kuliah-08');
    }
    showToast('Template dihapus');
  };

  const updateCampusAgenda = (agenda: CampusAgenda) => {
    setCampusAgenda(agenda);
    showToast('Agenda diperbarui');
  };

  const triggerBackup = () => {
    const currentNow = new Date();
    const hours = String(currentNow.getHours()).padStart(2, '0');
    const mins = String(currentNow.getMinutes()).padStart(2, '0');
    const stamp = `Hari ini ${hours}:${mins} WIB`;
    const nextProfile = { ...profile, lastBackupTime: stamp };
    setProfile(nextProfile);

    try {
      const backupPayload = {
        exportedAt: currentNow.toISOString(),
        profile: nextProfile,
        routines,
        dailyHistory,
        templates,
        campusAgenda,
      };
      const blob = new Blob([JSON.stringify(backupPayload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pagiku-backup-${getTodayISO(currentNow)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Cadangan JSON diunduh');
    } catch {
      showToast('Gagal mengunduh cadangan');
    }
  };

  const restoreBackup = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<PersistedStateV2>;
      if (!parsed || typeof parsed !== 'object') {
        showToast('Format file cadangan tidak valid');
        return;
      }

      if (parsed.profile) {
        setProfile((prev) => ({ ...prev, ...parsed.profile }));
      }
      if (Array.isArray(parsed.routines) && parsed.routines.length > 0) {
        setRoutines(sanitizeRoutines(parsed.routines));
      }
      if (parsed.dailyHistory && typeof parsed.dailyHistory === 'object') {
        setDailyHistory(parsed.dailyHistory);
      }
      if (Array.isArray(parsed.templates) && parsed.templates.length > 0) {
        setTemplates(parsed.templates);
      }
      if (parsed.campusAgenda) {
        setCampusAgenda(parsed.campusAgenda);
      }
      showToast('Data berhasil dipulihkan');
    } catch {
      showToast('Gagal membaca file JSON');
    }
  };

  const exportScheduleICS = () => {
    try {
      const dateCompact = todayISO.replace(/-/g, '');
      const lines: string[] = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Pagiku//Jadwal Pagi Mahasiswa//ID',
        'CALSCALE:GREGORIAN',
      ];

      routines.forEach((r) => {
        const [hh, mm] = r.startTime.split(':').map(Number);
        const startMins = (hh || 6) * 60 + (mm || 0);
        const endMins = startMins + r.durationMinutes;
        const startStr = `${String(Math.floor(startMins / 60)).padStart(2, '0')}${String(
          startMins % 60
        ).padStart(2, '0')}00`;
        const endStr = `${String(Math.floor(endMins / 60) % 24).padStart(2, '0')}${String(
          endMins % 60
        ).padStart(2, '0')}00`;

        const icsDays = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
        const activeDays = r.repeatDays
          .map((on, idx) => (on ? icsDays[idx] : null))
          .filter(Boolean)
          .join(',');

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${r.id}@pagiku.app`);
        lines.push(`DTSTART:${dateCompact}T${startStr}`);
        lines.push(`DTEND:${dateCompact}T${endStr}`);
        lines.push(`SUMMARY:${r.title} (${r.category})`);
        if (activeDays) {
          lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${activeDays}`);
        }
        lines.push('END:VEVENT');
      });

      lines.push('END:VCALENDAR');
      const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jadwal-pagiku-${todayISO}.ics`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Jadwal .ics diekspor');
    } catch {
      showToast('Gagal mengekspor kalender');
    }
  };

  return (
    <PagikuContext.Provider
      value={{
        now,
        todayISO,
        currentTimeHHMM,
        onboarded,
        completeOnboarding,
        openWelcomePreview,
        activeTab,
        setActiveTab,
        overlay,
        setOverlay,
        profile,
        updateProfile,
        routines,
        todayRoutines,
        selectedDateISO,
        setSelectedDateISO,
        goToToday,
        shiftWeek,
        weekDates,
        getRoutinesForDate,
        getDaySummary,
        dailyHistory,
        streakDays,
        toggleRoutine,
        toggleSubtask,
        addRoutine,
        updateRoutine,
        deleteRoutine,
        resetTodayProgress,
        templates,
        activeTemplateId,
        applyTemplate,
        createCustomTemplate,
        deleteTemplate,
        campusAgenda,
        updateCampusAgenda,
        toastMessage,
        showToast,
        triggerBackup,
        restoreBackup,
        exportScheduleICS,
      }}
    >
      {children}
    </PagikuContext.Provider>
  );
}

export function usePagiku() {
  const ctx = useContext(PagikuContext);
  if (!ctx) {
    throw new Error('usePagiku must be used inside PagikuProvider');
  }
  return ctx;
}
