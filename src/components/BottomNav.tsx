import { BarChart3, LayoutGrid, ListChecks, User } from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import { AppTab } from '../types/pagiku';

const NAV_ITEMS: { id: AppTab; label: string; Icon: typeof ListChecks }[] = [
  { id: 'rutinitas', label: 'Rutinitas', Icon: ListChecks },
  { id: 'template', label: 'Template', Icon: LayoutGrid },
  { id: 'tren', label: 'Tren', Icon: BarChart3 },
  { id: 'profil', label: 'Profil', Icon: User },
];

export function BottomNav() {
  const { activeTab, setActiveTab } = usePagiku();

  return (
    <nav
      aria-label="Navigasi bawah"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-surface-container dark:border-slate-800 pb-safe"
    >
      <div className="grid grid-cols-4 items-center h-16 max-w-lg mx-auto px-2">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center justify-center min-h-[44px] rounded-xl transition-colors cursor-pointer ${
                active
                  ? 'text-[#0e5fab] dark:text-[#6ca8f9] font-semibold'
                  : 'text-on-surface-variant dark:text-slate-400 hover:text-on-surface dark:hover:text-white'
              }`}
            >
              <Icon
                className={`w-5 h-5 transition-transform duration-300 ease-spring ${
                  active ? 'scale-110 -translate-y-0.5' : 'scale-100'
                }`}
                strokeWidth={active ? 2.4 : 1.9}
              />
              <span className="text-[11px] leading-tight mt-1 whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
