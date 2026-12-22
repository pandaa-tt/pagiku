import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createDefaultUserProfile,
  createInitialHistory,
  DEFAULT_ROUTINES,
  DEFAULT_TEMPLATES,
} from '../data/initialData';
import {
  ActiveOverlay,
  AppTab,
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
  welcomePreview: boolean;
  completeOnboarding: (name: string, targetDepartureTime: string) => void;
  openWelcomePreview: () => void;
  closeWelcomePreview: () => void;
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
  redoRoutine: (id: string, dateISO?: string) => void;
  toggleSubtask: (routineId: string, subtaskId: string, dateISO?: string) => void;
  addRoutine: (routine: Omit<Routine, 'id'>) => void;
  updateRoutine: (id: string, patch: Partial<Routine>) => void;
  deleteRoutine: (id: string) => void;
  resetTodayProgress: () => void;
  routineResetSignal: number;
  templates: MorningTemplate[];
  activeTemplateId: string;
  applyTemplate: (templateId: string) => void;
  createCustomTemplate: (data: {
    title: string;
    description?: string;
    category: 'kuliah' | 'olahraga' | 'weekend' | 'custom';
    customCategoryLabel?: string;
    scheduleTag?: 'Setiap Hari' | 'Sen–Jum' | 'Sab–Min';
    targetReadyTime: string;
    steps?: {
      title: string;
      durationMinutes: number;
      startTime?: string;
      category?: Routine['category'];
      subtasks?: string[];
    }[];
  }) => void;
  updateTemplate: (
    templateId: string,
    data: {
      title: string;
      description?: string;
      category: 'kuliah' | 'olahraga' | 'weekend' | 'custom';
      customCategoryLabel?: string;
      scheduleTag?: 'Setiap Hari' | 'Sen–Jum' | 'Sab–Min';
      targetReadyTime: string;
      steps: {
        title: string;
        durationMinutes: number;
        startTime?: string;
        category?: Routine['category'];
        subtasks?: string[];
      }[];
    },
    syncActiveToRoutines?: boolean
  ) => void;
  deleteTemplate: (templateId: string) => void;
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
}

function sanitizeProfile(raw: Partial<UserProfile> | undefined, defaults: UserProfile): UserProfile {
  if (!raw || typeof raw !== 'object') return defaults;
  const legacy = raw as Partial<UserProfile> & {
    campusEmail?: unknown;
    calendarConnected?: unknown;
  };
  const { campusEmail: _ce, calendarConnected: _cc, ...rest } = legacy;
  return { ...defaults, ...rest };
}

function enforceCategoryRepeatDays(
  category: Routine['category'],
  days: boolean[] | undefined
): boolean[] {
  const normalized =
    Array.isArray(days) && days.length === 7
      ? days.map(Boolean)
      : [true, true, true, true, true, true, true];
  if (category === 'Kuliah') {
    const weekdaysOnly = [
      normalized[0],
      normalized[1],
      normalized[2],
      normalized[3],
      normalized[4],
      false,
      false,
    ];
    return weekdaysOnly.some(Boolean)
      ? weekdaysOnly
      : [true, true, true, true, true, false, false];
  }
  return normalized;
}

const BUILTIN_TEMPLATE_IDS = new Set(DEFAULT_TEMPLATES.map((t) => t.id));

function sanitizeTemplates(rawTemplates: unknown): MorningTemplate[] {
  if (!Array.isArray(rawTemplates) || rawTemplates.length === 0) {
    return DEFAULT_TEMPLATES;
  }
  const byId = new Map<string, MorningTemplate>();
  const customList: MorningTemplate[] = [];

  for (const raw of rawTemplates) {
    const t = raw as MorningTemplate;
    if (!t || typeof t !== 'object' || !t.id) continue;
    const isBuiltIn = BUILTIN_TEMPLATE_IDS.has(t.id);
    const cleaned: MorningTemplate = {
      ...t,
      isCustom: !isBuiltIn,
    };
    if (isBuiltIn) {
      byId.set(t.id, cleaned);
    } else {
      customList.push(cleaned);
    }
  }

  const builtIns = DEFAULT_TEMPLATES.map((def) => byId.get(def.id) || def);
  return [...customList, ...builtIns];
}

