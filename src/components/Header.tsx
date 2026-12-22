import { useState } from 'react';
import { Bell, Play } from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import { MORNING_SUNRISE_IMG } from '../data/initialData';
import { AppTab } from '../types/pagiku';
import { formatMinutesDelta } from '../utils/date';
import { UserAvatar } from './UserAvatar';

const TAB_LABELS: Record<AppTab, string> = {
  rutinitas: 'Rutinitas',
  template: 'Template',
  tren: 'Tren',
  profil: 'Profil',
};

export function Header() {
  const {
    now,
    currentTimeHHMM,
    activeTab,
    setActiveTab,
    profile,
    todayRoutines,
    setOverlay,
  } = usePagiku();
  const [notifOpen, setNotifOpen] = useState(false);

  const hasIncompleteRoutines = todayRoutines.some((r) => !r.completed);
  const pendingRoutines = todayRoutines.filter((r) => !r.completed && r.reminderEnabled);
  const departureDelta = formatMinutesDelta(profile.targetDepartureTime, now);

  return (
    <header className="sticky top-0 w-full z-40 pt-safe bg-surface/90 dark:bg-slate-900/95 backdrop-blur-md border-b border-primary-fixed/40 dark:border-slate-800 transition-colors">
      <div className="max-w-6xl mx-auto h-14 px-3.5 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand Zone */}
        <button
          type="button"
          onClick={() => setActiveTab('rutinitas')}
          className="flex items-center gap-2.5 shrink-0 cursor-pointer text-left min-h-[44px]"
        >
          <img
            src={MORNING_SUNRISE_IMG}
            alt="Pagiku"
            className="w-8 h-8 rounded-xl object-cover shrink-0 border border-primary-fixed/60 dark:border-slate-700"
          />
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-secondary dark:text-sky-300 leading-none tabular-nums">
              Pagiku · {currentTimeHHMM}
            </span>
            <h1 className="font-display text-[16px] font-bold text-on-surface dark:text-white leading-tight whitespace-nowrap">
              {TAB_LABELS[activeTab]}
            </h1>
          </div>
        </button>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi utama">
          {(Object.keys(TAB_LABELS) as AppTab[]).map((tabKey) => {
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                onClick={() => setActiveTab(tabKey)}
                className={`px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'border-[#0e5fab] text-[#0e5fab] dark:border-[#6ca8f9] dark:text-sky-300 font-semibold'
                    : 'border-transparent text-on-surface-variant dark:text-slate-300 hover:text-on-surface dark:hover:text-white'
                }`}
              >
                {TAB_LABELS[tabKey]}
              </button>
            );
          })}
        </nav>

        {/* Action Zone */}
        <div className="flex items-center gap-1.5 shrink-0 relative">
          <button
            type="button"
            aria-label="Pengingat rutinitas"
            onClick={() => setNotifOpen((o) => !o)}
            className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant dark:text-slate-300 hover:text-on-surface dark:hover:text-white hover:bg-surface-container-low dark:hover:bg-slate-800 transition-colors relative cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {profile.dailyReminderEnabled && pendingRoutines.length > 0 && (
              <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#0e5fab] dark:bg-[#6ca8f9]" />
            )}
          </button>

          <button
            type="button"
            aria-label="Buka profil"
            onClick={() => setActiveTab('profil')}
            className="w-11 h-11 flex items-center justify-center rounded-full cursor-pointer"
          >
            <UserAvatar
              name={profile.name}
              className="w-8 h-8 rounded-full ring-2 ring-[#6ca8f9]/40"
            />
          </button>

          {/* Notifications Dropdown */}
          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div className="animate-dropdown-pop absolute right-0 top-13 z-50 w-72 sm:w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-surface-container dark:border-slate-800 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-sm text-on-surface dark:text-white">
                    Pengingat Hari Ini
                  </span>
                  {todayRoutines.length > 0 && (
                    <span className="text-[11px] font-semibold text-secondary dark:text-sky-300 tabular-nums shrink-0">
                      {pendingRoutines.length > 0
                        ? `${pendingRoutines.length} menunggu`
                        : hasIncompleteRoutines
                        ? 'Pengingat off'
                        : 'Selesai semua'}
                    </span>
                  )}
                </div>

                {!profile.dailyReminderEnabled && (
                  <p className="text-[11px] font-medium text-on-surface-variant dark:text-slate-400 bg-surface-container-low dark:bg-slate-800/80 px-2.5 py-1.5 rounded-xl">
                    Pengingat otomatis sedang nonaktif di Profil.
                  </p>
                )}

                {pendingRoutines.length === 0 ? (
                  <p className="text-xs text-on-surface-variant dark:text-slate-400 py-2">
                    {todayRoutines.length === 0
                      ? 'Belum ada rutinitas terjadwal hari ini.'
                      : hasIncompleteRoutines
                      ? 'Pengingat dimatikan untuk sisa rutinitas hari ini.'
                      : 'Semua rutinitas hari ini selesai.'}
                  </p>
                ) : (
                  <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                    {pendingRoutines.map((item) => {
                      const itemDelta = formatMinutesDelta(item.startTime, now);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            setOverlay({ type: 'active-session', routineId: item.id });
                          }}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low dark:bg-slate-800 hover:bg-surface-container dark:hover:bg-slate-700 transition-colors text-left cursor-pointer"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-semibold text-on-surface dark:text-white truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-secondary dark:text-sky-300 tabular-nums">
                              {item.startTime} · {item.durationMinutes} mnt ·{' '}
                              <span
                                className={
                                  itemDelta.isPast
                                    ? 'text-error dark:text-rose-300 font-medium'
                                    : 'text-tertiary dark:text-emerald-300 font-medium'
                                }
                              >
                                {itemDelta.label}
                              </span>
                            </p>
                          </div>
                          <Play className="w-4 h-4 text-[#0e5fab] dark:text-[#6ca8f9] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {hasIncompleteRoutines && (
                  <div className="pt-2 border-t border-surface-container dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-on-surface-variant dark:text-slate-400 tabular-nums">
                    <span>Target berangkat</span>
                    <span className="font-semibold text-secondary dark:text-sky-300">
                      {profile.targetDepartureTime} WIB ({departureDelta.label})
                    </span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
