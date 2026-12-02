import { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  Smartphone,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import { ALARM_SOUNDS, CATEGORY_OPTIONS } from '../data/initialData';
import { RoutineCategory, Subtask } from '../types/pagiku';
import { playGentleChime } from '../utils/audio';
import { AppIcon } from './AppIcon';
import { UserAvatar } from './UserAvatar';

interface RoutineFormViewProps {
  routineId?: string;
}

const DAY_LABELS = ['S', 'S', 'R', 'K', 'J', 'S', 'M'];
const DURATION_PRESETS = [10, 15, 25, 45];

export function RoutineFormView({ routineId }: RoutineFormViewProps) {
  const { routines, profile, addRoutine, updateRoutine, deleteRoutine, setOverlay } =
    usePagiku();
  const existing = routineId ? routines.find((r) => r.id === routineId) : undefined;

  const [title, setTitle] = useState(existing?.title || '');
  const [category, setCategory] = useState<RoutineCategory>(existing?.category || 'Kuliah');
  const [initHour, initMinute] = (existing?.startTime || '06:45').split(':').map(Number);
  const [hour, setHour] = useState(Number.isFinite(initHour) ? initHour : 6);
  const [minute, setMinute] = useState(Number.isFinite(initMinute) ? initMinute : 45);
  const [duration, setDuration] = useState(existing?.durationMinutes || 15);
  const [repeatDays, setRepeatDays] = useState<boolean[]>(
    existing?.repeatDays || [true, true, true, true, true, false, false]
  );
  const [reminderEnabled, setReminderEnabled] = useState(
    existing ? existing.reminderEnabled : true
  );
  const [alarmSound, setAlarmSound] = useState(existing?.alarmSound || profile.alarmSound);
  const [hapticEnabled, setHapticEnabled] = useState(
    existing ? existing.hapticEnabled : true
  );
  const [subtasks, setSubtasks] = useState<Subtask[]>(existing?.subtasks || []);
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const formattedTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  const adjustTime = (type: 'hour' | 'minute', delta: number) => {
    if (type === 'hour') {
      setHour((h) => (h + delta + 24) % 24);
    } else {
      setMinute((m) => (m + delta + 60) % 60);
    }
  };

  const toggleDay = (idx: number) => {
    setRepeatDays((prev) => prev.map((v, i) => (i === idx ? !v : v)));
    if (errorMsg) setErrorMsg(null);
  };

  const selectEveryDay = () => {
    setRepeatDays([true, true, true, true, true, true, true]);
    if (errorMsg) setErrorMsg(null);
  };

  const selectWeekdaysOnly = () => {
    setRepeatDays([true, true, true, true, true, false, false]);
    if (errorMsg) setErrorMsg(null);
  };

  const handleAddSubtask = () => {
    const clean = newSubtaskText.trim();
    if (!clean) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `sub-${Date.now()}`, title: clean, completed: false },
    ]);
    setNewSubtaskText('');
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setErrorMsg('Nama rutinitas wajib diisi.');
      return;
    }
    if (!repeatDays.some(Boolean)) {
      setErrorMsg('Pilih minimal satu hari aktif.');
      return;
    }

    if (existing) {
      updateRoutine(existing.id, {
        title: cleanTitle,
        category,
        startTime: formattedTime,
        durationMinutes: duration,
        repeatDays,
        reminderEnabled,
        alarmSound,
        hapticEnabled,
        subtasks,
      });
    } else {
      addRoutine({
        title: cleanTitle,
        category,
        startTime: formattedTime,
        durationMinutes: duration,
        repeatDays,
        reminderEnabled,
        alarmSound,
        hapticEnabled,
        subtasks,
      });
    }
    setOverlay({ type: 'none' });
  };

  const handleDelete = () => {
    if (!existing) return;
    deleteRoutine(existing.id);
    setOverlay({ type: 'none' });
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#D5E6FF] via-[#EAF3FF] to-[#F5F9FF] dark:from-[#0b1322] dark:via-[#111c30] dark:to-[#162238] text-on-surface dark:text-slate-100 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 w-full z-40 pt-safe bg-surface/90 dark:bg-slate-900/95 backdrop-blur-md border-b border-primary-fixed/40 dark:border-slate-800">
        <div className="max-w-4xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between">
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
              {existing ? 'Ubah Rutinitas' : 'Tambah Rutinitas'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {existing && (
              <button
                type="button"
                aria-label="Hapus rutinitas"
                onClick={handleDelete}
                className="w-10 h-10 rounded-full text-error hover:bg-error-container/40 flex items-center justify-center cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <UserAvatar
              name={profile.name}
              className="w-8 h-8 rounded-full ring-2 ring-[#6ca8f9]/40"
            />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-5 pb-12">
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Routine Name */}
            <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs flex flex-col gap-2">
              <label
                htmlFor="routine-name"
                className="font-display text-[15px] font-semibold text-on-surface dark:text-white"
              >
                Nama Rutinitas
              </label>
              <input
                id="routine-name"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Contoh: Baca Catatan Kuliah"
                className="w-full h-12 px-4 bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-[15px] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]/50 transition-all"
              />
              {errorMsg && <p className="text-xs text-error font-medium">{errorMsg}</p>}
            </div>

            {/* 2. Category Grid */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs flex flex-col gap-3">
              <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                Kategori
              </span>
              <div className="grid grid-cols-3 gap-2">
                {CATEGORY_OPTIONS.map((cat) => {
                  const selected = category === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setCategory(cat.name)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl transition-all active:scale-95 cursor-pointer min-h-[72px] ${
                        selected
                          ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950'
                          : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 hover:bg-surface-container dark:hover:bg-slate-700'
                      }`}
                    >
                      <AppIcon name={cat.icon} className="w-5 h-5 mb-1" />
                      <span className={`text-[12px] ${selected ? 'font-bold' : 'font-medium'}`}>
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Start Time Stepper */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                  Waktu Mulai
                </span>
                <span className="text-[12px] text-secondary dark:text-sky-300 font-semibold tabular-nums">
                  {formattedTime} WIB
                </span>
              </div>

              <div className="bg-surface-container-low dark:bg-slate-800 rounded-xl p-4 flex items-center justify-around">
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    aria-label="Tambah jam"
                    onClick={() => adjustTime('hour', 1)}
                    className="w-10 h-10 rounded-full bg-surface-container dark:bg-slate-700 flex items-center justify-center text-on-surface dark:text-white active:scale-90 hover:bg-[#0e5fab] hover:text-white transition-all cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <span className="font-display text-[34px] leading-tight text-on-surface dark:text-white font-extrabold tabular-nums select-none">
                    {String(hour).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    aria-label="Kurangi jam"
                    onClick={() => adjustTime('hour', -1)}
                    className="w-10 h-10 rounded-full bg-surface-container dark:bg-slate-700 flex items-center justify-center text-on-surface dark:text-white active:scale-90 hover:bg-[#0e5fab] hover:text-white transition-all cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="font-display text-[34px] text-[#0e5fab] dark:text-[#6ca8f9]">:</div>

                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    aria-label="Tambah menit"
                    onClick={() => adjustTime('minute', 5)}
                    className="w-10 h-10 rounded-full bg-surface-container dark:bg-slate-700 flex items-center justify-center text-on-surface dark:text-white active:scale-90 hover:bg-[#0e5fab] hover:text-white transition-all cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <span className="font-display text-[34px] leading-tight text-on-surface dark:text-white font-extrabold tabular-nums select-none">
                    {String(minute).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    aria-label="Kurangi menit"
                    onClick={() => adjustTime('minute', -5)}
                    className="w-10 h-10 rounded-full bg-surface-container dark:bg-slate-700 flex items-center justify-center text-on-surface dark:text-white active:scale-90 hover:bg-[#0e5fab] hover:text-white transition-all cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* 4. Duration Estimator */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                  Durasi
                </span>
                <span className="font-display text-[15px] text-[#0e5fab] dark:text-[#6ca8f9] font-bold tabular-nums">
                  {duration} mnt
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {DURATION_PRESETS.map((val) => {
                  const selected = duration === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDuration(val)}
                      className={`py-2.5 px-1 rounded-xl text-center text-[13px] active:scale-95 transition-all cursor-pointer whitespace-nowrap min-h-[42px] ${
                        selected
                          ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-bold'
                          : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200'
                      }`}
                    >
                      {val}m
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 flex flex-col gap-1">
                <input
                  type="range"
                  min={5}
                  max={60}
                  step={5}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  aria-label="Slider durasi menit"
                  className="w-full h-2 bg-surface-container-low dark:bg-slate-800 rounded-lg cursor-pointer accent-[#0e5fab]"
                />
                <div className="flex justify-between text-[11px] text-on-surface-variant dark:text-slate-400 px-1 tabular-nums">
                  <span>5m</span>
                  <span>30m</span>
                  <span>60m</span>
                </div>
              </div>
            </div>

            {/* 5. Repeat Days */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                  Hari Aktif
                </span>
                <div className="flex items-center gap-3 text-[12px]">
                  <button
                    type="button"
                    onClick={selectEveryDay}
                    className="text-secondary dark:text-sky-300 font-medium hover:underline cursor-pointer"
                  >
                    Setiap Hari
                  </button>
                  <button
                    type="button"
                    onClick={selectWeekdaysOnly}
                    className="text-[#0e5fab] dark:text-[#6ca8f9] font-semibold hover:underline cursor-pointer"
                  >
                    Sen-Jum
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center gap-1.5 py-2">
                {DAY_LABELS.map((label, idx) => {
                  const active = repeatDays[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`w-10 h-10 rounded-full text-[13px] font-bold flex items-center justify-center transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950'
                          : 'bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 hover:bg-surface-container dark:hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. Reminder & Alarm */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-[#0e5fab] dark:text-[#6ca8f9]" />
                  <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                    Pengingat
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reminderEnabled}
                  onClick={() => setReminderEnabled((v) => !v)}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer ${
                    reminderEnabled
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9]'
                      : 'bg-surface-variant dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 bg-white rounded-full shadow-sm transition-transform ${
                      reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 flex items-center">
                  <select
                    value={alarmSound}
                    onChange={(e) => setAlarmSound(e.target.value)}
                    aria-label="Nada alarm"
                    className="w-full h-11 px-3.5 pr-9 bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-[14px] rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]/40"
                  >
                    {ALARM_SOUNDS.map((sound) => (
                      <option key={sound} value={sound}>
                        {sound}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 absolute right-3 text-on-surface-variant dark:text-slate-400 pointer-events-none" />
                </div>
                <button
                  type="button"
                  aria-label="Putar nada"
                  onClick={() => playGentleChime(alarmSound)}
                  className="w-11 h-11 rounded-xl bg-surface-container-low dark:bg-slate-800 text-[#0e5fab] dark:text-[#6ca8f9] flex items-center justify-center hover:bg-surface-container cursor-pointer shrink-0"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-secondary dark:text-sky-300" />
                  <span className="text-[14px] text-on-surface dark:text-white font-medium">
                    Getaran
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hapticEnabled}
                  onClick={() => setHapticEnabled((v) => !v)}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer ${
                    hapticEnabled
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9]'
                      : 'bg-surface-variant dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 bg-white rounded-full shadow-sm transition-transform ${
                      hapticEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* 7. Sub-tasks */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-xs flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                  Daftar Langkah
                </span>
                <span className="text-[12px] text-on-surface-variant dark:text-slate-400 tabular-nums">
                  {subtasks.length} item
                </span>
              </div>

              {subtasks.length > 0 && (
                <div className="flex flex-col gap-2">
                  {subtasks.map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between p-2.5 bg-surface-container-low dark:bg-slate-800 rounded-xl"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-tertiary dark:text-emerald-400 shrink-0" />
                        <span className="text-[13px] text-on-surface dark:text-slate-200 truncate">
                          {st.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label={`Hapus ${st.title}`}
                        onClick={() => handleRemoveSubtask(st.id)}
                        className="w-8 h-8 flex items-center justify-center text-outline hover:text-error transition-colors rounded-full cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newSubtaskText}
                  onChange={(e) => setNewSubtaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSubtask();
                    }
                  }}
                  placeholder="Tambah langkah..."
                  className="flex-1 h-11 px-3.5 bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-[14px] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]/40"
                />
                <button
                  type="button"
                  onClick={handleAddSubtask}
                  aria-label="Tambah langkah"
                  className="h-11 px-3.5 bg-secondary-container dark:bg-sky-900/60 text-on-secondary-container dark:text-sky-200 text-[13px] font-semibold rounded-xl flex items-center gap-1 active:scale-95 transition-transform cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2 max-w-md sm:ml-auto w-full">
            <button
              type="button"
              onClick={() => setOverlay({ type: 'none' })}
              className="h-12 sm:flex-1 bg-white dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 font-semibold rounded-2xl hover:bg-surface-container transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-12 sm:flex-[1.5] bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-display font-bold text-[15px] rounded-2xl shadow-md flex items-center justify-center gap-2 active:scale-[0.98] transition-all hover:opacity-95 cursor-pointer"
            >
              <Check className="w-5 h-5" />
              <span>Simpan</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
