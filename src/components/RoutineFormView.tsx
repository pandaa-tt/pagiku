import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  Pencil,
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
import { ReactSelect } from './ReactSelect';
import { ReactTimeStepper } from './ReactTimePicker';
import { UserAvatar } from './UserAvatar';

interface RoutineFormViewProps {
  routineId?: string;
}

const DAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const DURATION_PRESETS = [10, 15, 25, 45];

export function RoutineFormView({ routineId }: RoutineFormViewProps) {
  const { routines, profile, addRoutine, updateRoutine, deleteRoutine, setOverlay } =
    usePagiku();
  const existing = routineId ? routines.find((r) => r.id === routineId) : undefined;

  const defaultCat: RoutineCategory = existing?.category || 'Kuliah';
  const [title, setTitle] = useState(existing?.title || '');
  const [category, setCategory] = useState<RoutineCategory>(defaultCat);
  const [startTime, setStartTime] = useState(existing?.startTime || '06:45');
  const [duration, setDuration] = useState(existing?.durationMinutes ?? 15);
  const [repeatDays, setRepeatDays] = useState<boolean[]>(() => {
    if (existing?.repeatDays) {
      return defaultCat === 'Kuliah'
        ? [
            existing.repeatDays[0],
            existing.repeatDays[1],
            existing.repeatDays[2],
            existing.repeatDays[3],
            existing.repeatDays[4],
            false,
            false,
          ]
        : existing.repeatDays;
    }
    return defaultCat === 'Kuliah'
      ? [true, true, true, true, true, false, false]
      : [true, true, true, true, true, true, true];
  });
  const [reminderEnabled, setReminderEnabled] = useState(
    existing ? existing.reminderEnabled : true
  );
  const [alarmSound, setAlarmSound] = useState(existing?.alarmSound || profile.alarmSound);
  const [hapticEnabled, setHapticEnabled] = useState(
    existing ? existing.hapticEnabled : true
  );
  const [subtasks, setSubtasks] = useState<Subtask[]>(existing?.subtasks || []);
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const formattedTime = startTime;
  const isKuliah = category === 'Kuliah';

  const handleSelectCategory = (nextCat: RoutineCategory) => {
    setCategory(nextCat);
    if (nextCat === 'Kuliah') {
      setRepeatDays((prev) => {
        const weekdaysOnly = [prev[0], prev[1], prev[2], prev[3], prev[4], false, false];
        return weekdaysOnly.some(Boolean)
          ? weekdaysOnly
          : [true, true, true, true, true, false, false];
      });
    }
    if (errorMsg) setErrorMsg(null);
  };

  const toggleDay = (idx: number) => {
    if (isKuliah && idx >= 5) return;
    setRepeatDays((prev) => prev.map((v, i) => (i === idx ? !v : v)));
    if (errorMsg) setErrorMsg(null);
  };

  const selectEveryDay = () => {
    if (isKuliah) return;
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

  const handleUpdateSubtask = (id: string, nextTitle: string) => {
    setSubtasks((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title: nextTitle } : s))
    );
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

    const pendingTyped = newSubtaskText.trim();
    const combinedSubtasks = pendingTyped
      ? [
          ...subtasks,
          { id: `sub-${Date.now()}`, title: pendingTyped, completed: false },
        ]
      : subtasks;

    const cleanedSubtasks = combinedSubtasks
      .map((s) => ({ ...s, title: s.title.trim() }))
      .filter((s) => s.title.length > 0);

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
        subtasks: cleanedSubtasks,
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
        subtasks: cleanedSubtasks,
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
        <div className="max-w-4xl mx-auto h-14 px-3.5 sm:px-6 flex items-center justify-between">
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
                onClick={() => setConfirmDeleteOpen(true)}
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

      <main className="flex-1 w-full max-w-4xl mx-auto px-3.5 sm:px-6 py-4 sm:py-5 pb-12">
        <form onSubmit={handleSave} noValidate className="flex flex-col gap-3.5 sm:gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {/* 1. Routine Name */}
            <div className="md:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-2">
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
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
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
                      onClick={() => handleSelectCategory(cat.name)}
                      className={`flex flex-col items-center justify-center p-2.5 sm:p-3 rounded-xl transition-all duration-300 ease-spring active:scale-95 cursor-pointer min-h-[70px] ${
                        selected
                          ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 scale-[1.03] shadow-sm'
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
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                  Waktu Mulai
                </span>
                <span className="text-[13px] text-[#0e5fab] dark:text-[#6ca8f9] font-bold tabular-nums">
                  {formattedTime} WIB
                </span>
              </div>

              <ReactTimeStepper value={startTime} onChange={setStartTime} />
              <span className="text-[11px] text-on-surface-variant dark:text-slate-400 text-center">
                Ketuk angka jam atau menit untuk mengetik langsung
              </span>
            </div>

            {/* 4. Duration Estimator */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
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
                      className={`py-2.5 px-1 rounded-xl text-center text-[13px] active:scale-95 transition-all duration-300 ease-spring cursor-pointer whitespace-nowrap min-h-[42px] ${
                        selected
                          ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-bold scale-[1.03] shadow-sm'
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
                  min={0}
                  max={60}
                  step={1}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  aria-label="Slider durasi menit"
                  className="w-full h-2 bg-surface-container-low dark:bg-slate-800 rounded-lg cursor-pointer accent-[#0e5fab]"
                />
                <div className="flex justify-between text-[11px] text-on-surface-variant dark:text-slate-400 px-1 tabular-nums">
                  <span>0m</span>
                  <span>30m</span>
                  <span>60m</span>
                </div>
              </div>
            </div>

            {/* 5. Repeat Days */}
            {(() => {
              const isEveryDay = repeatDays.every(Boolean);
              const isWeekdaysOnly =
                repeatDays.slice(0, 5).every(Boolean) && !repeatDays[5] && !repeatDays[6];

              return (
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                      Hari Aktif
                    </span>

                    <div className="relative grid grid-cols-2 p-1 rounded-xl bg-surface-container-low dark:bg-slate-800 min-w-[172px]">
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-[#0e5fab] dark:bg-[#6ca8f9] shadow-sm transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                          isEveryDay
                            ? 'translate-x-0 opacity-100 scale-100'
                            : isWeekdaysOnly
                            ? 'translate-x-full opacity-100 scale-100'
                            : 'opacity-0 scale-90'
                        }`}
                      />
                      <button
                        type="button"
                        disabled={isKuliah}
                        onClick={selectEveryDay}
                        className={`relative z-10 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors duration-200 whitespace-nowrap ${
                          isKuliah
                            ? 'text-outline/50 dark:text-slate-500 cursor-not-allowed opacity-50'
                            : isEveryDay
                            ? 'text-white dark:text-slate-950 cursor-pointer active:scale-95'
                            : 'text-on-surface-variant dark:text-slate-300 hover:text-on-surface dark:hover:text-white cursor-pointer active:scale-95'
                        }`}
                      >
                        <Check
                          className={`w-3 h-3 transition-all duration-200 ${
                            isEveryDay ? 'scale-100 opacity-100' : 'scale-0 opacity-0 w-0'
                          }`}
                          strokeWidth={2.8}
                        />
                        <span>Setiap Hari</span>
                      </button>
                      <button
                        type="button"
                        onClick={selectWeekdaysOnly}
                        className={`relative z-10 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors duration-200 cursor-pointer active:scale-95 whitespace-nowrap ${
                          isWeekdaysOnly
                            ? 'text-white dark:text-slate-950'
                            : 'text-on-surface-variant dark:text-slate-300 hover:text-on-surface dark:hover:text-white'
                        }`}
                      >
                        <Check
                          className={`w-3 h-3 transition-all duration-200 ${
                            isWeekdaysOnly ? 'scale-100 opacity-100' : 'scale-0 opacity-0 w-0'
                          }`}
                          strokeWidth={2.8}
                        />
                        <span>Sen-Jum</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 py-1">
                    {DAY_LABELS.map((label, idx) => {
                      const active = repeatDays[idx];
                      const dayLocked = isKuliah && idx >= 5;
                      return (
                        <button
                          key={label}
                          type="button"
                          disabled={dayLocked}
                          onClick={() => toggleDay(idx)}
                          className={`h-11 rounded-xl text-[12px] font-bold flex items-center justify-center transition-all duration-300 ease-spring ${
                            dayLocked
                              ? 'bg-surface-container-low/60 dark:bg-slate-800/40 text-outline/40 dark:text-slate-600 cursor-not-allowed opacity-60'
                              : active
                              ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 shadow-xs scale-[1.02] active:scale-90 cursor-pointer'
                              : 'bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 hover:bg-surface-container dark:hover:bg-slate-700 active:scale-90 cursor-pointer'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  {isKuliah && (
                    <p className="text-[11px] font-medium text-secondary dark:text-sky-300">
                      Kategori Kuliah otomatis nonaktif pada Sabtu &amp; Minggu.
                    </p>
                  )}
                </div>
              );
            })()}

            {/* 6. Reminder & Alarm */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <Bell
                    className={`w-5 h-5 transition-colors ${
                      reminderEnabled
                        ? 'text-[#0e5fab] dark:text-[#6ca8f9]'
                        : 'text-outline dark:text-slate-500'
                    }`}
                  />
                  <div className="flex flex-col">
                    <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                      Pengingat
                    </span>
                    {reminderEnabled && !profile.dailyReminderEnabled && (
                      <span className="text-[11px] text-on-surface-variant dark:text-slate-400">
                        Pengingat harian nonaktif di Profil
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label="Aktifkan pengingat"
                  aria-checked={reminderEnabled}
                  onClick={() => setReminderEnabled((v) => !v)}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    reminderEnabled
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9]'
                      : 'bg-surface-variant dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 bg-white rounded-full shadow-sm transition-transform duration-300 ease-spring ${
                      reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div
                className={`flex items-center gap-2 transition-opacity duration-200 ${
                  reminderEnabled ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <ReactSelect
                    value={alarmSound}
                    options={ALARM_SOUNDS.map((sound) => ({
                      value: sound,
                      label: sound,
                    }))}
                    onChange={(nextSound) => {
                      setAlarmSound(nextSound);
                      playGentleChime(nextSound);
                    }}
                    ariaLabel="Nada alarm"
                    disabled={!reminderEnabled}
                    presentation="dropdown"
                  />
                </div>
                <button
                  type="button"
                  aria-label="Putar nada"
                  disabled={!reminderEnabled}
                  onClick={() => playGentleChime(alarmSound)}
                  className={`w-11 h-11 rounded-xl bg-surface-container-low dark:bg-slate-800 flex items-center justify-center shrink-0 transition-colors ${
                    reminderEnabled
                      ? 'text-[#0e5fab] dark:text-[#6ca8f9] hover:bg-surface-container cursor-pointer'
                      : 'text-outline/60 dark:text-slate-500 cursor-default'
                  }`}
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>

              <div
                className={`flex items-center justify-between pt-1 transition-opacity duration-200 ${
                  reminderEnabled ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-secondary dark:text-sky-300" />
                  <span className="text-[14px] text-on-surface dark:text-white font-medium">
                    Getaran
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label="Aktifkan getaran"
                  aria-checked={hapticEnabled}
                  disabled={!reminderEnabled}
                  onClick={() => setHapticEnabled((v) => !v)}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors shrink-0 ${
                    !reminderEnabled ? 'cursor-default' : 'cursor-pointer'
                  } ${
                    hapticEnabled && reminderEnabled
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9]'
                      : 'bg-surface-variant dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 bg-white rounded-full shadow-sm transition-transform duration-300 ease-spring ${
                      hapticEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* 7. Sub-tasks */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-display text-[15px] font-semibold text-on-surface dark:text-white">
                  Daftar Langkah
                </span>
                <span className="text-[12px] text-on-surface-variant dark:text-slate-400 tabular-nums">
                  {subtasks.length} item
                </span>
              </div>

              {subtasks.length > 0 && (
                <div className="max-h-52 overflow-y-auto pr-1 flex flex-col gap-2">
                  {subtasks.map((st, idx) => {
                    const isEditing = editingSubtaskId === st.id;
                    return (
                      <div
                        key={st.id}
                        className={`flex items-center gap-1.5 p-2 rounded-xl animate-view-pop transition-all ${
                          isEditing
                            ? 'bg-white dark:bg-slate-900 ring-2 ring-[#6ca8f9]/60 shadow-xs'
                            : 'bg-surface-container-low dark:bg-slate-800'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 text-tertiary dark:text-emerald-400 shrink-0 ml-1" />
                        {isEditing ? (
                          <input
                            type="text"
                            autoFocus
                            aria-label={`Edit langkah ${idx + 1}`}
                            value={st.title}
                            onChange={(e) => handleUpdateSubtask(st.id, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                setEditingSubtaskId(null);
                              }
                            }}
                            placeholder="Nama langkah..."
                            className="flex-1 min-w-0 bg-surface-container-low dark:bg-slate-800 px-2 py-1 text-[13px] text-on-surface dark:text-slate-100 rounded-lg focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEditingSubtaskId(st.id)}
                            className="flex-1 min-w-0 px-1.5 py-1 text-left text-[13px] text-on-surface dark:text-slate-200 truncate cursor-pointer hover:text-[#0e5fab] dark:hover:text-[#6ca8f9]"
                          >
                            {st.title || 'Langkah tanpa nama'}
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={isEditing ? 'Selesai ubah langkah' : `Ubah ${st.title || 'langkah'}`}
                          onClick={() =>
                            setEditingSubtaskId(isEditing ? null : st.id)
                          }
                          className={`w-9 h-9 flex items-center justify-center rounded-full cursor-pointer shrink-0 transition-colors ${
                            isEditing
                              ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950'
                              : 'text-secondary dark:text-sky-300 hover:bg-white dark:hover:bg-slate-700'
                          }`}
                        >
                          {isEditing ? (
                            <Check className="w-4 h-4" strokeWidth={2.5} />
                          ) : (
                            <Pencil className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${st.title || 'langkah'}`}
                          onClick={() => {
                            if (isEditing) setEditingSubtaskId(null);
                            handleRemoveSubtask(st.id);
                          }}
                          className="w-9 h-9 flex items-center justify-center text-outline hover:text-error hover:bg-error-container/40 transition-colors rounded-full cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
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
          <div className="grid grid-cols-2 sm:flex sm:flex-row gap-3 pt-2 w-full sm:max-w-md sm:ml-auto">
            <button
              type="button"
              onClick={() => setOverlay({ type: 'none' })}
              className="h-12 sm:flex-1 bg-white dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 font-semibold rounded-2xl hover:bg-surface-container active:scale-95 transition-all cursor-pointer"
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

      {confirmDeleteOpen &&
        existing &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirmDeleteOpen(false);
            }}
          >
            <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 animate-modal-pop">
              <div className="flex flex-col gap-1">
                <h3 className="font-display font-bold text-lg text-on-surface dark:text-white">
                  Hapus “{existing.title}”?
                </h3>
                <p className="text-sm text-on-surface-variant dark:text-slate-300">
                  Rutinitas dan riwayat centang hari ini akan dihapus.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 font-semibold active:scale-95 transition-transform cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteOpen(false);
                    handleDelete();
                  }}
                  className="h-12 rounded-2xl bg-error text-white font-semibold active:scale-95 transition-transform cursor-pointer"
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
