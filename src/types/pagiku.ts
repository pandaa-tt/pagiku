export type RoutineCategory =
  | 'Ibadah'
  | 'Kebersihan'
  | 'Sarapan'
  | 'Kuliah'
  | 'Olahraga'
  | 'Lainnya';

export type DayOfWeekKey = 'Sen' | 'Sel' | 'Rab' | 'Kam' | 'Jum' | 'Sab' | 'Min';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Routine {
  id: string;
  title: string;
  category: RoutineCategory;
  startTime: string; // "HH:MM"
  durationMinutes: number;
  repeatDays: boolean[]; // [Sen, Sel, Rab, Kam, Jum, Sab, Min]
  reminderEnabled: boolean;
  alarmSound: string;
  hapticEnabled: boolean;
  subtasks: Subtask[];
}

export interface RoutineWithStatus extends Routine {
  completed: boolean;
  subtasks: Subtask[];
}

export interface DailyProgressRecord {
  completedRoutineIds: string[];
  completedSubtasks: Record<string, string[]>; // routineId -> completed subtask ids
  totalScheduled?: number;
  completedCountSnapshot?: number;
  completedRoutineTitles?: Record<string, string>;
}

export type DailyHistoryMap = Record<string, DailyProgressRecord>; // key: "YYYY-MM-DD"

export type TemplateCategory = 'kuliah' | 'olahraga' | 'weekend' | 'custom';

export interface TemplateStep {
  title: string;
  category: RoutineCategory;
  durationMinutes: number;
  icon: string;
  startTime: string;
  subtasks?: string[];
}

export interface MorningTemplate {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: TemplateCategory;
  badgeLabel: string;
  secondaryTag: string;
  icon: string;
  totalDurationMinutes: number;
  targetReadyTime: string;
  steps: TemplateStep[];
  isCustom?: boolean;
  customCategoryLabel?: string;
}

export interface UserProfile {
  name: string;
  bio: string;
  memberSince: string;
  targetDepartureTime: string; // "HH:MM"
  alarmSound: string;
  dailyReminderEnabled: boolean;
  hapticEnabled: boolean;
  theme: 'ice-white' | 'slate-navy';
  lastBackupTime: string;
  avatarDataUrl?: string | null;
}

export interface WeekDayInfo {
  iso: string; // "YYYY-MM-DD"
  key: DayOfWeekKey;
  dayOfWeekIndex: number; // 0 = Sen .. 6 = Min
  dateNumber: number;
  fullDateLabel: string;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
}

export interface CalendarCell {
  iso: string;
  day: number;
  dayOfWeekIndex: number;
  isOutside: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export type AppTab = 'rutinitas' | 'template' | 'tren' | 'profil';

export type ActiveOverlay =
  | { type: 'none' }
  | { type: 'active-session'; routineId: string }
  | { type: 'add-routine' }
  | { type: 'edit-routine'; routineId: string };
