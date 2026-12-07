import { CheckCircle2 } from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';

export function ToastBanner() {
  const { toastMessage } = usePagiku();

  if (!toastMessage) return null;

  return (
    <div
      key={toastMessage}
      role="status"
      aria-live="polite"
      className="pointer-events-none animate-toast-pop fixed bottom-20 md:bottom-8 left-1/2 -translate-x-1/2 z-[80] px-4 py-2.5 rounded-2xl bg-inverse-surface dark:bg-slate-100 text-inverse-on-surface dark:text-slate-900 shadow-xl flex items-center gap-2 max-w-[90vw]"
    >
      <CheckCircle2 className="w-4 h-4 text-[#79fe80] dark:text-emerald-600 shrink-0 animate-check-pop" />
      <span className="text-[13px] font-medium truncate">{toastMessage}</span>
    </div>
  );
}
