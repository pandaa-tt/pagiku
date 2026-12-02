import { useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import { TemplateCategory } from '../types/pagiku';
import { AppIcon } from './AppIcon';

type FilterCategory = 'all' | 'kuliah' | 'olahraga' | 'weekend';

export function TemplatesView() {
  const {
    templates,
    activeTemplateId,
    applyTemplate,
    createCustomTemplate,
    deleteTemplate,
    setActiveTab,
  } = usePagiku();

  const [filter, setFilter] = useState<FilterCategory>('all');
  const [manageMode, setManageMode] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<TemplateCategory>('kuliah');
  const [newTargetTime, setNewTargetTime] = useState('06:30');
  const [newSteps, setNewSteps] = useState<{ title: string; durationMinutes: number }[]>([
    { title: 'Ibadah Pagi', durationMinutes: 15 },
    { title: 'Mandi & Sarapan', durationMinutes: 25 },
  ]);
  const [stepTitleInput, setStepTitleInput] = useState('');
  const [stepDurationInput, setStepDurationInput] = useState(15);

  const visibleTemplates = templates.filter((t) => {
    if (filter === 'all') return true;
    return t.category === filter;
  });

  const handleAddStepToDraft = () => {
    const clean = stepTitleInput.trim();
    if (!clean) return;
    setNewSteps((prev) => [...prev, { title: clean, durationMinutes: stepDurationInput }]);
    setStepTitleInput('');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createCustomTemplate({
      title: newTitle.trim() || 'Jadwal Kuliah 07:00',
      category: newCategory,
      targetReadyTime: newTargetTime,
      steps: newSteps,
    });
    setNewTitle('');
    setCreateOpen(false);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="font-display text-[24px] sm:text-[28px] text-on-surface dark:text-white font-bold tracking-tight">
          Template Pagi
        </h2>
        <button
          type="button"
          onClick={() => setManageMode((m) => !m)}
          className={`flex items-center gap-1.5 py-2 px-3.5 rounded-xl active:scale-95 transition-all cursor-pointer text-[13px] font-semibold min-h-[40px] ${
            manageMode
              ? 'bg-[#0e5fab] text-white'
              : 'bg-white dark:bg-slate-900 text-[#0e5fab] dark:text-[#6ca8f9] shadow-xs'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>{manageMode ? 'Selesai' : 'Kelola'}</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-5">
        {(
          [
            { id: 'all', label: 'Semua' },
            { id: 'kuliah', label: 'Hari Kuliah' },
            { id: 'olahraga', label: 'Olahraga' },
            { id: 'weekend', label: 'Akhir Pekan' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-[13px] whitespace-nowrap shrink-0 transition-all cursor-pointer min-h-[44px] ${
                active
                  ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold'
                  : 'bg-white dark:bg-slate-900 text-on-surface-variant dark:text-slate-300 hover:bg-surface-container-low dark:hover:bg-slate-800 font-medium'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-8">
        {visibleTemplates.map((tpl) => {
          const isActive = tpl.id === activeTemplateId;

          return (
            <div
              key={tpl.id}
              className="flex flex-col justify-between bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none transition-all"
            >
              <div>
                {/* Top Status & Delete */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-[12px] text-secondary dark:text-sky-300 font-medium">
                    <span>{tpl.badgeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tpl.totalDurationMinutes} mnt</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{tpl.targetReadyTime}</span>
                  </div>

                  {manageMode && tpl.isCustom && (
                    <button
                      type="button"
                      aria-label={`Hapus template ${tpl.title}`}
                      onClick={() => deleteTemplate(tpl.id)}
                      className="w-9 h-9 rounded-full bg-error-container/50 text-error flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Title Row */}
                <div className="flex items-center gap-3 mb-2.5">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      tpl.category === 'olahraga'
                        ? 'bg-tertiary-fixed/40 dark:bg-emerald-900/40 text-tertiary dark:text-emerald-300'
                        : tpl.category === 'weekend'
                        ? 'bg-secondary-container/40 dark:bg-slate-800 text-secondary dark:text-sky-300'
                        : 'bg-primary-container/20 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9]'
                    }`}
                  >
                    <AppIcon name={tpl.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-[17px] font-bold text-on-surface dark:text-white truncate">
                      {tpl.title}
                    </h3>
                    <p className="text-[12px] text-on-surface-variant dark:text-slate-400 truncate">
                      {tpl.description}
                    </p>
                  </div>
                </div>

                {/* Flow Preview */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2 mb-4">
                  {tpl.steps.map((step, sIdx) => (
                    <div key={sIdx} className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2.5 py-1.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-[12px] text-on-surface dark:text-slate-200 font-medium whitespace-nowrap flex items-center gap-1.5">
                        <AppIcon
                          name={step.icon}
                          className="w-3.5 h-3.5 text-[#0e5fab] dark:text-[#6ca8f9]"
                        />
                        {step.title} · {step.durationMinutes}m
                      </span>
                      {sIdx < tpl.steps.length - 1 && (
                        <span className="text-outline-variant text-[12px]">→</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action CTA */}
              {isActive ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('rutinitas')}
                  className="w-full h-12 rounded-2xl bg-[#EBFBEF] dark:bg-emerald-950/60 text-[#006e1f] dark:text-emerald-300 font-display text-[14px] font-bold flex items-center justify-center gap-2 cursor-pointer hover:brightness-95 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Aktif · Lihat Jadwal</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className="w-full h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-display text-[14px] font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>Gunakan</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}

        {/* Custom Template Creator Card */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none flex flex-col justify-between gap-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-primary-fixed/60 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9] flex items-center justify-center shrink-0">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-[17px] font-bold text-on-surface dark:text-white">
                Buat Template Sendiri
              </h3>
              <p className="text-[13px] text-on-surface-variant dark:text-slate-400 mt-0.5">
                Susun urutan kegiatan pagi sesuai jadwal kuliahmu.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="w-full h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 hover:bg-surface-container dark:hover:bg-slate-700 text-[#0e5fab] dark:text-[#6ca8f9] font-display text-[14px] font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Template</span>
          </button>
        </div>
      </div>

      {/* Create Template Modal Sheet */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-on-surface/40 backdrop-blur-sm p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl p-6 shadow-2xl flex flex-col max-h-[85vh] overflow-y-auto gap-4"
          >
            <div className="w-12 h-1.5 rounded-full bg-surface-variant dark:bg-slate-700 mx-auto sm:hidden" />

            <div className="flex items-center justify-between">
              <h3 className="font-display text-[18px] font-bold text-on-surface dark:text-white">
                Template Baru
              </h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setCreateOpen(false)}
                className="w-10 h-10 rounded-full bg-surface-container dark:bg-slate-800 flex items-center justify-center text-on-surface-variant dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold mb-1 block">
                  Nama Template
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Praktikum 07:00"
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold mb-1 block">
                    Kategori
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as TemplateCategory)}
                    className="w-full h-11 px-3 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                  >
                    <option value="kuliah">Hari Kuliah</option>
                    <option value="olahraga">Olahraga</option>
                    <option value="weekend">Akhir Pekan</option>
                  </select>
                </div>
                <div>
                  <label className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold mb-1 block">
                    Target Siap
                  </label>
                  <input
                    type="time"
                    value={newTargetTime}
                    onChange={(e) => setNewTargetTime(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-[14px] focus:outline-none focus:ring-2 focus:ring-[#6ca8f9] tabular-nums"
                  />
                </div>
              </div>

              {/* Steps Builder */}
              <div className="flex flex-col gap-2 pt-1">
                <label className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold">
                  Langkah ({newSteps.length})
                </label>
                <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                  {newSteps.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-surface-container-low dark:bg-slate-800 text-xs"
                    >
                      <span className="font-medium text-on-surface dark:text-slate-200 truncate pr-2">
                        {s.title} · {s.durationMinutes} mnt
                      </span>
                      <button
                        type="button"
                        onClick={() => setNewSteps((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-outline hover:text-error cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={stepTitleInput}
                    onChange={(e) => setStepTitleInput(e.target.value)}
                    placeholder="Tambah langkah..."
                    className="flex-1 h-10 px-3 rounded-xl bg-surface-container-low dark:bg-slate-800 text-xs text-on-surface dark:text-white focus:outline-none"
                  />
                  <select
                    value={stepDurationInput}
                    onChange={(e) => setStepDurationInput(Number(e.target.value))}
                    className="h-10 px-2 rounded-xl bg-surface-container-low dark:bg-slate-800 text-xs text-on-surface dark:text-white"
                  >
                    <option value={10}>10m</option>
                    <option value={15}>15m</option>
                    <option value={20}>20m</option>
                    <option value={30}>30m</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddStepToDraft}
                    aria-label="Tambah langkah"
                    className="h-10 px-3 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-semibold cursor-pointer flex items-center"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-display text-[15px] font-bold flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer mt-1"
            >
              <Check className="w-4 h-4" />
              <span>Simpan Template</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
