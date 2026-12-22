import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Lock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { usePagiku } from '../context/PagikuContext';
import {
  MorningTemplate,
  RoutineCategory,
  TemplateCategory,
} from '../types/pagiku';
import { getDayOfWeekIndex, parseISODate } from '../utils/date';
import { AppIcon } from './AppIcon';
import { DurationControl } from './DurationControl';
import { ReactSelect } from './ReactSelect';
import { ReactTimeField } from './ReactTimePicker';

type FilterCategory = 'all' | 'kuliah' | 'olahraga' | 'weekend' | 'custom';
type ScheduleTag = 'Setiap Hari' | 'Sen–Jum' | 'Sab–Min';

interface DraftTemplateStep {
  title: string;
  startTime: string;
  durationMinutes: number;
  category: RoutineCategory;
  subtasks?: string[];
}

const TEMPLATE_CATEGORY_OPTIONS: { value: TemplateCategory; label: string }[] = [
  { value: 'kuliah', label: 'Hari Kuliah' },
  { value: 'olahraga', label: 'Olahraga' },
  { value: 'weekend', label: 'Akhir Pekan' },
  { value: 'custom', label: 'Kustom' },
];

const CUSTOM_SCHEDULE_OPTIONS: ScheduleTag[] = ['Setiap Hari', 'Sen–Jum', 'Sab–Min'];

const ROUTINE_CATEGORY_OPTIONS: { value: RoutineCategory; label: string }[] = [
  { value: 'Ibadah', label: 'Ibadah' },
  { value: 'Kebersihan', label: 'Kebersihan' },
  { value: 'Sarapan', label: 'Sarapan' },
  { value: 'Kuliah', label: 'Kuliah' },
  { value: 'Olahraga', label: 'Olahraga' },
  { value: 'Lainnya', label: 'Lainnya' },
];

function computeSuggestedNextStart(steps: DraftTemplateStep[]): string {
  if (steps.length === 0) return '05:00';
  const sorted = [...steps].sort((a, b) =>
    a.startTime.localeCompare(b.startTime)
  );
  const last = sorted[sorted.length - 1];
  const [hRaw, mRaw] = last.startTime.split(':').map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 6;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const nextTotal = Math.min(23 * 60 + 55, h * 60 + m + last.durationMinutes + 5);
  return `${String(Math.floor(nextTotal / 60)).padStart(2, '0')}:${String(
    nextTotal % 60
  ).padStart(2, '0')}`;
}

function getDefaultStepCategory(tplCategory: TemplateCategory): RoutineCategory {
  if (tplCategory === 'olahraga') return 'Olahraga';
  if (tplCategory === 'weekend' || tplCategory === 'custom') return 'Lainnya';
  return 'Kuliah';
}

function normalizeTimeValue(raw: string): string {
  const clean = raw.replace(' WIB', '').trim();
  return /^\d{2}:\d{2}$/.test(clean) ? clean : '07:30';
}