function sanitizeRoutines(rawRoutines: unknown[]): Routine[] {
  return rawRoutines.map((r) => {
    const item = r as Routine & { completed?: boolean };
    const category = item.category || 'Lainnya';
    return {
      id: String(item.id || `routine-${Date.now()}`),
      title: String(item.title || 'Rutinitas'),
      category,
      startTime: String(item.startTime || '06:00'),
      durationMinutes: Number.isFinite(Number(item.durationMinutes))
        ? Math.max(0, Number(item.durationMinutes))
        : 15,
      repeatDays: enforceCategoryRepeatDays(category, item.repeatDays),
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
        profile: sanitizeProfile(parsed.profile, defaults),
        routines: Array.isArray(parsed.routines)
          ? sanitizeRoutines(parsed.routines)
          : DEFAULT_ROUTINES,
        dailyHistory: parsed.dailyHistory || createInitialHistory(now),
        templates: sanitizeTemplates(parsed.templates),
        activeTemplateId: parsed.activeTemplateId || '',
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
      };
      const migratedRoutines =
        Array.isArray(parsed.routines) && parsed.routines.length > 0
          ? sanitizeRoutines(parsed.routines)
          : DEFAULT_ROUTINES;

      const completedIds = Array.isArray(parsed.routines)
        ? parsed.routines.filter((r) => r.completed).map((r) => r.id)
        : [];

      const migratedProfile: UserProfile = {
        ...sanitizeProfile(parsed.profile, defaults),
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
        templates: sanitizeTemplates(parsed.templates),
        activeTemplateId: parsed.activeTemplateId || '',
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
    activeTemplateId: '',
  };
}

const PagikuContext = createContext<PagikuContextValue | null>(null);

export function PagikuProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);

  const [now, setNow] = useState<Date>(() => new Date());
  const todayISO = getTodayISO(now);
  const currentTimeHHMM = formatTimeHHMM(now);

  const [onboarded, setOnboarded] = useState<boolean>(initial.onboarded);
  const [welcomePreview, setWelcomePreview] = useState<boolean>(false);
  const [profile, setProfile] = useState<UserProfile>(initial.profile);
  const [routines, setRoutines] = useState<Routine[]>(initial.routines);
  const [dailyHistory, setDailyHistory] = useState<DailyHistoryMap>(initial.dailyHistory);
  const [templates, setTemplates] = useState<MorningTemplate[]>(initial.templates);
  const [activeTemplateId, setActiveTemplateId] = useState<string>(initial.activeTemplateId);

  const [activeTab, setActiveTab] = useState<AppTab>('rutinitas');
  const [overlay, setOverlayState] = useState<ActiveOverlay>({ type: 'none' });
  const [selectedDateISO, setSelectedDateISO] = useState<string>(() => getTodayISO(new Date()));
  const [routineResetSignal, setRoutineResetSignal] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggeredAlarmsRef = useRef<Set<string>>(new Set());
  const prevTodayISORef = useRef<string>(todayISO);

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
      };
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [onboarded, profile, routines, dailyHistory, templates, activeTemplateId]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const setOverlay = useCallback(
    (next: ActiveOverlay) => {
      if (next.type === 'active-session') {
        setSelectedDateISO(todayISO);
      }
      setOverlayState(next);
    },
    [todayISO]
  );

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
      const record = dailyHistory[dateISO];

      if (dateISO > todayISO) {
        const scheduled = getRoutinesForDate(dateISO);
        return {
          iso: dateISO,
          completedCount: 0,
          totalCount: scheduled.length,
          rate: null,
          status: 'upcoming',
        };
      }

      // Preserve frozen historical snapshot on past days so template changes/edits don't corrupt history
      if (
        dateISO < todayISO &&
        record &&
        typeof record.totalScheduled === 'number' &&
        typeof record.completedCountSnapshot === 'number'
      ) {
        const totalCount = Math.max(0, record.totalScheduled);
        if (totalCount === 0) {
          return {
            iso: dateISO,
            completedCount: 0,
            totalCount: 0,
            rate: null,
            status: 'none',
          };
        }
        const completedCount = Math.min(totalCount, Math.max(0, record.completedCountSnapshot));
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
      }

      const scheduled = getRoutinesForDate(dateISO);
      const totalCount = scheduled.length;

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
    [dailyHistory, getRoutinesForDate, todayISO]
  );

  const freezePastSnapshots = useCallback(
    (history: DailyHistoryMap, currentRoutines: Routine[]): DailyHistoryMap => {
      const next: DailyHistoryMap = { ...history };
      const routineById = new Map(currentRoutines.map((r) => [r.id, r]));

      for (const [dateISO, rec] of Object.entries(next)) {
        if (dateISO >= todayISO) continue;
        if (
          typeof rec.totalScheduled === 'number' &&
          typeof rec.completedCountSnapshot === 'number'
        ) {
          continue;
        }
        const dowIndex = getDayOfWeekIndex(parseISODate(dateISO));
        const scheduledOnDate = currentRoutines.filter(
          (r) => !r.repeatDays || r.repeatDays.length < 7 || r.repeatDays[dowIndex]
        );
        const completedSet = new Set(rec.completedRoutineIds || []);
        const completedCountSnapshot = scheduledOnDate.filter((r) => completedSet.has(r.id)).length;
        const titles: Record<string, string> = { ...(rec.completedRoutineTitles || {}) };
        for (const rid of rec.completedRoutineIds || []) {
          if (!titles[rid]) {
            const found = routineById.get(rid);
            if (found) titles[rid] = found.title;
          }
        }
        next[dateISO] = {
          ...rec,
          totalScheduled: scheduledOnDate.length,
          completedCountSnapshot,
          completedRoutineTitles: titles,
        };
      }
      return next;
    },
    [todayISO]
  );

  // Midnight rollover: freeze yesterday's snapshot and advance active date if viewing yesterday as Today
  useEffect(() => {
    const prevISO = prevTodayISORef.current;
    if (todayISO === prevISO) return;
    prevTodayISORef.current = todayISO;

    setDailyHistory((prev) => freezePastSnapshots(prev, routines));
    setSelectedDateISO((prevSelected) => (prevSelected === prevISO ? todayISO : prevSelected));
  }, [todayISO, routines, freezePastSnapshots]);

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

    // Look back up to 365 days; skip rest days with 0 scheduled routines without breaking streak
    for (let i = 0; i < 365; i++) {
      const summary = getDaySummary(cursorISO);
      if (summary.totalCount === 0) {
        cursorISO = addDaysISO(cursorISO, -1);
        continue;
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
    setWelcomePreview(false);
    setSelectedDateISO(todayISO);
    setActiveTab('rutinitas');
    showToast(`Selamat pagi, ${cleanName}`);
  };

  const openWelcomePreview = () => {
    setWelcomePreview(true);
  };

  const closeWelcomePreview = () => {
    setWelcomePreview(false);
  };

  const updateProfile = (patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const toggleRoutine = (id: string, dateISO: string = todayISO) => {
    if (dateISO !== todayISO) {
      showToast(
        dateISO < todayISO
          ? 'Hari sudah lewat tidak dapat diubah'
          : 'Jadwal mendatang belum dapat dijalankan'
      );
      return;
    }

    triggerHaptic(profile.hapticEnabled);
    const routineObj = routines.find((r) => r.id === id);

    setDailyHistory((prev) => {
      const existing = prev[dateISO] || { completedRoutineIds: [], completedSubtasks: {} };
      const set = new Set(existing.completedRoutineIds);
      const willComplete = !set.has(id);
      const nextSubtasksMap = { ...existing.completedSubtasks };
      const nextTitlesMap = { ...(existing.completedRoutineTitles || {}) };

      if (willComplete) {
        set.add(id);
        if (routineObj) {
          nextTitlesMap[id] = routineObj.title;
          if (routineObj.subtasks.length > 0) {
            nextSubtasksMap[id] = routineObj.subtasks.map((s) => s.id);
          }
          if (profile.dailyReminderEnabled) {
            playGentleChime(routineObj.alarmSound || profile.alarmSound);
          }
        }
      } else {
        set.delete(id);
        delete nextSubtasksMap[id];
      }

      return {
        ...prev,
        [dateISO]: {
          ...existing,
          completedRoutineIds: Array.from(set),
          completedSubtasks: nextSubtasksMap,
          completedRoutineTitles: nextTitlesMap,
        },
      };
    });
  };

  const redoRoutine = (id: string, dateISO: string = todayISO) => {
    if (dateISO !== todayISO) return;

    triggerHaptic(profile.hapticEnabled);
    const routineObj = routines.find((r) => r.id === id);

    setDailyHistory((prev) => {
      const existing = prev[dateISO] || { completedRoutineIds: [], completedSubtasks: {} };
      const { [id]: _removedSubtasks, ...restSubtasks } = existing.completedSubtasks;
      return {
        ...prev,
        [dateISO]: {
          ...existing,
          completedRoutineIds: existing.completedRoutineIds.filter((rid) => rid !== id),
          completedSubtasks: restSubtasks,
        },
      };
    });
    showToast(`"${routineObj?.title || 'Rutinitas'}" siap diulangi`);
  };

  const toggleSubtask = (
    routineId: string,
    subtaskId: string,
    dateISO: string = todayISO
  ) => {
    if (dateISO !== todayISO) {
      showToast(
        dateISO < todayISO
          ? 'Hari sudah lewat tidak dapat diubah'
          : 'Jadwal mendatang belum dapat dijalankan'
      );
      return;
    }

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
      repeatDays: enforceCategoryRepeatDays(routineData.category, routineData.repeatDays),
      id: `routine-${Date.now()}`,
    };
    setDailyHistory((prev) => freezePastSnapshots(prev, routines));
    setRoutines((prev) =>
      [...prev, newRoutine].sort((a, b) => a.startTime.localeCompare(b.startTime))
    );
    setActiveTemplateId('');

    const targetISO = selectedDateISO < todayISO ? todayISO : selectedDateISO;
    const targetDow = getDayOfWeekIndex(parseISODate(targetISO));
    let nextDateISO = targetISO;

    if (newRoutine.repeatDays.length === 7 && !newRoutine.repeatDays[targetDow]) {
      const todayDow = getDayOfWeekIndex(parseISODate(todayISO));
      if (newRoutine.repeatDays[todayDow]) {
        nextDateISO = todayISO;
      } else {
        for (let offset = 1; offset <= 7; offset++) {
          const candidateISO = addDaysISO(todayISO, offset);
          const candidateDow = getDayOfWeekIndex(parseISODate(candidateISO));
          if (newRoutine.repeatDays[candidateDow]) {
            nextDateISO = candidateISO;
            break;
          }
        }
      }
    }

    const dayKeys = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
    const movedFromSelection = nextDateISO !== selectedDateISO;
    if (movedFromSelection) {
      setSelectedDateISO(nextDateISO);
    }
    setRoutineResetSignal((c) => c + 1);

    if (movedFromSelection) {
      const nextDow = getDayOfWeekIndex(parseISODate(nextDateISO));
      showToast(
        nextDateISO === todayISO
          ? `"${newRoutine.title}" ditambahkan ke Hari Ini`
          : `"${newRoutine.title}" ditambahkan (${dayKeys[nextDow]})`
      );
    } else {
      showToast(`"${newRoutine.title}" ditambahkan`);
    }
  };

  const updateRoutine = (id: string, patch: Partial<Routine>) => {
    setDailyHistory((prev) => freezePastSnapshots(prev, routines));
    setRoutines((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextCategory = patch.category ?? item.category;
          const nextDays = enforceCategoryRepeatDays(
            nextCategory,
            patch.repeatDays ?? item.repeatDays
          );
          return { ...item, ...patch, category: nextCategory, repeatDays: nextDays };
        })
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
    );
    setActiveTemplateId('');
    showToast('Rutinitas disimpan');
  };

  const deleteRoutine = (id: string) => {
    setDailyHistory((prev) => {
      const frozen = freezePastSnapshots(prev, routines);
      const next: DailyHistoryMap = {};
      for (const [dateKey, rec] of Object.entries(frozen)) {
        if (dateKey < todayISO) {
          next[dateKey] = rec;
          continue;
        }
        const { [id]: _removed, ...restSubs } = rec.completedSubtasks;
        next[dateKey] = {
          ...rec,
          completedRoutineIds: rec.completedRoutineIds.filter((rid) => rid !== id),
          completedSubtasks: restSubs,
        };
      }
      return next;
    });
    setRoutines((prev) => prev.filter((item) => item.id !== id));
    setActiveTemplateId('');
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

  const applyTemplateObject = useCallback(
    (tpl: MorningTemplate, silentToast = false): boolean => {
      const todayDow = getDayOfWeekIndex(parseISODate(todayISO));
      const isWeekendToday = todayDow >= 5;

      if (tpl.category === 'kuliah' && isWeekendToday) {
        showToast('Jadwal kuliah otomatis off pada Sabtu & Minggu');
        return false;
      }

      const baseDays =
        tpl.category === 'kuliah' || (tpl.category === 'custom' && tpl.secondaryTag === 'Sen–Jum')
          ? [true, true, true, true, true, false, false]
          : tpl.category === 'weekend' ||
            (tpl.category === 'custom' && tpl.secondaryTag === 'Sab–Min')
          ? [false, false, false, false, false, true, true]
          : [true, true, true, true, true, true, true];

      // Freeze past daily progress before replacing current routines
      setDailyHistory((prev) => {
        const frozen = freezePastSnapshots(prev, routines);
        return {
          ...frozen,
          [todayISO]: {
            completedRoutineIds: [],
            completedSubtasks: {},
          },
        };
      });

      setActiveTemplateId(tpl.id);
      const mappedRoutines: Routine[] = tpl.steps
        .map((step, index) => ({
          id: `tpl-step-${Date.now()}-${index}`,
          title: step.title,
          category: step.category,
          startTime: step.startTime,
          durationMinutes: step.durationMinutes,
          repeatDays:
            tpl.category === 'weekend'
              ? [...baseDays]
              : enforceCategoryRepeatDays(step.category, [...baseDays]),
          reminderEnabled: true,
          alarmSound: profile.alarmSound,
          hapticEnabled: profile.hapticEnabled,
          subtasks: (step.subtasks || []).map((st, sIdx) => ({
            id: `sub-${Date.now()}-${index}-${sIdx}`,
            title: st,
            completed: false,
          })),
        }))
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      setRoutines(mappedRoutines);
      if (tpl.targetReadyTime !== 'Fleksibel') {
        const timeOnly = tpl.targetReadyTime.replace(' WIB', '').trim();
        setProfile((prev) => ({ ...prev, targetDepartureTime: timeOnly }));
      }

      let nextDateISO = todayISO;
      if (tpl.category === 'weekend' && !isWeekendToday) {
        nextDateISO = addDaysISO(todayISO, 5 - todayDow);
      }
      setSelectedDateISO(nextDateISO);
      setRoutineResetSignal((c) => c + 1);
      if (!silentToast) {
        setActiveTab('rutinitas');
        showToast(`Template "${tpl.title}" diterapkan`);
      }
      return true;
    },
    [
      freezePastSnapshots,
      profile.alarmSound,
      profile.hapticEnabled,
      routines,
      showToast,
      todayISO,
    ]
  );

  const applyTemplate = (templateId: string) => {
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    applyTemplateObject(tpl, false);
  };

  const getCategoryIconName = (cat: Routine['category']): string => {
    switch (cat) {
      case 'Ibadah':
        return 'self_improvement';
      case 'Kebersihan':
        return 'shower';
      case 'Sarapan':
        return 'restaurant';
      case 'Kuliah':
        return 'backpack';
      case 'Olahraga':
        return 'fitness_center';
      default:
        return 'menu_book';
    }
  };

  const buildMappedSteps = (
    category: 'kuliah' | 'olahraga' | 'weekend' | 'custom',
    stepList: {
      title: string;
      durationMinutes: number;
      startTime?: string;
      category?: Routine['category'];
      subtasks?: string[];
    }[]
  ) => {
    let cursorMinutes = 5 * 60;
    return stepList
      .map((s, idx) => {
        const clampedMins = Math.min(23 * 60 + 55, cursorMinutes);
        const autoTime = `${String(Math.floor(clampedMins / 60)).padStart(2, '0')}:${String(
          clampedMins % 60
        ).padStart(2, '0')}`;
        const startTime = s.startTime && /^\d{2}:\d{2}$/.test(s.startTime) ? s.startTime : autoTime;
        cursorMinutes += s.durationMinutes + 5;
        const stepCategory: Routine['category'] =
          s.category ||
          (category === 'olahraga'
            ? idx === 0
              ? 'Olahraga'
              : idx === 1
              ? 'Kebersihan'
              : 'Sarapan'
            : category === 'weekend'
            ? idx === 0
              ? 'Ibadah'
              : idx === 1
              ? 'Sarapan'
              : 'Lainnya'
            : idx === 0
            ? 'Ibadah'
            : idx === 1
            ? 'Kebersihan'
            : 'Kuliah');
        return {
          title: s.title,
          category: stepCategory,
          durationMinutes: s.durationMinutes,
          icon: getCategoryIconName(stepCategory),
          startTime,
          ...(s.subtasks && s.subtasks.length > 0 ? { subtasks: s.subtasks } : {}),
        };
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const formatTargetReady = (raw: string): string => {
    const clean = raw.trim();
    if (!clean || clean === 'Fleksibel') return 'Fleksibel';
    return clean.includes('WIB') ? clean : `${clean} WIB`;
  };

  const createCustomTemplate = (data: {
    title: string;
    description?: string;
    category: 'kuliah' | 'olahraga' | 'weekend' | 'custom';
    customCategoryLabel?: string;
    scheduleTag?: 'Setiap Hari' | 'Sen–Jum' | 'Sab–Min';
    targetReadyTime: string;
    steps?: {
      title: string;
      durationMinutes: number;
      startTime?: string;
      category?: Routine['category'];
      subtasks?: string[];
    }[];
  }) => {
    const stepList =
      data.steps && data.steps.length > 0
        ? data.steps
        : [
            { title: 'Ibadah Pagi', durationMinutes: 15, startTime: '05:00' },
            { title: 'Mandi & Sarapan', durationMinutes: 25, startTime: '05:20' },
            { title: 'Siapkan Tas', durationMinutes: 10, startTime: '05:50' },
          ];
    const totalDuration = stepList.reduce((sum, s) => sum + s.durationMinutes, 0);
    const cat = data.category;
    const mappedSteps = buildMappedSteps(cat, stepList);

    const badgeMap = {
      kuliah: 'Hari Kuliah',
      olahraga: 'Olahraga',
      weekend: 'Akhir Pekan',
      custom: data.customCategoryLabel?.trim() || 'Kustom',
    } as const;
    const dayTagMap = {
      kuliah: 'Sen–Jum',
      olahraga: 'Setiap Hari',
      weekend: 'Sab–Min',
      custom: data.scheduleTag || 'Setiap Hari',
    } as const;

    const newTemplate: MorningTemplate = {
      id: `tpl-custom-${Date.now()}`,
      title: data.title.trim() || 'Jadwal Kustom',
      subtitle: dayTagMap[cat],
      description: data.description?.trim() || 'Template jadwal pagi buatan sendiri.',
      category: cat,
      badgeLabel: badgeMap[cat],
      secondaryTag: dayTagMap[cat],
      ...(cat === 'custom' ? { customCategoryLabel: badgeMap.custom } : {}),
      icon:
        cat === 'olahraga'
          ? 'directions_run'
          : cat === 'weekend'
          ? 'coffee'
          : cat === 'custom'
          ? 'edit_calendar'
          : 'school',
      totalDurationMinutes: totalDuration,
      targetReadyTime: formatTargetReady(data.targetReadyTime),
      isCustom: true,
      steps: mappedSteps,
    };

    setTemplates((prev) => [newTemplate, ...prev]);
    showToast(`Template "${newTemplate.title}" dibuat`);
  };

  const updateTemplate = (
    templateId: string,
    data: {
      title: string;
      description?: string;
      category: 'kuliah' | 'olahraga' | 'weekend' | 'custom';
      customCategoryLabel?: string;
      scheduleTag?: 'Setiap Hari' | 'Sen–Jum' | 'Sab–Min';
      targetReadyTime: string;
      steps: {
        title: string;
        durationMinutes: number;
        startTime?: string;
        category?: Routine['category'];
        subtasks?: string[];
      }[];
    },
    syncActiveToRoutines = false
  ) => {
    const cat = data.category;
    const totalDuration = data.steps.reduce((sum, s) => sum + s.durationMinutes, 0);
    const mappedSteps = buildMappedSteps(cat, data.steps);

    const badgeMap = {
      kuliah: 'Hari Kuliah',
      olahraga: 'Olahraga',
      weekend: 'Akhir Pekan',
      custom: data.customCategoryLabel?.trim() || 'Kustom',
    } as const;
    const dayTagMap = {
      kuliah: 'Sen–Jum',
      olahraga: 'Setiap Hari',
      weekend: 'Sab–Min',
      custom: data.scheduleTag || 'Setiap Hari',
    } as const;

    const existingTpl = templates.find((t) => t.id === templateId);
    if (!existingTpl) return;

    const updatedTemplateObj: MorningTemplate = {
      ...existingTpl,
      title: data.title.trim() || existingTpl.title,
      description: data.description?.trim() || existingTpl.description,
      category: cat,
      badgeLabel: badgeMap[cat],
      subtitle: dayTagMap[cat],
      secondaryTag: dayTagMap[cat],
      customCategoryLabel: cat === 'custom' ? badgeMap.custom : undefined,
      icon:
        cat === 'olahraga'
          ? 'directions_run'
          : cat === 'weekend'
          ? 'coffee'
          : cat === 'custom'
          ? 'edit_calendar'
          : 'school',
      totalDurationMinutes: totalDuration,
      targetReadyTime: formatTargetReady(data.targetReadyTime),
      isCustom: BUILTIN_TEMPLATE_IDS.has(existingTpl.id) ? false : Boolean(existingTpl.isCustom),
      steps: mappedSteps,
    };

    setTemplates((prev) =>
      prev.map((tpl) => (tpl.id === templateId ? updatedTemplateObj : tpl))
    );

    if (syncActiveToRoutines) {
      const synced = applyTemplateObject(updatedTemplateObj, true);
      if (synced) {
        showToast('Template & jadwal aktif diperbarui');
        return;
      }
    }
    showToast('Perubahan template disimpan');
  };

  const deleteTemplate = (templateId: string) => {
    const target = templates.find((t) => t.id === templateId);
    if (!target || !target.isCustom) {
      showToast('Template bawaan tidak dapat dihapus');
      return;
    }
    setTemplates((prev) => prev.filter((t) => t.id !== templateId));
    if (activeTemplateId === templateId) {
      setActiveTemplateId('');
    }
    showToast('Template dihapus');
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
        onboarded,
        profile: nextProfile,
        routines,
        dailyHistory,
        templates,
        activeTemplateId,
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
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
        setProfile((prev) => sanitizeProfile(parsed.profile, prev));
      }
      if (Array.isArray(parsed.routines)) {
        setRoutines(sanitizeRoutines(parsed.routines));
      }
      if (parsed.dailyHistory && typeof parsed.dailyHistory === 'object') {
        setDailyHistory(parsed.dailyHistory);
      }
      if (Array.isArray(parsed.templates) && parsed.templates.length > 0) {
        const sanitizedTpl = sanitizeTemplates(parsed.templates);
        setTemplates(sanitizedTpl);
        if (
          typeof parsed.activeTemplateId === 'string' &&
          sanitizedTpl.some((t) => t.id === parsed.activeTemplateId)
        ) {
          setActiveTemplateId(parsed.activeTemplateId);
        } else {
          setActiveTemplateId('');
        }
      } else if (typeof parsed.activeTemplateId === 'string') {
        setActiveTemplateId(parsed.activeTemplateId);
      }
      setSelectedDateISO(todayISO);
      showToast('Data berhasil dipulihkan');
    } catch {
      showToast('Gagal membaca file JSON');
    }
  };

  const escapeICS = (text: string) =>
    text
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');

  const exportScheduleICS = () => {
    try {
      const lines: string[] = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Pagiku//Jadwal Pagi Mahasiswa//ID',
        'CALSCALE:GREGORIAN',
      ];

      routines.forEach((r) => {
        const [hh, mm] = r.startTime.split(':').map(Number);
        const startMins = ((Number.isFinite(hh) ? hh : 6) * 60 + (Number.isFinite(mm) ? mm : 0)) % 1440;
        const safeDuration = r.durationMinutes > 0 ? r.durationMinutes : 15;
        const endMins = startMins + safeDuration;

        const startDateCompact = todayISO.replace(/-/g, '');
        const dayOffset = Math.floor(endMins / 1440);
        const endDateCompact = addDaysISO(todayISO, dayOffset).replace(/-/g, '');

        const startStr = `${String(Math.floor(startMins / 60)).padStart(2, '0')}${String(
          startMins % 60
        ).padStart(2, '0')}00`;
        const endMinsInDay = endMins % 1440;
        const endStr = `${String(Math.floor(endMinsInDay / 60)).padStart(2, '0')}${String(
          endMinsInDay % 60
        ).padStart(2, '0')}00`;

        const icsDays = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
        const activeDays = r.repeatDays
          .map((on, idx) => (on ? icsDays[idx] : null))
          .filter(Boolean)
          .join(',');

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${r.id}@pagiku.app`);
        lines.push(`DTSTART:${startDateCompact}T${startStr}`);
        lines.push(`DTEND:${endDateCompact}T${endStr}`);
        lines.push(`SUMMARY:${escapeICS(`${r.title} (${r.category})`)}`);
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
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
        welcomePreview,
        completeOnboarding,
        openWelcomePreview,
        closeWelcomePreview,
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
        redoRoutine,
        toggleSubtask,
        addRoutine,
        updateRoutine,
        deleteRoutine,
        resetTodayProgress,
        routineResetSignal,
        templates,
        activeTemplateId,
        applyTemplate,
        createCustomTemplate,
        updateTemplate,
        deleteTemplate,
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
