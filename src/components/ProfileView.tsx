import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  Calendar,
  Camera,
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
import { compressAvatarImage } from '../utils/image';
import { PWAInstallButton } from './PWAInstallButton';
import { ReactTimeStepper } from './ReactTimePicker';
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
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const avatarTargetRef = useRef<'direct' | 'draft'>('direct');

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [bioDraft, setBioDraft] = useState(profile.bio);
  const [avatarDraft, setAvatarDraft] = useState<string | null>(profile.avatarDataUrl ?? null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarLoading, setAvatarLoading] = useState(false);

  const [timeModalOpen, setTimeModalOpen] = useState(false);
  const [timeDraft, setTimeDraft] = useState(profile.targetDepartureTime);

  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAvatarError(null);
    setAvatarLoading(true);
    try {
      const compressed = await compressAvatarImage(file);
      if (avatarTargetRef.current === 'draft') {
        setAvatarDraft(compressed);
      } else {
        updateProfile({ avatarDataUrl: compressed });
        showToast('Foto profil disimpan');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses gambar.';
      setAvatarError(msg);
      showToast(msg);
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleResetAvatar = () => {
    updateProfile({ avatarDataUrl: null });
    setAvatarError(null);
    showToast('Foto profil dikembalikan');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameDraft.trim();
    if (!cleanName) {
      setNameError('Nama wajib diisi.');
      return;
    }
    updateProfile({
      name: cleanName,
      bio: bioDraft.trim(),
      avatarDataUrl: avatarDraft,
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
    <div className="w-full max-w-5xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-5 pb-28 md:pb-12 flex flex-col gap-4 sm:gap-5">
      <div>
        <h2 className="font-display text-[22px] sm:text-[28px] font-bold text-on-surface dark:text-white tracking-tight">
          Profil &amp; Pengaturan
        </h2>
        <p className="text-[12px] sm:text-[13px] text-on-surface-variant dark:text-slate-400 mt-0.5">
          Kelola akun, pengingat, tema, dan cadangan datamu.
        </p>
      </div>
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarChange}
        className="hidden"
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left Profile Column */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none flex flex-col items-center text-center">
            <button
              type="button"
              aria-label="Ganti foto profil"
              disabled={avatarLoading}
              onClick={() => {
                setAvatarError(null);
                avatarTargetRef.current = 'direct';
                avatarInputRef.current?.click();
              }}
              className="relative group mb-3 rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
            >
              <UserAvatar
                name={profile.name}
                className="w-20 h-20 rounded-full ring-2 ring-primary-fixed dark:ring-slate-700"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 flex items-center justify-center shadow-md ring-2 ring-white dark:ring-slate-900">
                <Camera className="w-3.5 h-3.5" />
              </span>
            </button>

            <div className="flex items-center justify-center gap-1.5 mb-2">
              <button
                type="button"
                disabled={avatarLoading}
                onClick={() => {
                  setAvatarError(null);
                  avatarTargetRef.current = 'direct';
                  avatarInputRef.current?.click();
                }}
                className="min-h-[40px] px-3 rounded-xl text-[12px] font-semibold text-[#0e5fab] dark:text-[#6ca8f9] hover:bg-surface-container-low dark:hover:bg-slate-800 active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
              >
                {avatarLoading ? 'Memproses...' : 'Ganti Foto'}
              </button>
              {profile.avatarDataUrl && (
                <>
                  <span aria-hidden="true" className="text-outline-variant text-xs">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={handleResetAvatar}
                    className="min-h-[40px] px-3 rounded-xl text-[12px] font-medium text-on-surface-variant dark:text-slate-400 hover:text-error hover:bg-error-container/20 active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                  >
                    Hapus Foto
                  </button>
                </>
              )}
            </div>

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
                  setAvatarDraft(profile.avatarDataUrl ?? null);
                  setAvatarError(null);
                  setNameError(null);
                  setEditProfileOpen(true);
                }}
                className="w-10 h-10 rounded-full bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center hover:bg-surface-variant dark:hover:bg-slate-700 active:scale-90 transition-all duration-300 ease-spring cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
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

            <div className="mt-4 w-full flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={openWelcomePreview}
                className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-surface-container-low dark:bg-slate-800 border border-outline-variant/45 dark:border-slate-700 inline-flex items-center justify-center text-[13px] font-semibold text-[#0e5fab] dark:text-[#6ca8f9] hover:bg-primary-fixed/40 dark:hover:bg-slate-700 shadow-xs active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
              >
                Buka Layar Sambutan
              </button>
              <PWAInstallButton />
            </div>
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
                className={`rounded-xl p-3 bg-surface-container-low flex items-center gap-2.5 cursor-pointer transition-all duration-300 ease-spring text-left min-h-[56px] ${
                  profile.theme === 'ice-white'
                    ? 'ring-2 ring-[#0e5fab] scale-[1.02] active:scale-95 shadow-sm'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <Sun className="w-5 h-5 text-[#0e5fab] shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold text-[#161c22]">Terang</span>
                  <span className="text-[11px] text-secondary">Putih Cerah</span>
                </div>
              </button>

              {/* Tema Gelap */}
              <button
                type="button"
                onClick={() => handleSelectTheme('slate-navy')}
                className={`rounded-xl p-3 bg-slate-800 flex items-center gap-2.5 cursor-pointer transition-all duration-300 ease-spring text-left min-h-[56px] ${
                  profile.theme === 'slate-navy'
                    ? 'ring-2 ring-[#6ca8f9] scale-[1.02] active:scale-95 shadow-sm'
                    : 'opacity-80 hover:opacity-100'
                }`}
              >
                <Moon className="w-5 h-5 text-sky-300 shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[13px] font-bold text-white">Gelap</span>
                  <span className="text-[11px] text-slate-300">Biru Gelap</span>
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
                className="flex items-center justify-between py-3.5 px-1 hover:bg-surface-container-low/50 dark:hover:bg-slate-800/40 active:scale-[0.98] transition-all cursor-pointer text-left min-h-[56px]"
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
                  className="min-h-[40px] px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-[#0e5fab] dark:text-[#6ca8f9] text-[12px] font-semibold hover:bg-surface-container active:scale-95 transition-all cursor-pointer shrink-0"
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
                    className={`w-6 h-6 bg-white rounded-full shadow-sm transform transition-transform duration-300 ease-spring ${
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
                    className={`w-6 h-6 bg-white rounded-full shadow-sm transform transition-transform duration-300 ease-spring ${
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
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3.5 px-1 gap-3">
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
                <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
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
                    className="min-h-[40px] px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 text-[12px] font-semibold hover:bg-surface-container active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Impor</span>
                  </button>
                  <button
                    type="button"
                    onClick={triggerBackup}
                    className="min-h-[40px] px-3.5 rounded-xl bg-primary-fixed/50 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9] text-[12px] font-semibold hover:brightness-95 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON</span>
                  </button>
                </div>
              </div>

              {/* Ekspor Jadwal (.ics) */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-3.5 px-1 gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Calendar className="w-5 h-5 text-tertiary dark:text-emerald-300 shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[14px] text-on-surface dark:text-white font-semibold">
                      Ekspor Jadwal (.ics)
                    </span>
                    <span className="text-[11px] text-on-surface-variant dark:text-slate-400">
                      Unduh rutinitas ke kalender perangkat
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={exportScheduleICS}
                  className="w-full sm:w-auto min-h-[40px] px-4 rounded-xl bg-surface-container-low dark:bg-slate-800 text-tertiary dark:text-emerald-300 text-[12px] font-semibold hover:bg-surface-container active:scale-95 transition-all cursor-pointer shrink-0 flex items-center justify-center"
                >
                  Ekspor .ics
                </button>
              </div>

              {/* Reset Ulang Hari Ini */}
              <button
                type="button"
                onClick={() => setResetModalOpen(true)}
                className="flex items-center justify-between py-3 px-1 hover:bg-error-container/20 active:scale-[0.98] transition-all cursor-pointer text-left min-h-[56px]"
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
      {editProfileOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setEditProfileOpen(false);
            }}
          >
          <form
            onSubmit={handleSaveProfile}
            noValidate
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 animate-modal-pop"
          >
            <div className="w-12 h-1.5 rounded-full bg-surface-variant dark:bg-slate-700 mx-auto -mt-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-on-surface dark:text-white">
                Ubah Profil
              </h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setEditProfileOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-surface-container-low dark:bg-slate-800/80">
              <UserAvatar
                name={nameDraft || profile.name}
                src={avatarDraft}
                className="w-14 h-14 rounded-full ring-2 ring-primary-fixed dark:ring-slate-700 shrink-0"
              />
              <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={avatarLoading}
                    onClick={() => {
                      setAvatarError(null);
                      avatarTargetRef.current = 'draft';
                      avatarInputRef.current?.click();
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-slate-900 text-[#0e5fab] dark:text-[#6ca8f9] text-xs font-semibold shadow-xs active:scale-95 transition-transform cursor-pointer"
                  >
                    {avatarLoading ? 'Memproses...' : 'Pilih Foto'}
                  </button>
                  {avatarDraft && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarDraft(null);
                        setAvatarError(null);
                      }}
                      className="min-h-[40px] px-3.5 rounded-xl bg-white/70 dark:bg-slate-900/70 text-on-surface-variant dark:text-slate-300 text-xs font-medium hover:text-error active:scale-95 transition-transform cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
                {avatarError && (
                  <p className="text-[11px] font-medium text-error">{avatarError}</p>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                  Nama <span className="text-error">*</span>
                </label>
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => {
                    setNameDraft(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  className={`w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-sm focus:outline-none focus:ring-2 ${
                    nameError
                      ? 'ring-2 ring-error/60 focus:ring-error'
                      : 'focus:ring-[#6ca8f9]'
                  }`}
                />
                {nameError && (
                  <p className="text-xs text-error font-medium mt-1">{nameError}</p>
                )}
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
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 font-semibold text-sm active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold text-sm active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}

      {/* Modal 2: Target Berangkat Time Picker */}
      {timeModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setTimeModalOpen(false);
            }}
          >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 animate-modal-pop">
            <div className="w-12 h-1.5 rounded-full bg-surface-variant dark:bg-slate-700 mx-auto -mt-1 sm:hidden" />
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
                  className={`py-3 rounded-xl font-display text-[17px] font-bold transition-all duration-300 ease-spring cursor-pointer tabular-nums ${
                    timeDraft === preset
                      ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 scale-[1.03] active:scale-95 shadow-sm'
                      : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white hover:bg-primary-fixed/50'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div>
              <span className="text-xs font-medium text-on-surface-variant dark:text-slate-400 mb-1.5 block">
                Atur jam khusus
              </span>
              <ReactTimeStepper value={timeDraft} onChange={setTimeDraft} compact />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setTimeModalOpen(false)}
                className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-secondary dark:text-slate-300 text-[13px] font-semibold active:scale-95 transition-transform cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveTime}
                className="h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 text-[13px] font-semibold active:scale-95 transition-transform cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal 3: Alarm Sound Selector */}
      {soundModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] bg-inverse-surface/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSoundModalOpen(false);
            }}
          >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-3 animate-modal-pop">
            <div className="w-12 h-1.5 rounded-full bg-surface-variant dark:bg-slate-700 mx-auto -mt-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-[17px] font-bold text-on-surface dark:text-white">
                Suara Alarm
              </h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setSoundModalOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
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
                    className={`flex items-center justify-between p-3 rounded-xl text-left transition-all duration-300 ease-spring cursor-pointer ${
                      active
                        ? 'bg-primary-fixed/60 dark:bg-sky-900/50 text-[#0e5fab] dark:text-sky-200 font-semibold scale-[1.01] active:scale-[0.98]'
                        : 'bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200'
                    }`}
                  >
                    <span className="text-sm">{sound}</span>
                    {active ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 animate-check-pop" />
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
              className="mt-1 h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold text-sm active:scale-95 transition-transform cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* Modal 4: Reset Progress Confirmation */}
      {resetModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setResetModalOpen(false);
            }}
          >
            <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 animate-modal-pop">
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
                  className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 text-[14px] font-semibold active:scale-95 transition-transform cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetTodayProgress();
                    setResetModalOpen(false);
                  }}
                  className="h-12 rounded-2xl bg-error text-white text-[14px] font-semibold active:scale-95 transition-transform cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
