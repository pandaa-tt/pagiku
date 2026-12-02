import { useState } from 'react';
import { ArrowRight, Clock, Pencil, User, X } from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import { MORNING_DESK_IMG } from '../data/initialData';
import { formatFullDateLabel } from '../utils/date';

const HOURS = Array.from({ length: 14 }, (_, i) => String(i + 5).padStart(2, '0'));
const MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

export function WelcomeScreen() {
  const { now, currentTimeHHMM, profile, completeOnboarding } = usePagiku();
  const [nickname, setNickname] = useState(profile.name || 'Julianto');
  const [targetTime, setTargetTime] = useState(profile.targetDepartureTime || '07:30');
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const [initialHour, initialMinute] = targetTime.split(':');
  const [draftHour, setDraftHour] = useState(initialHour || '07');
  const [draftMinute, setDraftMinute] = useState(initialMinute || '30');

  const openPicker = () => {
    const [h, m] = targetTime.split(':');
    setDraftHour(h || '07');
    setDraftMinute(m || '30');
    setIsPickerOpen(true);
  };

  const confirmTime = () => {
    setTargetTime(`${draftHour}:${draftMinute}`);
    setIsPickerOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    completeOnboarding(nickname, targetTime);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#D5E6FF] via-[#EAF3FF] to-[#F5F9FF] dark:from-[#0b1322] dark:via-[#111c30] dark:to-[#162238] text-on-surface dark:text-slate-100 flex flex-col justify-center px-5 py-8 lg:py-12 transition-colors">
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Hero Column */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left">
          <div className="w-full max-w-sm lg:max-w-md aspect-[16/10] rounded-3xl overflow-hidden shadow-[0_12px_32px_rgba(70,115,180,0.14)] mb-6 border border-white/70 dark:border-slate-800">
            <img
              src={MORNING_DESK_IMG}
              alt="Meja persiapan pagi dengan catatan dan minuman hangat"
              className="w-full h-full object-cover"
            />
          </div>

          <h1 className="font-display text-[30px] lg:text-[42px] leading-[1.15] font-bold tracking-tight text-on-surface dark:text-white mb-2">
            Pagiku
          </h1>

          <p className="text-[13px] font-semibold text-[#0e5fab] dark:text-[#6ca8f9] mb-2 tabular-nums">
            {formatFullDateLabel(now)} · {currentTimeHHMM} WIB
          </p>

          <p className="text-[15px] lg:text-[17px] text-on-surface-variant dark:text-slate-300 max-w-md leading-relaxed">
            Atur rutinitas pagi dan berangkat kuliah tepat waktu.
          </p>
        </div>

        {/* Setup Card Column */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none">
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 shadow-[0_12px_36px_rgba(70,115,180,0.12)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.35)] flex flex-col gap-5"
          >
            {/* Nickname Input */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="input-nickname"
                className="text-[13px] font-medium text-on-surface-variant dark:text-slate-300"
              >
                Nama Panggilan
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 absolute left-4 text-secondary dark:text-sky-300 pointer-events-none" />
                <input
                  id="input-nickname"
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Masukkan nama"
                  className="w-full h-12 pl-11 pr-10 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white font-display font-semibold text-[15px] placeholder:text-outline-variant focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]/50 transition-all"
                />
                <Pencil className="w-4 h-4 absolute right-3.5 text-outline dark:text-slate-400 pointer-events-none" />
              </div>
            </div>

            {/* Target Departure Selector */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-on-surface-variant dark:text-slate-300">
                Target Berangkat
              </span>
              <button
                type="button"
                onClick={openPicker}
                className="w-full p-3.5 rounded-2xl bg-surface-container-low dark:bg-slate-800 flex items-center justify-between cursor-pointer hover:bg-surface-container dark:hover:bg-slate-700/80 transition-colors text-left min-h-[56px]"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center text-[#0e5fab] dark:text-[#6ca8f9] shadow-xs">
                    <Clock className="w-5 h-5" />
                  </div>
                  <span className="font-display font-bold text-[18px] text-on-surface dark:text-white tracking-tight tabular-nums">
                    {targetTime} WIB
                  </span>
                </div>
                <span className="text-[13px] font-semibold text-[#0e5fab] dark:text-sky-300 px-2">
                  Ubah
                </span>
              </button>
            </div>

            {/* Primary CTA */}
            <button
              type="submit"
              className="w-full h-13 mt-1 rounded-2xl bg-[#0e5fab] hover:bg-[#0c5396] dark:bg-[#6ca8f9] dark:hover:bg-[#5b99ec] text-white dark:text-slate-950 font-display font-bold text-[16px] flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-md"
            >
              <span>Mulai</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>

      {/* Time Picker Bottom Sheet / Modal */}
      {isPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/40 backdrop-blur-xs flex flex-col justify-end sm:justify-center items-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPickerOpen(false);
          }}
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl flex flex-col gap-5">
            <div className="w-12 h-1.5 bg-surface-container-highest dark:bg-slate-700 rounded-full mx-auto -mt-2 mb-1 sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[17px] text-on-surface dark:text-white">
                Pilih Jam Berangkat
              </h3>
              <button
                type="button"
                aria-label="Tutup pemilih waktu"
                onClick={() => setIsPickerOpen(false)}
                className="w-11 h-11 rounded-full bg-surface-container-low dark:bg-slate-800 flex items-center justify-center text-on-surface-variant dark:text-slate-300 hover:bg-surface-container transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 flex items-center justify-center gap-4 bg-surface-container-low dark:bg-slate-800 rounded-2xl px-4">
              <div className="flex flex-col items-center">
                <span className="text-[11px] font-semibold uppercase text-secondary dark:text-sky-300 mb-1">
                  Jam
                </span>
                <select
                  aria-label="Pilih jam berangkat"
                  value={draftHour}
                  onChange={(e) => setDraftHour(e.target.value)}
                  className="appearance-none bg-white dark:bg-slate-900 text-on-surface dark:text-white font-display font-extrabold text-[34px] px-5 py-2 rounded-xl text-center shadow-sm focus:outline-none focus:ring-2 focus:ring-[#6ca8f9] cursor-pointer tabular-nums"
                >
                  {HOURS.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              <span className="font-display font-extrabold text-[34px] text-[#0e5fab] dark:text-[#6ca8f9] mt-4 select-none">
                :
              </span>

              <div className="flex flex-col items-center">
                <span className="text-[11px] font-semibold uppercase text-secondary dark:text-sky-300 mb-1">
                  Menit
                </span>
                <select
                  aria-label="Pilih menit berangkat"
                  value={draftMinute}
                  onChange={(e) => setDraftMinute(e.target.value)}
                  className="appearance-none bg-white dark:bg-slate-900 text-on-surface dark:text-white font-display font-extrabold text-[34px] px-5 py-2 rounded-xl text-center shadow-sm focus:outline-none focus:ring-2 focus:ring-[#6ca8f9] cursor-pointer tabular-nums"
                >
                  {MINUTES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setIsPickerOpen(false)}
                className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-secondary dark:text-slate-300 font-display font-semibold hover:bg-surface-container transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmTime}
                className="h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-display font-semibold shadow-md transition-opacity hover:opacity-95 cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