export function TemplatesView() {
  const {
    todayISO,
    routines,
    templates,
    activeTemplateId,
    applyTemplate,
    createCustomTemplate,
    updateTemplate,
    deleteTemplate,
    setActiveTab,
  } = usePagiku();

  const todayDow = getDayOfWeekIndex(parseISODate(todayISO));
  const isWeekendToday = todayDow >= 5;

  const [filter, setFilter] = useState<FilterCategory>('all');
  const [templateToDelete, setTemplateToDelete] =
    useState<MorningTemplate | null>(null);
  const [templateToApply, setTemplateToApply] =
    useState<MorningTemplate | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null
  );

  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftCategory, setDraftCategory] =
    useState<TemplateCategory>('kuliah');
  const [draftCustomCategoryLabel, setDraftCustomCategoryLabel] = useState('');
  const [draftScheduleTag, setDraftScheduleTag] =
    useState<ScheduleTag>('Setiap Hari');
  const [isFlexibleTarget, setIsFlexibleTarget] = useState(false);
  const [draftTargetTime, setDraftTargetTime] = useState('07:30');
  const [draftSteps, setDraftSteps] = useState<DraftTemplateStep[]>([]);

  const [stepTitleInput, setStepTitleInput] = useState('');
  const [stepStartInput, setStepStartInput] = useState('05:50');
  const [stepDurationInput, setStepDurationInput] = useState(15);
  const [stepCategoryInput, setStepCategoryInput] =
    useState<RoutineCategory>('Kuliah');
  const [syncActiveToRoutines, setSyncActiveToRoutines] = useState(true);
  const [editingStepIdx, setEditingStepIdx] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const visibleTemplates = templates.filter((t) => {
    if (filter === 'all') return true;
    return t.category === filter;
  });

  const openCreateModal = () => {
    const initialSteps: DraftTemplateStep[] = [
      {
        title: 'Ibadah Pagi',
        startTime: '05:00',
        durationMinutes: 15,
        category: 'Ibadah',
      },
      {
        title: 'Mandi & Sarapan',
        startTime: '05:20',
        durationMinutes: 25,
        category: 'Kebersihan',
      },
    ];
    setEditingTemplateId(null);
    setDraftTitle('');
    setDraftDescription('');
    setDraftCategory('kuliah');
    setDraftCustomCategoryLabel('');
    setDraftScheduleTag('Setiap Hari');
    setIsFlexibleTarget(false);
    setDraftTargetTime('07:30');
    setDraftSteps(initialSteps);
    setStepTitleInput('');
    setStepStartInput(computeSuggestedNextStart(initialSteps));
    setStepDurationInput(15);
    setStepCategoryInput('Kuliah');
    setEditingStepIdx(null);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (tpl: MorningTemplate) => {
    const normalizedCat: TemplateCategory = tpl.category;
    const mappedSteps: DraftTemplateStep[] = tpl.steps.map((s) => ({
      title: s.title,
      startTime: s.startTime,
      durationMinutes: s.durationMinutes,
      category: s.category,
      ...(s.subtasks ? { subtasks: [...s.subtasks] } : {}),
    }));

    const resolvedScheduleTag: ScheduleTag =
      tpl.secondaryTag === 'Sen–Jum' || tpl.secondaryTag === 'Sab–Min'
        ? tpl.secondaryTag
        : 'Setiap Hari';

    setEditingTemplateId(tpl.id);
    setDraftTitle(tpl.title);
    setDraftDescription(tpl.description);
    setDraftCategory(normalizedCat);
    setDraftCustomCategoryLabel(
      normalizedCat === 'custom'
        ? tpl.customCategoryLabel || tpl.badgeLabel || ''
        : ''
    );
    setDraftScheduleTag(resolvedScheduleTag);
    setIsFlexibleTarget(tpl.targetReadyTime === 'Fleksibel');
    setDraftTargetTime(normalizeTimeValue(tpl.targetReadyTime));
    setDraftSteps(mappedSteps);
    setStepTitleInput('');
    setStepStartInput(computeSuggestedNextStart(mappedSteps));
    setStepDurationInput(15);
    setStepCategoryInput(getDefaultStepCategory(normalizedCat));
    setSyncActiveToRoutines(
      tpl.id === activeTemplateId && !(normalizedCat === 'kuliah' && isWeekendToday)
    );
    setEditingStepIdx(null);
    setFormError(null);
    setModalOpen(true);
  };

  const handleDraftCategoryChange = (nextCat: TemplateCategory) => {
    setDraftCategory(nextCat);
    setStepCategoryInput(getDefaultStepCategory(nextCat));
    if (nextCat === 'kuliah' && isWeekendToday) {
      setSyncActiveToRoutines(false);
    }
  };

  const handleAddStepToDraft = () => {
    const clean = stepTitleInput.trim();
    if (!clean) return;
    const nextList: DraftTemplateStep[] = [
      ...draftSteps,
      {
        title: clean,
        startTime: stepStartInput,
        durationMinutes: stepDurationInput,
        category: stepCategoryInput,
      },
    ].sort((a, b) => a.startTime.localeCompare(b.startTime));
    setDraftSteps(nextList);
    setStepTitleInput('');
    setStepStartInput(computeSuggestedNextStart(nextList));
    if (formError) setFormError(null);
  };

  const handleUpdateStepDraft = (
    idx: number,
    patch: Partial<DraftTemplateStep>
  ) => {
    setDraftSteps((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, ...patch } : s))
    );
  };

  const handleSubmitTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = draftTitle.trim();
    if (!cleanTitle) {
      setFormError('Nama template wajib diisi.');
      return;
    }

    const pendingStep = stepTitleInput.trim();
    const combinedSteps: DraftTemplateStep[] = pendingStep
      ? [
          ...draftSteps,
          {
            title: pendingStep,
            startTime: stepStartInput,
            durationMinutes: stepDurationInput,
            category: stepCategoryInput,
          },
        ]
      : draftSteps;

    const cleanedSteps = combinedSteps
      .map((s) => ({ ...s, title: s.title.trim() }))
      .filter((s) => s.title.length > 0)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    if (cleanedSteps.length === 0) {
      setFormError('Tambahkan minimal satu langkah.');
      return;
    }

    const targetReadyValue = isFlexibleTarget ? 'Fleksibel' : draftTargetTime;

    const customLabel =
      draftCategory === 'custom'
        ? draftCustomCategoryLabel.trim() || 'Kustom'
        : undefined;

    if (editingTemplateId) {
      updateTemplate(
        editingTemplateId,
        {
          title: cleanTitle,
          description: draftDescription,
          category: draftCategory,
          customCategoryLabel: customLabel,
          scheduleTag: draftCategory === 'custom' ? draftScheduleTag : undefined,
          targetReadyTime: targetReadyValue,
          steps: cleanedSteps,
        },
        editingTemplateId === activeTemplateId && syncActiveToRoutines
      );
    } else {
      createCustomTemplate({
        title: cleanTitle,
        description: draftDescription,
        category: draftCategory,
        customCategoryLabel: customLabel,
        scheduleTag: draftCategory === 'custom' ? draftScheduleTag : undefined,
        targetReadyTime: targetReadyValue,
        steps: cleanedSteps,
      });
    }

    setModalOpen(false);
    setEditingTemplateId(null);
    setStepTitleInput('');
    setFormError(null);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-5 pb-28 md:pb-12">
      {/* Header Row */}
      <div className="flex items-start sm:items-center justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="font-display text-[22px] sm:text-[28px] text-on-surface dark:text-white font-bold tracking-tight">
            Template Pagi
          </h2>
          <p className="text-[12px] sm:text-[13px] text-on-surface-variant dark:text-slate-400 mt-0.5">
            Pilih, ubah langkah, atau susun paket jadwal pagimu sendiri.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 active:scale-95 transition-all duration-300 ease-spring cursor-pointer text-[13px] font-semibold min-h-[44px] shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Buat</span>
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
            { id: 'custom', label: 'Kustom' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-[13px] whitespace-nowrap shrink-0 transition-all duration-300 ease-spring cursor-pointer min-h-[44px] ${
                active
                  ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold scale-[1.03] active:scale-95 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-on-surface-variant dark:text-slate-300 hover:bg-surface-container-low dark:hover:bg-slate-800 font-medium'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Templates Grid */}
      {visibleTemplates.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 p-8 text-center shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none mb-5">
          <p className="font-display text-[16px] font-bold text-on-surface dark:text-white">
            Belum ada template di kategori ini
          </p>
          <p className="text-[13px] text-on-surface-variant dark:text-slate-400 mt-1 mb-4">
            Buat template baru atau ubah filter untuk melihat jadwal lainnya.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 h-11 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-display text-[13px] font-bold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Template</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {visibleTemplates.map((tpl) => {
            const isActive = tpl.id === activeTemplateId;
            const isKuliahOffOnWeekend =
              tpl.category === 'kuliah' && isWeekendToday;
            const isCustomTemplate = Boolean(tpl.isCustom);

            const accentTileClass =
              tpl.category === 'olahraga'
                ? 'bg-tertiary-fixed/40 dark:bg-emerald-900/40 text-tertiary dark:text-emerald-300'
                : tpl.category === 'weekend'
                ? 'bg-secondary-container/40 dark:bg-slate-800 text-secondary dark:text-sky-300'
                : tpl.category === 'custom'
                ? 'bg-secondary-fixed/75 dark:bg-sky-900/50 text-[#0e5fab] dark:text-sky-200'
                : 'bg-primary-container/25 dark:bg-sky-900/40 text-[#0e5fab] dark:text-[#6ca8f9]';

            return (
              <div
                key={tpl.id}
                className={`flex flex-col justify-between bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 shadow-[0_6px_20px_rgba(70,115,180,0.08)] dark:shadow-none transition-all ${
                  isActive
                    ? 'ring-2 ring-[#0e5fab]/25 dark:ring-[#6ca8f9]/30'
                    : ''
                }`}
              >
                <div>
                  {/* Card Header Row */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${accentTileClass}`}
                      >
                        <AppIcon name={tpl.icon} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0e5fab] dark:text-[#6ca8f9] truncate">
                          <span>{tpl.badgeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{tpl.secondaryTag}</span>
                          {isCustomTemplate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-on-surface-variant dark:text-slate-400">
                                Kustom
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-[18px] font-bold text-on-surface dark:text-white leading-snug mt-0.5">
                          {tpl.title}
                        </h3>
                        <p className="text-[13px] text-on-surface-variant dark:text-slate-400 leading-snug mt-1 line-clamp-2">
                          {tpl.description}
                        </p>
                      </div>
                    </div>

                    {/* Card Controls: Always allow Edit; Delete ONLY for user-created templates */}
                    <div className="flex items-center gap-1 shrink-0 -mr-1">
                      <button
                        type="button"
                        aria-label={`Ubah template ${tpl.title}`}
                        onClick={() => openEditModal(tpl)}
                        className="w-10 h-10 rounded-xl text-on-surface-variant dark:text-slate-300 hover:text-[#0e5fab] dark:hover:text-[#6ca8f9] hover:bg-surface-container-low dark:hover:bg-slate-800 flex items-center justify-center active:scale-90 transition-all duration-300 ease-spring cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      {isCustomTemplate && (
                        <button
                          type="button"
                          aria-label={`Hapus template ${tpl.title}`}
                          onClick={() => setTemplateToDelete(tpl)}
                          className="w-10 h-10 rounded-xl text-outline dark:text-slate-400 hover:text-error hover:bg-error-container/40 flex items-center justify-center active:scale-90 transition-all duration-300 ease-spring cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 3-Metric Summary Bar */}
                  <div className="grid grid-cols-3 divide-x divide-outline-variant/30 dark:divide-slate-700/70 rounded-2xl bg-surface-container-low dark:bg-slate-800/70 px-2 py-2.5 text-center mb-4">
                    <div className="px-1.5">
                      <div className="text-[11px] font-medium text-on-surface-variant dark:text-slate-400">
                        Total Durasi
                      </div>
                      <div className="font-display text-[14px] font-bold text-on-surface dark:text-white tabular-nums mt-0.5">
                        {tpl.totalDurationMinutes} mnt
                      </div>
                    </div>
                    <div className="px-1.5">
                      <div className="text-[11px] font-medium text-on-surface-variant dark:text-slate-400">
                        Target Siap
                      </div>
                      <div className="font-display text-[14px] font-bold text-on-surface dark:text-white tabular-nums mt-0.5 truncate">
                        {tpl.targetReadyTime}
                      </div>
                    </div>
                    <div className="px-1.5">
                      <div className="text-[11px] font-medium text-on-surface-variant dark:text-slate-400">
                        Rangkaian
                      </div>
                      <div className="font-display text-[14px] font-bold text-on-surface dark:text-white tabular-nums mt-0.5">
                        {tpl.steps.length} langkah
                      </div>
                    </div>
                  </div>

                  {/* Vertical Unclipped Step Timeline */}
                  <div className="flex flex-col divide-y divide-surface-container/80 dark:divide-slate-800/80 mb-4 sm:mb-5">
                    {tpl.steps.map((step, sIdx) => (
                      <div
                        key={`${tpl.id}-step-${sIdx}`}
                        className="flex items-center gap-2.5 py-2 first:pt-0.5 last:pb-0.5"
                      >
                        <span className="font-mono text-[12px] font-semibold text-[#0e5fab] dark:text-[#6ca8f9] tabular-nums w-10 shrink-0">
                          {step.startTime}
                        </span>
                        <div className="w-7 h-7 rounded-lg bg-surface-container-low dark:bg-slate-800 flex items-center justify-center shrink-0">
                          <AppIcon
                            name={step.icon}
                            className="w-3.5 h-3.5 text-[#0e5fab] dark:text-[#6ca8f9]"
                          />
                        </div>
                        <span className="flex-1 min-w-0 text-[13px] font-medium text-on-surface dark:text-slate-100 truncate">
                          {step.title}
                        </span>
                        <span className="text-[11px] sm:text-[12px] font-medium text-on-surface-variant dark:text-slate-400 tabular-nums shrink-0">
                          {step.durationMinutes === 0
                            ? 'Tanpa timer'
                            : `${step.durationMinutes} mnt`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action CTA */}
                {isKuliahOffOnWeekend ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800/80 text-on-surface-variant dark:text-slate-400 font-display text-[13px] font-semibold flex items-center justify-center gap-2 cursor-not-allowed opacity-75"
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Hari Kuliah Off (Sabtu–Minggu)</span>
                  </button>
                ) : isActive ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('rutinitas')}
                      className="flex-1 h-12 px-3 rounded-2xl bg-[#EBFBEF] dark:bg-emerald-950/60 text-[#006e1f] dark:text-emerald-300 font-display text-[13px] sm:text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-95 active:scale-[0.98] transition-all duration-300 ease-spring whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4 animate-check-pop shrink-0" />
                      <span className="sm:hidden">Aktif · Jadwal</span>
                      <span className="hidden sm:inline">Aktif · Lihat Jadwal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (routines.length > 0) {
                          setTemplateToApply(tpl);
                        } else {
                          applyTemplate(tpl.id);
                        }
                      }}
                      className="h-12 px-3.5 sm:px-4 rounded-2xl bg-surface-container-low dark:bg-slate-800 hover:bg-surface-container dark:hover:bg-slate-700 text-[#0e5fab] dark:text-[#6ca8f9] font-display text-[13px] font-bold flex items-center justify-center active:scale-[0.98] transition-all duration-300 ease-spring cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      Pakai Lagi
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (routines.length > 0) {
                        setTemplateToApply(tpl);
                      } else {
                        applyTemplate(tpl.id);
                      }
                    }}
                    className="w-full h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-display text-[14px] font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-300 ease-spring cursor-pointer"
                  >
                    <span>Gunakan Template</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Template Confirmation Modal (Custom Templates Only) */}
      {templateToDelete &&
        templateToDelete.isCustom &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setTemplateToDelete(null);
            }}
          >
            <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 animate-modal-pop">
              <div className="flex flex-col gap-1">
                <h3 className="font-display font-bold text-lg text-on-surface dark:text-white">
                  Hapus template “{templateToDelete.title}”?
                </h3>
                <p className="text-sm text-on-surface-variant dark:text-slate-300">
                  Template buatan sendiri ini akan dihapus permanen.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setTemplateToDelete(null)}
                  className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 font-semibold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteTemplate(templateToDelete.id);
                    setTemplateToDelete(null);
                  }}
                  className="h-12 rounded-2xl bg-error text-white font-semibold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Apply Template Confirmation Modal */}
      {templateToApply &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] bg-inverse-surface/40 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setTemplateToApply(null);
            }}
          >
            <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 animate-modal-pop">
              <div className="flex flex-col gap-1">
                <h3 className="font-display font-bold text-lg text-on-surface dark:text-white">
                  Terapkan “{templateToApply.title}”?
                </h3>
                <p className="text-sm text-on-surface-variant dark:text-slate-300">
                  Daftar rutinitas saat ini akan diganti dengan langkah dari template ini.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setTemplateToApply(null)}
                  className="h-12 rounded-2xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-slate-200 font-semibold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => {
                    applyTemplate(templateToApply.id);
                    setTemplateToApply(null);
                  }}
                  className="h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-semibold active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                >
                  Terapkan
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Create / Edit Template Modal Sheet */}
      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-on-surface/40 backdrop-blur-sm p-0 sm:p-4 animate-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
          <form
            onSubmit={handleSubmitTemplate}
            noValidate
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-t-[28px] sm:rounded-3xl shadow-2xl flex flex-col max-h-[88vh] overflow-hidden animate-modal-pop"
          >
            {/* Sticky Header */}
            <div className="px-4 sm:px-6 pt-4 pb-3 shrink-0 flex flex-col gap-3 border-b border-surface-container/60 dark:border-slate-800">
              <div className="w-12 h-1.5 rounded-full bg-surface-variant dark:bg-slate-700 mx-auto sm:hidden" />

              <div className="flex items-center justify-between">
                <h3 className="font-display text-[18px] font-bold text-on-surface dark:text-white">
                  {editingTemplateId ? 'Ubah Template' : 'Template Baru'}
                </h3>
                <button
                  type="button"
                  aria-label="Tutup"
                  onClick={() => setModalOpen(false)}
                  className="w-10 h-10 rounded-full bg-surface-container dark:bg-slate-800 flex items-center justify-center text-on-surface-variant dark:text-slate-300 active:scale-90 transition-all duration-300 ease-spring cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="px-4 sm:px-6 py-4 flex-1 overflow-y-auto flex flex-col gap-3.5">
              {/* Template Title */}
              <div>
                <label
                  htmlFor="template-title-input"
                  className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold mb-1 block"
                >
                  Nama Template <span className="text-error">*</span>
                </label>
                <input
                  id="template-title-input"
                  type="text"
                  required
                  value={draftTitle}
                  onChange={(e) => {
                    setDraftTitle(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Contoh: Kuliah Jam 08:00"
                  className={`w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-[14px] focus:outline-none focus:ring-2 ${
                    formError
                      ? 'ring-2 ring-error/60 focus:ring-error'
                      : 'focus:ring-[#6ca8f9]'
                  }`}
                />
                {formError && (
                  <p className="text-xs text-error font-medium mt-1">
                    {formError}
                  </p>
                )}
              </div>

              {/* Short Description */}
              <div>
                <label
                  htmlFor="template-desc-input"
                  className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold mb-1 block"
                >
                  Deskripsi Singkat
                </label>
                <input
                  id="template-desc-input"
                  type="text"
                  value={draftDescription}
                  onChange={(e) => setDraftDescription(e.target.value)}
                  placeholder="Contoh: Jadwal ringkas agar sempat sarapan sebelum berangkat."
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface dark:text-white text-[13px] focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                />
              </div>

              {/* Category + Target Ready Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold mb-1 block">
                    Kategori Template
                  </label>
                  <ReactSelect
                    value={draftCategory}
                    options={TEMPLATE_CATEGORY_OPTIONS}
                    onChange={handleDraftCategoryChange}
                    ariaLabel="Pilih kategori template"
                    title="Kategori Template"
                    presentation="sheet"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold">
                      Target Siap
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsFlexibleTarget((prev) => !prev)}
                      className={`text-[11px] font-semibold px-2.5 min-h-[32px] rounded-lg active:scale-95 transition-all duration-300 ease-spring cursor-pointer ${
                        isFlexibleTarget
                          ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950'
                          : 'bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300'
                      }`}
                    >
                      {isFlexibleTarget ? 'Mode Fleksibel ✓' : 'Set Fleksibel'}
                    </button>
                  </div>
                  {isFlexibleTarget ? (
                    <div className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low dark:bg-slate-800 text-on-surface-variant dark:text-slate-300 text-[13px] font-semibold flex items-center">
                      Fleksibel (tanpa target jam)
                    </div>
                  ) : (
                    <ReactTimeField
                      value={draftTargetTime}
                      onChange={setDraftTargetTime}
                      ariaLabel="Pilih waktu target siap"
                      modalTitle="Target Siap"
                    />
                  )}
                </div>
              </div>

              {draftCategory === 'kuliah' && (
                <p className="text-[12px] text-on-surface-variant dark:text-slate-400 bg-surface-container-low dark:bg-slate-800/70 rounded-xl px-3 py-2">
                  Kategori Hari Kuliah otomatis aktif Senin–Jumat dan nonaktif pada Sabtu–Minggu.
                </p>
              )}

              {draftCategory === 'custom' && (
                <div className="rounded-2xl bg-surface-container-low/80 dark:bg-slate-800/70 p-3.5 flex flex-col gap-3">
                  <div>
                    <label
                      htmlFor="custom-template-category-input"
                      className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold mb-1 block"
                    >
                      Nama Kategori Kustom
                    </label>
                    <input
                      id="custom-template-category-input"
                      type="text"
                      maxLength={24}
                      value={draftCustomCategoryLabel}
                      onChange={(e) => setDraftCustomCategoryLabel(e.target.value)}
                      placeholder="Contoh: Ujian, Kerja Pagi, Liburan..."
                      className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-slate-900 text-on-surface dark:text-white text-[13px] focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                    />
                  </div>

                  <div>
                    <span className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold mb-1.5 block">
                      Hari Berlaku
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {CUSTOM_SCHEDULE_OPTIONS.map((tag) => {
                        const selected = draftScheduleTag === tag;
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setDraftScheduleTag(tag)}
                            className={`h-9 px-2 rounded-xl text-[12px] font-semibold transition-all duration-300 ease-spring active:scale-95 cursor-pointer whitespace-nowrap ${
                              selected
                                ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 shadow-xs'
                                : 'bg-white dark:bg-slate-900 text-on-surface-variant dark:text-slate-300 hover:bg-primary-fixed/30'
                            }`}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Editable Steps Builder */}
              <div className="flex flex-col gap-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] text-on-surface-variant dark:text-slate-300 font-semibold">
                    Daftar Langkah ({draftSteps.length})
                  </label>
                  <span className="text-[12px] font-bold text-[#0e5fab] dark:text-[#6ca8f9] tabular-nums">
                    Total{' '}
                    {draftSteps.reduce((acc, s) => acc + s.durationMinutes, 0)}{' '}
                    mnt
                  </span>
                </div>

                {draftSteps.length > 0 && (
                  <div className="flex flex-col gap-2">
                    {draftSteps.map((s, idx) => {
                      const isExpanded = editingStepIdx === idx;
                      return (
                        <div
                          key={idx}
                          className={`rounded-2xl transition-all ${
                            isExpanded
                              ? 'bg-surface-container-low dark:bg-slate-800/95 ring-2 ring-[#6ca8f9]/60 p-3.5 shadow-xs'
                              : 'bg-surface-container-low dark:bg-slate-800/80 px-3 py-2.5'
                          }`}
                        >
                          {/* Compact 2-Row Mobile-Friendly Header */}
                          <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[12px] font-bold text-[#0e5fab] dark:text-[#6ca8f9] bg-white dark:bg-slate-900 px-2 py-1 rounded-lg tabular-nums shrink-0">
                                {s.startTime}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  setEditingStepIdx(isExpanded ? null : idx)
                                }
                                className="flex-1 min-w-0 text-left cursor-pointer group"
                              >
                                <div className="text-[13px] font-semibold text-on-surface dark:text-slate-100 line-clamp-1 group-hover:text-[#0e5fab] dark:group-hover:text-[#6ca8f9] transition-colors">
                                  {s.title || 'Langkah tanpa nama'}
                                </div>
                              </button>

                              <button
                                type="button"
                                aria-label={`Hapus langkah ${idx + 1}`}
                                onClick={() => {
                                  setEditingStepIdx(null);
                                  setDraftSteps((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  );
                                }}
                                className="w-9 h-9 flex items-center justify-center rounded-lg text-outline hover:text-error hover:bg-white/70 dark:hover:bg-slate-700 active:scale-90 transition-all duration-300 ease-spring cursor-pointer shrink-0 -mr-1"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-medium text-on-surface-variant dark:text-slate-400">
                                {s.category}
                              </span>

                              <button
                                type="button"
                                onClick={() =>
                                  setEditingStepIdx(isExpanded ? null : idx)
                                }
                                aria-label={`Atur durasi langkah ${idx + 1}`}
                                className={`h-8 px-2.5 rounded-lg text-[12px] font-bold tabular-nums flex items-center gap-1 active:scale-95 transition-all duration-300 ease-spring cursor-pointer shrink-0 ${
                                  isExpanded
                                    ? 'bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950'
                                    : 'bg-white dark:bg-slate-900 text-[#0e5fab] dark:text-[#6ca8f9] hover:bg-primary-fixed/40'
                                }`}
                              >
                                <span>
                                  {s.durationMinutes === 0
                                    ? 'Tanpa timer'
                                    : `${s.durationMinutes} mnt`}
                                </span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 transition-transform duration-300 ${
                                    isExpanded ? 'rotate-180' : 'rotate-0'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* Expanded Step Editor with Preset Buttons + 0-60m Slider */}
                          {isExpanded && (
                            <div className="mt-3 pt-3 border-t border-outline-variant/25 dark:border-slate-700/80 flex flex-col gap-3">
                              <div>
                                <label className="text-[11px] font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                                  Nama Langkah
                                </label>
                                <input
                                  type="text"
                                  aria-label={`Ubah langkah ${idx + 1}`}
                                  value={s.title}
                                  onChange={(e) =>
                                    handleUpdateStepDraft(idx, {
                                      title: e.target.value,
                                    })
                                  }
                                  placeholder="Nama langkah..."
                                  className="w-full h-10 px-3 bg-white dark:bg-slate-900 text-[13px] font-medium text-on-surface dark:text-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]"
                                />
                              </div>

                              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="text-[11px] font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                                    Waktu Mulai
                                  </label>
                                  <ReactTimeField
                                    value={s.startTime}
                                    onChange={(nextTime) =>
                                      handleUpdateStepDraft(idx, {
                                        startTime: nextTime,
                                      })
                                    }
                                    ariaLabel={`Jam mulai langkah ${idx + 1}`}
                                    modalTitle={`Jam Mulai · Langkah ${idx + 1}`}
                                    presets={[
                                      '05:00',
                                      '05:30',
                                      '06:00',
                                      '06:30',
                                    ]}
                                    className="!bg-white dark:!bg-slate-900 !h-10"
                                  />
                                </div>
                                <div>
                                  <label className="text-[11px] font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                                    Kategori
                                  </label>
                                  <ReactSelect
                                    value={s.category}
                                    options={ROUTINE_CATEGORY_OPTIONS}
                                    onChange={(val) =>
                                      handleUpdateStepDraft(idx, {
                                        category: val,
                                      })
                                    }
                                    ariaLabel={`Kategori langkah ${idx + 1}`}
                                    title="Kategori Langkah"
                                    presentation="sheet"
                                    className="!bg-white dark:!bg-slate-900 !h-10"
                                  />
                                </div>
                              </div>

                              <DurationControl
                                value={s.durationMinutes}
                                onChange={(mins) =>
                                  handleUpdateStepDraft(idx, {
                                    durationMinutes: mins,
                                  })
                                }
                                label="Durasi Langkah"
                                ariaLabel={`Slider durasi langkah ${idx + 1}`}
                                surface="nested"
                              />

                              <div className="flex justify-end pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingStepIdx(null)}
                                  className="px-3.5 h-9 rounded-xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 text-[12px] font-bold flex items-center gap-1.5 active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                                  <span>Selesai</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Structured Add New Step Card */}
                <div className="rounded-2xl border border-dashed border-[#6ca8f9]/55 dark:border-sky-500/40 bg-surface-container-low/65 dark:bg-slate-800/45 p-3.5 flex flex-col gap-3 mt-1">
                  <span className="text-[12px] font-bold text-on-surface dark:text-white">
                    Tambah Langkah Baru
                  </span>

                  <input
                    type="text"
                    value={stepTitleInput}
                    onChange={(e) => setStepTitleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddStepToDraft();
                      }
                    }}
                    placeholder="Nama langkah (mis. Rapikan Tempat Tidur)..."
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-slate-900 text-[13px] text-on-surface dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6ca8f9]/50"
                  />

                  <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                        Waktu Mulai
                      </label>
                      <ReactTimeField
                        value={stepStartInput}
                        onChange={setStepStartInput}
                        ariaLabel="Jam mulai langkah baru"
                        modalTitle="Jam Mulai Langkah Baru"
                        presets={['05:00', '05:30', '06:00', '06:30']}
                        className="!bg-white dark:!bg-slate-900 !h-10"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-on-surface-variant dark:text-slate-300 mb-1 block">
                        Kategori
                      </label>
                      <ReactSelect
                        value={stepCategoryInput}
                        options={ROUTINE_CATEGORY_OPTIONS}
                        onChange={(val) => setStepCategoryInput(val)}
                        ariaLabel="Kategori langkah baru"
                        title="Kategori Langkah"
                        presentation="sheet"
                        className="!bg-white dark:!bg-slate-900 !h-10"
                      />
                    </div>
                  </div>

                  <DurationControl
                    value={stepDurationInput}
                    onChange={setStepDurationInput}
                    label="Durasi Langkah"
                    ariaLabel="Slider durasi langkah baru"
                    surface="nested"
                  />

                  <button
                    type="button"
                    onClick={handleAddStepToDraft}
                    disabled={!stepTitleInput.trim()}
                    className={`w-full h-10 rounded-xl font-display text-[13px] font-bold flex items-center justify-center gap-1.5 transition-all duration-300 ease-spring ${
                      stepTitleInput.trim()
                        ? 'bg-secondary-container text-on-secondary-container active:scale-[0.98] cursor-pointer shadow-xs'
                        : 'bg-white/70 dark:bg-slate-800 text-outline dark:text-slate-500 cursor-not-allowed opacity-70'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah ke Daftar Langkah</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Pinned Footer */}
            <div className="px-4 sm:px-6 pt-3 pb-5 sm:pb-6 shrink-0 border-t border-surface-container/60 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-3">
              {editingTemplateId && editingTemplateId === activeTemplateId && (
                <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-surface-container-low dark:bg-slate-800 cursor-pointer">
                  <span className="text-[12px] font-medium text-on-surface dark:text-slate-200">
                    {draftCategory === 'kuliah' && isWeekendToday
                      ? 'Jadwal kuliah off pada Sabtu–Minggu'
                      : 'Terapkan perubahan ke jadwal aktif sekarang'}
                  </span>
                  <input
                    type="checkbox"
                    disabled={draftCategory === 'kuliah' && isWeekendToday}
                    checked={syncActiveToRoutines}
                    onChange={(e) => setSyncActiveToRoutines(e.target.checked)}
                    className="w-4 h-4 accent-[#0e5fab] dark:accent-[#6ca8f9] rounded cursor-pointer"
                  />
                </label>
              )}
              <button
                type="submit"
                className="w-full h-12 rounded-2xl bg-[#0e5fab] dark:bg-[#6ca8f9] text-white dark:text-slate-950 font-display text-[15px] font-bold flex items-center justify-center gap-2 active:scale-95 transition-all duration-300 ease-spring cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {editingTemplateId ? 'Simpan Perubahan' : 'Simpan Template'}
                </span>
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
}
