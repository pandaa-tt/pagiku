import { CalendarCell, DayOfWeekKey, WeekDayInfo } from '../types/pagiku';

const DAY_KEYS: DayOfWeekKey[] = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const FULL_DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getTodayISO(now: Date = new Date()): string {
  return formatISODate(now);
}

export function getDayOfWeekIndex(date: Date): number {
  // JS getDay(): 0=Sun..6=Sat -> 0=Mon..6=Sun
  return (date.getDay() + 6) % 7;
}

export function formatTimeHHMM(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function formatFullDateLabel(date: Date): string {
  const dow = getDayOfWeekIndex(date);
  return `${FULL_DAY_NAMES[dow]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatShortDateLabel(date: Date): string {
  return `${date.getDate()} ${SHORT_MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return `${MONTH_NAMES[monthIndex]} ${year}`;
}

export function formatMemberSince(date: Date): string {
  return `${SHORT_MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function addDaysISO(iso: string, deltaDays: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + deltaDays);
  return formatISODate(d);
}

export function getMondayOfWeekISO(iso: string): string {
  const d = parseISODate(iso);
  const dow = getDayOfWeekIndex(d);
  d.setDate(d.getDate() - dow);
  return formatISODate(d);
}

export function getWeekDates(anchorISO: string, todayISO: string): WeekDayInfo[] {
  const mondayISO = getMondayOfWeekISO(anchorISO);
  const monday = parseISODate(mondayISO);

  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const iso = formatISODate(d);
    return {
      iso,
      key: DAY_KEYS[idx],
      dayOfWeekIndex: idx,
      dateNumber: d.getDate(),
      fullDateLabel: formatFullDateLabel(d),
      isToday: iso === todayISO,
      isPast: iso < todayISO,
      isFuture: iso > todayISO,
    };
  });
}

export function getMonthCalendarGrid(
  year: number,
  monthIndex: number,
  todayISO: string
): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = getDayOfWeekIndex(firstDay); // 0=Mon..6=Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const cells: CalendarCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const d = new Date(year, monthIndex, 1 - startOffset + i);
    const iso = formatISODate(d);
    const isOutside = d.getMonth() !== monthIndex;
    cells.push({
      iso,
      day: d.getDate(),
      dayOfWeekIndex: getDayOfWeekIndex(d),
      isOutside,
      isToday: iso === todayISO,
      isFuture: iso > todayISO,
    });
  }

  return cells;
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

export function formatMinutesDelta(targetHHMM: string, now: Date): {
  diffMinutes: number;
  label: string;
  isPast: boolean;
} {
  const targetMins = parseTimeToMinutes(targetHHMM);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const diff = targetMins - nowMins;

  if (diff === 0) {
    return { diffMinutes: 0, label: 'Sekarang', isPast: false };
  }
  if (diff < 0) {
    const abs = Math.abs(diff);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    const text = h > 0 ? `Lewat ${h}j ${m}m` : `Lewat ${m} mnt`;
    return { diffMinutes: diff, label: text, isPast: true };
  }
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  const text = h > 0 ? (m > 0 ? `${h}j ${m}m lagi` : `${h} jam lagi`) : `${m} mnt lagi`;
  return { diffMinutes: diff, label: text, isPast: false };
}
