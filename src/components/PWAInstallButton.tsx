import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share2, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 text-[13px] font-semibold inline-flex items-center justify-center gap-2 shadow-sm hover:opacity-95 active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-primary-fixed/60 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9] text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:brightness-95 active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
        >
          <Share2 className="w-4 h-4 shrink-0" />
          <span>Pasang di iPhone / iPad</span>
        </button>

        {showIOSGuide &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowIOSGuide(false);
              }}
            >
              <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 animate-modal-pop">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-on-surface dark:text-white">
                    Pasang di iPhone / iPad
                  </h3>
                  <button
                    type="button"
                    aria-label="Tutup"
                    onClick={() => setShowIOSGuide(false)}
                    className="w-9 h-9 rounded-full bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <ol className="text-sm text-on-surface-variant dark:text-slate-300 space-y-2 list-decimal list-inside">
                  <li>
                    Ketuk tombol <strong>Bagikan (Share)</strong> di bilah Safari.
                  </li>
                  <li>
                    Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold text-sm active:scale-95 transition-transform cursor-pointer"
                >
                  Mengerti
                </button>
              </div>
            </div>,
            document.body
          )}
      </>
    );
  }

  return null;
}
