import { useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  CloudUpload,
  Download,
  Moon,
  Pencil,
  RotateCcw,
  Smartphone,
  Sun,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import { ALARM_SOUNDS } from '../data/initialData';
import { playGentleChime, triggerHaptic } from '../utils/audio';
import { UserAvatar } from './UserAvatar';

const PRESET_TIMES = ['07:00', '07:30', '08:00'];

export function ProfileView() {
  const {
    profile,
    streakDays,
    updateProfile,
    resetTodayProgress,
    triggerBackup,
    restoreBackup,
    exportScheduleICS,
    openWelcomePreview,
    showToast,
  } = usePagiku();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [emailDraft, setEmailDraft] = useState(profile.campusEmail);

  const [timeModalOpen, setTimeModalOpen] = useState(false);
  const [timeDraft, setTimeDraft] = useState(profile.targetDepartureTime);

  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: nameDraft.trim() || 'Julianto',
      bio: bioDraft.trim() || profile.bio,
      campusEmail: emailDraft.trim() || profile.campusEmail,
    });
    setEditProfileOpen(false);
    showToast('Profil disimpan');
  };

  const handleSaveTime = () => {
    updateProfile({ targetDepartureTime: timeDraft });
    setTimeModalOpen(false);
    showToast(`Target: ${timeDraft} WIB`);
  };

  const handleSelectTheme = (theme: 'ice-white' | 'slate-navy') => {
    updateProfile({ theme });
    showToast(theme === 'ice-white' ? 'Tema terang' : 'Tema gelap');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        restoreBackup(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleTestReminder = () => {
    playGentleChime(profile.alarmSound);
    triggerHaptic(profile.hapticEnabled);
    showToast(`Uji pengingat: ${profile.alarmSound}`);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12 flex flex-col gap-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Profile Column */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none flex flex-col items-center text-center">
            <UserAvatar
              name={profile.name}
              className="w-20 h-20 rounded-full ring-2 ring-primary-fixed dark:ring-slate-700 mb-3"
            />

            <div className="flex items-center justify-center gap-1.5 mb-1">
              <h2 className="font-display text-[20px] font-bold text-on-surface dark:text-white">
                {profile.name}
              </h2>
              <button
                type="button"
                aria-label="Edit profil"
                onClick={() => {
                  setNameDraft(profile.name);
                  setBioDraft(profile.bio);
                  setEmailDraft(profile.campusEmail);
                  setEditProfileOpen(true);
                }}
                className="w-8 h-8 rounded-full bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center hover:bg-surface-variant dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-[13px] text-on-surface-variant dark:text-slate-300 max-w-xs mb-2">
              {profile.bio}
            </p>

            <div className="flex items-center justify-center gap-2 text-[12px] text-secondary dark:text-sky-300 font-medium">
              <span>Sejak {profile.memberSince}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#0e5fab] dark:text-[#6ca8f9]">
                {streakDays} hari beruntun
              </span>
            </div>

            <button
              type="button"
              onClick={openWelcomePreview}
              className="mt-4 text-xs font-semibold text-[#0e5fab] dark:text-[#6ca8f9] hover:underline cursor-pointer"
            >
              Atur Ulang Awal
            </button>
          </div>

          {/* Tampilan & Tema */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-secondary dark:text-sky-300 px-1">
              Tema
            </span>
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 shadow-xs grid grid-cols-2 gap-3">
              {/* Ice White */}
              <button
                type="button"
                onClick={() => handleSelectTheme('ice-white')}
                className={`rounded-xl p-3 bg-surface-container-low flex items-center gap-2.5 cursor-pointer transition-all text-left min-h-[56px] ${
                  profile.theme === 'ice-white'
                    ? 'ring-2 ring-[#0e5fab]'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Sun className="w-5 h-5 text-[#0e5fab] shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold text-[#161c22]">Terang</span>
                  <span className="text-[11px] text-secondary">Ice White</span>
                </div>
              </button>

              {/* Slate Navy */}
              <button
                type="button"
                onClick={() => handleSelectTheme('slate-navy')}
                className={`rounded-xl p-3 bg-slate-800 flex items-center gap-2.5 cursor-pointer transition-all text-left min-h-[56px] ${
                  profile.theme === 'slate-navy'
                    ? 'ring-2 ring-[#6ca8f9]'
                    : 'opacity-80 hover:opacity-100'
                }`}
              >
                <Moon className="w-5 h-5 text-sky-300 shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold text-white">Gelap</span>
                  <span className="text-[11px] text-slate-300">Slate Navy</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Right Settings Column */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Preferensi Jadwal & Alarm */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-secondary dark:text-sky-300 px-1">
              Jadwal &amp; Pengingat
            </span>
            <div className="bg-white dark:bg-slate-900 rounded-2xl px-4 py-1 shadow-xs flex flex-col divide-y divide-surface-container dark:divide-slate-800">
              {/* Target Berangkat */}
              <button
                type="button"
                onClick={() => {
                  setTimeDraft(profile.targetDepartureTime);
                  setTimeModalOpen(true);
                }}
                className="flex items-center justify-between py-3.5 px-1 hover:bg-surface-container-low/50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer text-left min-h-[56px]"
              >
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-[#0e5fab] dark:text-[#6ca8f9] shrink-0" />
                  <span className="text-[14px] text-on-surface dark:text-white font-semibold">
                    Target Berangkat
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-display text-[15px] text-[#0e5fab] dark:text-[#6ca8f9] font-bold tabular-nums">
                    {profile.targetDepartureTime} WIB
                  </span>
                  <ChevronRight className="w-4 h-4 text-outline" />
                </div>
              </button>

              {/* Suara Alarm + Uji */}
              <div className="flex items-center justify-between py-3 px-1 gap-2 min-h-[56px]">
                <button
                  type="button"
                  onClick={() => setSoundModalOpen(true)}
                  className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                >
                  <Volume2 className="w-5 h-5 text-[#0e5fab] dark:text-[#6ca8f9] shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] text-on-surface dark:text-white font-semibold">
                      Suara Alarm
                    </span>
                    <span className="text-[12px] text-on-surface-variant dark:text-slate-400 truncate">
                      {profile.alarmSound}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleTestReminder}
                  className="px-3 py-1.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-[#0e5fab] dark:text-[#6ca8f9] text-[12px] font-semibold hover:bg-surface-container transition-colors cursor-pointer shrink-0"
                >
                  Uji
                </button>
              </div>

              {/* Pengingat Harian */}
              <div className="flex items-center justify-between py-3.5 px-1 min-h-[56px]">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-secondary dark:text-sky-300 shrink-0" />
                  <span className="text-[14px] text-on-surface dark:text-white font-semibold">
                    Pengingat Harian
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.dailyReminderEnabled}
                  onClick={() => {
                    const next = !profile.dailyReminderEnabled;
                    updateProfile({ dailyReminderEnabled: next });
                    showToast(next ? 'Pengingat aktif' : 'Pengingat nonaktif');
                  }}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors relative flex items-center cursor-pointer shrink-0 ${
                    profile.dailyReminderEnabled
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9]'
                      : 'bg-surface-variant dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`w-6 h-6 bg-white rounded-full shadow-sm transform transition-transform ${
                      profile.dailyReminderEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Getaran Haptic */}
              <div className="flex items-center justify-between py-3.5 px-1 min-h-[56px]">
                <div className="flex items-center gap-3">
                  <Smartphone className="w-5 h-5 text-on-surface-variant dark:text-slate-300 shrink-0" />
                  <span className="text-[14px] text-on-surface dark:text-white font-semibold">
                    Getaran
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.hapticEnabled}
                  onClick={() => {
                    const next = !profile.hapticEnabled;
                    updateProfile({ hapticEnabled: next });
                    triggerHaptic(next);
                    showToast(next ? 'Getaran aktif' : 'Getaran nonaktif');
                  }}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors relative flex items-center cursor-pointer shrink-0 ${
                    profile.hapticEnabled
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9]'
                      : 'bg-surface-variant dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`w-6 h-6 bg-white rounded-full shadow-sm transform transition-transform ${
                      profile.hapticEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Data & Reset */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-secondary dark:text-sky-300 px-1">
              Data
            </span>
            <div className="bg-white dark:bg-slate-900 rounded-2xl px-4 py-1 shadow-xs flex flex-col divide-y divide-surface-container dark:divide-slate-800">
              {/* Cadangkan & Impor JSON */}
              <div className="flex flex-wrap items-center justify-between py-3 px-1 gap-3 min-h-[60px]">
                <div className="flex items-center gap-3 min-w-0">
                  <CloudUpload className="w-5 h-5 text-[#0e5fab] dark:text-[#6ca8f9] shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] text-on-surface dark:text-white font-semibold">
                      Cadangan Data
                    </span>
                    <span className="text-[11px] text-on-surface-variant dark:text-slate-400 truncate">
                      {profile.lastBackupTime}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-2 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 text-[12px] font-semibold hover:bg-surface-container transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Impor</span>
                  </button>
                  <button
                    type="button"
                    onClick={triggerBackup}
                    className="px-3 py-2 rounded-xl bg-primary-fixed/50 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9] text-[12px] font-semibold hover:brightness-95 transition-all cursor-pointer flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON</span>
                  </button>
                </div>
              </div>

              {/* Kalender Kampus + Ekspor ICS */}
              <div className="flex flex-wrap items-center justify-between py-3 px-1 gap-3 min-h-[60px]">
                <button
                  type="button"
                  onClick={() => {
                    const next = !profile.calendarConnected;
                    updateProfile({ calendarConnected: next });
                    showToast(next ? 'Kalender aktif' : 'Kalender nonaktif');
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <Calendar className="w-5 h-5 text-tertiary dark:text-emerald-300 shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] text-on-surface dark:text-white font-semibold">
                      Kalender Kampus
                    </span>
                    <span className="text-[11px] text-on-surface-variant dark:text-slate-400 truncate">
                      {profile.campusEmail} ·{' '}
                      {profile.calendarConnected ? 'Terhubung' : 'Nonaktif'}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={exportScheduleICS}
                  className="px-3 py-2 rounded-xl bg-surface-container-low dark:bg-slate-800 text-tertiary dark:text-emerald-300 text-[12px] font-semibold hover:bg-surface-container transition-colors cursor-pointer shrink-0"
                >
                  Ekspor .ics
                </button>
              </div>

              {/* Reset Ulang Hari Ini */}
              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className="flex items-center justify-between py-3 px-1 hover:bg-error-container/20 transition-colors cursor-pointer text-left min-h-[56px]"
              >
                <div className="flex items-center gap-3">
                  <RotateCcw className="w-5 h-5 text-error shrink-0" />
                  <span className="text-[14px] font-semibold text-error">
                    Reset Progres Hari Ini
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-error/60 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal 1: Edit Profile */}
      {editProfileOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditProfileOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-6 shadow-2xl flex flex-col gap-4"
          >
            <h3 className="font-display text-lg font-bold text-on-surface dark:text-white">
              Ubah Profil
            </h3>
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                  Nama
                </label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                  Email Kampus
                </label>
                <input
                  type="email"
                  value={emailDraft}
                  onChange={(e) => setEmailDraft(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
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

      {/* Modal 2: Target Berangkat Time Picker */}
      {timeModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTimeModalOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="font-display text-[17px] font-bold text-on-surface dark:text-white">
                Target Berangkat
              </h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setTimeModalOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1">
              {PRESET_TIMES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTimeDraft(preset)}
                  className={`py-3 rounded-xl font-display text-[17px] font-bold transition-colors cursor-pointer tabular-nums ${
                    timeDraft === preset
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950'
                      : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white hover:bg-primary-fixed/50'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div>
              <label className="text-xs font-medium text-on-surface-variant dark:text-slate-400 mb-1 block">
                Jam khusus
              </label>
              <input
                type="time"
                value={timeDraft}
                onChange={(e) => setTimeDraft(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-sm font-semibold tabular-nums"
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setTimeModalOpen(false)}
                className="flex-1 h-11 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-secondary dark:text-slate-300 text-[13px] font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveTime}
                className="flex-1 h-11 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 text-[13px] font-semibold cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Alarm Sound Selector */}
      {soundModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSoundModalOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-6 shadow-2xl flex flex-col gap-3">
            <h3 className="font-display text-[17px] font-bold text-on-surface dark:text-white">
              Suara Alarm
            </h3>
            <div className="flex flex-col gap-2">
              {ALARM_SOUNDS.map((sound) => {
                const active = profile.alarmSound === sound;
                return (
                  <button
                    key={sound}
                    type="button"
                    onClick={() => {
                      updateProfile({ alarmSound: sound });
                      playGentleChime(sound);
                      showToast(`Nada: ${sound}`);
                    }}
                    className={`flex items-center justify-between p-3 rounded-xl text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-primary-fixed/60 dark:bg-sky-900/50 text-[#0e5fab] dark:text-sky-200 font-semibold'
                        : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200'
                    }`}
                  >
                    <span className="text-sm">{sound}</span>
                    {active ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <Volume2 className="w-4 h-4 shrink-0 opacity-60" />
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setSoundModalOpen(false)}
              className="mt-1 h-11 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </div>
      )}

      {/* Modal 4: Reset Progress Confirmation */}
      {resetModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResetModalOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-[18px] font-bold text-on-surface dark:text-white">
                Reset Progres Hari Ini?
              </h3>
              <p className="text-[14px] text-on-surface-variant dark:text-slate-300">
                Centang hari ini akan dikembalikan ke 0%.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 text-[14px] font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  resetTodayProgress();
                  setResetModalOpen(false);
                }}
                className="h-12 rounded-2xl bg-error text-white text-[14px] font-semibold cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
