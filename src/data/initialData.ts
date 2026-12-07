import morningDeskImg from '../assets/images/morning-desk.jpg';
import morningSunriseImg from '../assets/images/morning-sunrise.jpg';
import {
  DailyHistoryMap,
  MorningTemplate,
  Routine,
  RoutineCategory,
  UserProfile,
} from '../types/pagiku';
import { formatMemberSince, getTodayISO } from '../utils/date';

export const MORNING_DESK_IMG = morningDeskImg;
export const MORNING_SUNRISE_IMG = morningSunriseImg;

export const ALARM_SOUNDS = [
  'Melodi Pagi',
  'Lonceng Lembut',
  'Kicau Pagi',
  'Nada Energik',
];

export const CATEGORY_OPTIONS: {
  name: RoutineCategory;
  icon: string;
}[] = [
  { name: 'Ibadah', icon: 'self_improvement' },
  { name: 'Kebersihan', icon: 'shower' },
  { name: 'Sarapan', icon: 'restaurant' },
  { name: 'Kuliah', icon: 'menu_book' },
  { name: 'Olahraga', icon: 'fitness_center' },
  { name: 'Lainnya', icon: 'spa' },
];

export function createDefaultUserProfile(now: Date = new Date()): UserProfile {
  return {
    name: 'Julianto',
    bio: 'Teknik Informatika · Semester 6',
    memberSince: formatMemberSince(now),
    targetDepartureTime: '07:30',
    alarmSound: 'Melodi Pagi',
    dailyReminderEnabled: true,
    hapticEnabled: true,
    theme: 'ice-white',
    lastBackupTime: 'Belum dicadangkan',
  };
}

export const DEFAULT_ROUTINES: Routine[] = [
  {
    id: 'routine-1',
    title: 'Ibadah Subuh',
    category: 'Ibadah',
    startTime: '04:45',
    durationMinutes: 20,
    repeatDays: [true, true, true, true, true, true, true],
    reminderEnabled: true,
    alarmSound: 'Melodi Pagi',
    hapticEnabled: true,
    subtasks: [],
  },
  {
    id: 'routine-2',
    title: 'Mandi Pagi',
    category: 'Kebersihan',
    startTime: '05:15',
    durationMinutes: 25,
    repeatDays: [true, true, true, true, true, true, false],
    reminderEnabled: true,
    alarmSound: 'Melodi Pagi',
    hapticEnabled: true,
    subtasks: [],
  },
  {
    id: 'routine-3',
    title: 'Sarapan & Teh Hangat',
    category: 'Sarapan',
    startTime: '05:45',
    durationMinutes: 30,
    repeatDays: [true, true, true, true, true, false, false],
    reminderEnabled: true,
    alarmSound: 'Kicau Pagi',
    hapticEnabled: false,
    subtasks: [],
  },
  {
    id: 'routine-4',
    title: 'Peregangan Ringan',
    category: 'Olahraga',
    startTime: '06:20',
    durationMinutes: 15,
    repeatDays: [true, true, true, true, true, true, false],
    reminderEnabled: true,
    alarmSound: 'Melodi Pagi',
    hapticEnabled: true,
    subtasks: [
      { id: 'sub-4a', title: 'Peregangan bahu 5 mnt', completed: false },
      { id: 'sub-4b', title: 'Minum air putih', completed: false },
    ],
  },
  {
    id: 'routine-5',
    title: 'Siapkan Tas Kuliah',
    category: 'Kuliah',
    startTime: '06:45',
    durationMinutes: 15,
    repeatDays: [true, true, true, true, true, false, false],
    reminderEnabled: true,
    alarmSound: 'Nada Energik',
    hapticEnabled: true,
    subtasks: [
      { id: 'sub-5a', title: 'Laptop & charger', completed: false },
      { id: 'sub-5b', title: 'Botol minum', completed: false },
    ],
  },
];

export function createInitialHistory(now: Date = new Date()): DailyHistoryMap {
  const todayISO = getTodayISO(now);
  return {
    [todayISO]: {
      completedRoutineIds: [],
      completedSubtasks: {},
    },
  };
}

export const DEFAULT_TEMPLATES: MorningTemplate[] = [
  {
    id: 'tpl-kuliah-08',
    title: 'Kuliah Jam 08:00',
    subtitle: 'Senin – Jumat',
    description: 'Jadwal ringkas agar sempat sarapan sebelum kelas pagi.',
    category: 'kuliah',
    badgeLabel: 'Hari Kuliah',
    secondaryTag: 'Sen–Jum',
    icon: 'school',
    totalDurationMinutes: 50,
    targetReadyTime: '07:30 WIB',
    isCustom: false,
    steps: [
      { title: 'Ibadah Subuh', category: 'Ibadah', durationMinutes: 15, icon: 'self_improvement', startTime: '05:00' },
      { title: 'Mandi Pagi', category: 'Kebersihan', durationMinutes: 15, icon: 'shower', startTime: '05:20' },
      { title: 'Sarapan', category: 'Sarapan', durationMinutes: 15, icon: 'restaurant', startTime: '05:45' },
      {
        title: 'Siapkan Tas',
        category: 'Kuliah',
        durationMinutes: 5,
        icon: 'backpack',
        startTime: '06:45',
        subtasks: ['Laptop & charger', 'Botol minum'],
      },
    ],
  },
  {
    id: 'tpl-olahraga',
    title: 'Pagi & Olahraga',
    subtitle: 'Setiap Hari',
    description: 'Peregangan dan lari ringan sebelum beraktivitas.',
    category: 'olahraga',
    badgeLabel: 'Olahraga',
    secondaryTag: 'Setiap Hari',
    icon: 'directions_run',
    totalDurationMinutes: 65,
    targetReadyTime: '07:15 WIB',
    isCustom: false,
    steps: [
      { title: 'Peregangan', category: 'Olahraga', durationMinutes: 10, icon: 'self_improvement', startTime: '05:15' },
      { title: 'Jogging Ringan', category: 'Olahraga', durationMinutes: 20, icon: 'sprint', startTime: '05:30' },
      { title: 'Mandi Pagi', category: 'Kebersihan', durationMinutes: 15, icon: 'shower', startTime: '05:55' },
      { title: 'Sarapan Cepat', category: 'Sarapan', durationMinutes: 15, icon: 'blender', startTime: '06:15' },
      { title: 'Review Catatan', category: 'Lainnya', durationMinutes: 5, icon: 'menu_book', startTime: '06:40' },
    ],
  },
  {
    id: 'tpl-weekend',
    title: 'Akhir Pekan',
    subtitle: 'Sabtu & Minggu',
    description: 'Ritme santai tanpa target jam kuliah.',
    category: 'weekend',
    badgeLabel: 'Akhir Pekan',
    secondaryTag: 'Sab–Min',
    icon: 'coffee',
    totalDurationMinutes: 90,
    targetReadyTime: 'Fleksibel',
    isCustom: false,
    steps: [
      { title: 'Refleksi Pagi', category: 'Ibadah', durationMinutes: 15, icon: 'self_improvement', startTime: '06:30' },
      { title: 'Sarapan & Kopi', category: 'Sarapan', durationMinutes: 40, icon: 'skillet', startTime: '07:00' },
      { title: 'Baca Buku', category: 'Lainnya', durationMinutes: 35, icon: 'menu_book', startTime: '07:50' },
    ],
  },
];
