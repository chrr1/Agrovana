import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2, Clock, Plus, Sprout, Loader2, Sparkles, X, Pencil, Trash2 } from 'lucide-react';
import type {
  CropCycle,
  Farm,
  FarmTask,
  GrowthStage,
  PlanProposal,
  TaskStatus,
} from '../types/agrovana';
import { formatRupiah, GROWTH_STAGES } from '../data/mockData';
import { approveProposalApi, rejectProposalApi, runAgentChatApi } from '../lib/api';

interface SchedulePageProps {
  activeFarm?: Farm;
  activeCycle?: CropCycle;
  tasks: FarmTask[];
  onCreateCycle: (
    cycle: Omit<CropCycle, 'id'>,
    generateInitialTasks: boolean
  ) => Promise<void> | void;
  onUpdateCycle: (cycleId: string, updates: Pick<CropCycle, 'variety' | 'planting_date' | 'plant_condition_notes'>) => Promise<void> | void;
  onUpdateCycleStage: (cycleId: string, stage: GrowthStage) => Promise<void> | void;
  onAddTask: (task: Omit<FarmTask, 'id'>) => Promise<void> | void;
  onUpdateTask: (
    taskId: string,
    updates: Pick<FarmTask, 'title' | 'description' | 'task_type' | 'scheduled_date' | 'estimated_cost'>
  ) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onUpdateTaskStatus: (
    taskId: string,
    status: TaskStatus,
    completion?: { actualCost: number; scheduledDate: string }
  ) => Promise<void>;
  isDemo: boolean;
  onSuggestionTaskCreated: (task: FarmTask) => void;
  totalBudget: number;
}

const STATUS_BADGE: Record<TaskStatus, { label: string; className: string }> = {
  pending: { label: 'Terjadwal', className: 'bg-slate-100 text-slate-700' },
  in_progress: { label: 'Berlangsung', className: 'bg-sky-50 text-sky-700' },
  completed: { label: 'Selesai', className: 'bg-[#16a34a] text-white' },
  rescheduled: { label: 'Dijadwal Ulang AI', className: 'bg-amber-50 text-amber-700' },
  cancelled: { label: 'Dibatalkan', className: 'bg-red-50 text-red-600' },
};

function addDaysToIso(dateStr: string, days: number): Date | null {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function formatShortDateId(dateStr: string, startOffset: number, endOffset: number): string {
  const start = addDaysToIso(dateStr, startOffset);
  const end = addDaysToIso(dateStr, endOffset);
  if (!start || !end) return '';
  const fmt = (d: Date) =>
    d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  return `${fmt(start)} – ${fmt(end)}`;
}

function calculateHst(plantingDate: string): number | null {
  const plant = new Date(`${plantingDate}T00:00:00Z`);
  if (Number.isNaN(plant.getTime())) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((todayUtc - plant.getTime()) / (1000 * 60 * 60 * 24));
}

function estimateStageFromHst(hst: number): GrowthStage {
  if (hst < -14) return 'persemaian';
  if (hst < 0) return 'persiapan_lahan';
  if (hst <= 7) return 'penanaman';
  if (hst <= 45) return 'vegetatif';
  if (hst <= 75) return 'reproduktif';
  if (hst <= 105) return 'pematangan';
  return 'panen';
}

export function SchedulePage({
  activeFarm,
  activeCycle,
  tasks,
  onCreateCycle,
  onUpdateCycle,
  onUpdateCycleStage,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onUpdateTaskStatus,
  isDemo,
  onSuggestionTaskCreated,
  totalBudget,
}: SchedulePageProps) {
  const [showNewCycleForm, setShowNewCycleForm] = useState(false);
  const [editingCycle, setEditingCycle] = useState(false);
  const cycleTasks = tasks;

  // Cycle form state
  const [variety, setVariety] = useState('Inpari 32 HDB');
  const [plantingDate, setPlantingDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [initialStage, setInitialStage] = useState<GrowthStage>('penanaman');
  const [plantNotes, setPlantNotes] = useState('');
  const [autoGenerateTasks, setAutoGenerateTasks] = useState(true);
  const [creatingCycle, setCreatingCycle] = useState(false);

  // Task form state
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [cost, setCost] = useState('350000');
  const [taskType, setTaskType] = useState<FarmTask['task_type']>('pemeliharaan');
  const [addingTask, setAddingTask] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editCost, setEditCost] = useState('');
  const [editTaskType, setEditTaskType] = useState<FarmTask['task_type']>('pemeliharaan');
  const [savingTask, setSavingTask] = useState(false);
  const [taskActionError, setTaskActionError] = useState('');
  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState(false);
  const [suggestions, setSuggestions] = useState<PlanProposal[]>([]);
  const [suggestionStage, setSuggestionStage] = useState<GrowthStage>(
    activeCycle?.current_growth_stage || 'persiapan_lahan'
  );
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionError, setSuggestionError] = useState('');
  const [completionTaskId, setCompletionTaskId] = useState<string | null>(null);
  const [actualDate, setActualDate] = useState('');
  const [actualCost, setActualCost] = useState('');
  const [completionError, setCompletionError] = useState('');
  const [completingTask, setCompletingTask] = useState(false);

  useEffect(() => {
    setSuggestionStage(activeCycle?.current_growth_stage || 'persiapan_lahan');
    setSuggestions([]);
    setSuggestionError('');
    if (activeCycle) {
      setVariety(activeCycle.variety);
      setPlantingDate(activeCycle.planting_date);
      setInitialStage(activeCycle.current_growth_stage);
      setPlantNotes(activeCycle.plant_condition_notes || '');
    }
  }, [activeCycle?.id, activeCycle?.current_growth_stage]);

  const currentStageIndex = GROWTH_STAGES.findIndex(
    (s) => s.key === activeCycle?.current_growth_stage
  );
  const currentHst = activeCycle ? calculateHst(activeCycle.planting_date) : null;
  const estimatedStageKey =
    currentHst !== null ? estimateStageFromHst(currentHst) : null;
  const estimatedStageInfo = estimatedStageKey
    ? GROWTH_STAGES.find((s) => s.key === estimatedStageKey)
    : null;

  const requestSuggestion = async (stage: GrowthStage) => {
    if (!activeCycle || suggestionLoading) return;
    setSuggestionLoading(true);
    setSuggestionError('');
    try {
      const response = await runAgentChatApi({
        prompt: `[PHASE_SUGGESTIONS] growthStage=${stage}. Buat empat alternatif kegiatan berbeda. Pertimbangkan kondisi tanaman dan lahan serta luas lahan saat memperkirakan biaya. Simpan sebagai proposal yang menunggu keputusan petani.`,
        farmId: activeFarm?.id,
        cropCycleId: activeCycle.id,
        isDemo,
        demoContext: { farms: activeFarm ? [activeFarm] : [], cycles: [activeCycle], tasks, totalBudget },
      });
      if (response.status === 'failed') throw new Error(response.warning || response.reply);
      setSuggestions(response.proposals.filter((item) => item.proposalType === 'phase_suggestion'));
    } catch (err) { setSuggestionError(err instanceof Error ? err.message : 'Gagal meminta saran.'); }
    finally { setSuggestionLoading(false); }
  };

  const decideSuggestion = async (suggestion: PlanProposal, decision: 'approved' | 'rejected') => {
    if (!activeCycle || suggestionLoading) return;
    setSuggestionLoading(true);
    setSuggestionError('');
    try {
      if (decision === 'approved') {
        const result = await approveProposalApi({ proposalId: suggestion.id, notes: '', isDemo });
        if (result.createdTasks?.length) result.createdTasks.forEach(onSuggestionTaskCreated);
        else if (isDemo && suggestion.newTasks?.[0]) await onAddTask(suggestion.newTasks[0]);
        setSuggestions((prev) => prev.map((item) => item.id === suggestion.id ? { ...item, status: 'approved' } : item));
      } else {
        await rejectProposalApi({ proposalId: suggestion.id, notes: '', isDemo });
        setSuggestions((prev) => prev.map((item) => item.id === suggestion.id ? { ...item, status: 'rejected' } : item));
      }
    } catch (err) { setSuggestionError(err instanceof Error ? err.message : 'Gagal menyimpan keputusan.'); }
    finally { setSuggestionLoading(false); }
  };

  const handleCreateCycleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeFarm || !variety.trim() || creatingCycle) return;
    setCreatingCycle(true);
    try {
      if (editingCycle && activeCycle) {
        await onUpdateCycle(activeCycle.id, {
          variety: variety.trim(),
          planting_date: plantingDate,
          plant_condition_notes: plantNotes.trim(),
        });
        setEditingCycle(false);
        setSuggestions([]);
        return;
      }
      await onCreateCycle(
        {
          farm_id: activeFarm.id,
          variety: variety.trim(),
          planting_date: plantingDate,
          current_growth_stage: initialStage,
          status: 'active',
          plant_condition_notes:
            plantNotes.trim() || 'Siklus budidaya baru dimulai.',
        },
        autoGenerateTasks
      );
      setShowNewCycleForm(false);
      setEditingCycle(false);
      setPlantNotes('');
    } finally {
      setCreatingCycle(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !activeCycle || addingTask) return;
    setAddingTask(true);
    try {
      await onAddTask({
        crop_cycle_id: activeCycle.id,
        title: title.trim(),
        description: 'Kegiatan ditambahkan manual oleh petani.',
        task_type: taskType,
        scheduled_date: date,
        estimated_cost: Math.max(0, Number(cost) || 0),
        actual_cost: null,
        status: 'pending',
      });
      setTitle('');
    } finally {
      setAddingTask(false);
    }
  };

  const openTaskEditor = (task: FarmTask) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditDate(task.scheduled_date);
    setEditCost(String(task.estimated_cost));
    setEditTaskType(task.task_type);
    setTaskActionError('');
    setDeleteTaskId(null);
    setCompletionTaskId(null);
  };

  const handleSaveTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTaskId || savingTask) return;
    const parsedCost = Number(editCost);
    if (!editTitle.trim() || !editDate || !Number.isFinite(parsedCost) || parsedCost < 0) {
      setTaskActionError('Nama, tanggal, dan estimasi biaya yang valid wajib diisi.');
      return;
    }
    if (editTitle.trim().length > 160 || editDescription.trim().length > 500) {
      setTaskActionError('Nama maksimal 160 karakter dan keterangan maksimal 500 karakter.');
      return;
    }

    setSavingTask(true);
    setTaskActionError('');
    try {
      await onUpdateTask(editingTaskId, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        task_type: editTaskType,
        scheduled_date: editDate,
        estimated_cost: parsedCost,
      });
      setEditingTaskId(null);
    } catch (error) {
      setTaskActionError(error instanceof Error ? error.message : 'Gagal memperbarui kegiatan.');
    } finally {
      setSavingTask(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (deletingTask) return;
    setDeletingTask(true);
    setTaskActionError('');
    try {
      await onDeleteTask(taskId);
      setDeleteTaskId(null);
      if (editingTaskId === taskId) setEditingTaskId(null);
      if (completionTaskId === taskId) setCompletionTaskId(null);
    } catch (error) {
      setTaskActionError(error instanceof Error ? error.message : 'Gagal menghapus kegiatan.');
    } finally {
      setDeletingTask(false);
    }
  };

  const openCompletionForm = (task: FarmTask) => {
    setCompletionTaskId(task.id);
    setActualDate(new Date().toISOString().slice(0, 10));
    setActualCost(String(task.estimated_cost));
    setCompletionError('');
  };

  const handleCompleteTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!completionTaskId || completingTask) return;
    const parsedCost = Number(actualCost);
    if (!actualDate || !Number.isFinite(parsedCost) || parsedCost < 0) {
      setCompletionError('Tanggal pelaksanaan dan biaya aktual yang valid wajib diisi.');
      return;
    }

    setCompletingTask(true);
    setCompletionError('');
    try {
      await onUpdateTaskStatus(completionTaskId, 'completed', {
        actualCost: parsedCost,
        scheduledDate: actualDate,
      });
      setCompletionTaskId(null);
    } catch (error) {
      setCompletionError(
        error instanceof Error ? error.message : 'Gagal menyimpan realisasi kegiatan.'
      );
    } finally {
      setCompletingTask(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#101318]">Jadwal & Siklus Budidaya</h1>
          <p className="text-sm text-[#64758c] mt-0.5">
            {activeFarm ? (
              activeCycle ? (
                <>
                  {activeFarm.name} · Varietas{' '}
                  <span className="font-medium text-[#101318]">{activeCycle.variety}</span>{' '}
                  (Tanam: {activeCycle.planting_date})
                </>
              ) : (
                `${activeFarm.name} · Belum memiliki siklus budidaya aktif`
              )
            ) : (
              'Tambahkan lahan terlebih dahulu di Manajemen Lahan'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeFarm && (
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#e2e8f0] text-xs font-medium text-[#111827]">
              <span className="w-2 h-2 rounded-full bg-[#16a34a]" />
              Lahan Aktif: {activeFarm.name}
            </span>
          )}

          {activeCycle && (
            <button
              type="button"
              onClick={() => {
                setShowNewCycleForm(false);
                setEditingCycle((open) => {
                  if (!open) {
                    setVariety(activeCycle.variety);
                    setPlantingDate(activeCycle.planting_date);
                    setPlantNotes(activeCycle.plant_condition_notes || '');
                  }
                  return !open;
                });
              }}
              className="h-9 px-3.5 bg-white border border-[#cfdbe7] text-xs font-medium rounded-lg inline-flex items-center gap-1.5 hover:border-[#16a34a] hover:text-[#16a34a]"
            >
              <Sprout className="w-3.5 h-3.5" />
              <span>{editingCycle ? 'Tutup Edit' : 'Edit Siklus'}</span>
            </button>
          )}
          {activeFarm && (
            <button
              type="button"
              onClick={() => {
                setEditingCycle(false);
                setShowNewCycleForm((open) => !open);
              }}
              className="h-9 px-3.5 bg-[#16a34a] text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 hover:bg-[#15803d]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showNewCycleForm ? 'Tutup Form' : 'Siklus Baru'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Form edit siklus aktif atau buat siklus baru */}
      {activeFarm && (!activeCycle || showNewCycleForm || editingCycle) && (
        <form
          onSubmit={handleCreateCycleSubmit}
          className="bg-white rounded-xl border border-[#16a34a]/40 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#101318]">
                {editingCycle ? `Edit Siklus Aktif (${activeFarm.name})` : `Buat Siklus Budidaya Baru (${activeFarm.name})`}
              </h2>
              <p className="text-xs text-[#64758c] mt-0.5">
                {editingCycle ? 'Perbarui varietas, tanggal tanam, atau catatan kondisi tanaman pada siklus ini.' : 'Tentukan varietas dan tanggal tanam untuk menyusun jadwal budidaya padi.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">
                Varietas Padi
              </label>
              <input
                type="text"
                required
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder="Contoh: Inpari 32 HDB, Ciherang"
                className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">
                Tanggal Tanam
              </label>
              <input
                type="date"
                required
                value={plantingDate}
                onChange={(e) => setPlantingDate(e.target.value)}
                className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
            </div>

            {!editingCycle && <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">
                Fase Saat Ini
              </label>
              <select
                value={initialStage}
                onChange={(e) => setInitialStage(e.target.value as GrowthStage)}
                className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg bg-white focus:outline-none focus:border-[#16a34a]"
              >
                {GROWTH_STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <input
              type="text"
              value={plantNotes}
              onChange={(e) => setPlantNotes(e.target.value)}
              placeholder="Catatan kondisi tanaman/air (opsional)..."
              className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
            />

            {!editingCycle && <label className="inline-flex items-center gap-2 text-xs text-[#101318] cursor-pointer">
              <input
                type="checkbox"
                checked={autoGenerateTasks}
                onChange={(e) => setAutoGenerateTasks(e.target.checked)}
                className="rounded border-[#cfdbe7] text-[#16a34a] focus:ring-[#16a34a]"
              />
              <span>Buat 6 jadwal kegiatan awal otomatis (referensi Kementan RI)</span>
            </label>}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creatingCycle}
              className="h-9 px-4 bg-[#16a34a] text-white text-xs font-medium rounded-lg hover:bg-[#15803d] inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Sprout className="w-3.5 h-3.5" />
              <span>{creatingCycle ? 'Menyimpan...' : editingCycle ? 'Simpan Perubahan Siklus' : 'Mulai Siklus Budidaya'}</span>
            </button>
          </div>
        </form>
      )}

      {/* 7 Fase Pertumbuhan Padi (PRD Bagian 4.3) */}
      <div className="bg-white rounded-xl border border-[#e0e8f0] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <Sprout className="w-4 h-4 text-[#16a34a]" />
            <h2 className="text-sm font-semibold text-[#101318]">Fase Pertumbuhan Padi</h2>
            {activeCycle && currentHst !== null && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#f1f5f9] text-[#334155] text-[11px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
                {currentHst >= 0 ? `Umur ${currentHst} HST` : `H${currentHst} Menuju Tanam`}
                {estimatedStageInfo ? ` · Estimasi: ${estimatedStageInfo.label}` : ''}
              </span>
            )}
          </div>
          {activeCycle && (
            <div className="flex items-center gap-2">
              {estimatedStageKey &&
                estimatedStageKey !== activeCycle.current_growth_stage && (
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateCycleStage(activeCycle.id, estimatedStageKey)
                    }
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#cbd5e1] text-[11px] font-medium text-[#111827] hover:bg-[#f8fafc] transition-colors"
                  >
                    Sesuaikan ke {estimatedStageInfo?.label}
                  </button>
                )}
              <span className="text-[11px] text-[#64758c]">
                Klik fase untuk ubah manual
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {GROWTH_STAGES.map((stage, idx) => {
            const isCurrent = idx === currentStageIndex;
            const isDone = currentStageIndex >= 0 && idx < currentStageIndex;
            const dateWindow = activeCycle
              ? formatShortDateId(
                  activeCycle.planting_date,
                  stage.startHst,
                  stage.endHst
                )
              : '';
            return (
              <button
                key={stage.key}
                type="button"
                disabled={!activeCycle}
                onClick={() =>
                  activeCycle && void onUpdateCycleStage(activeCycle.id, stage.key)
                }
                className={`p-3 rounded-lg border text-left text-xs transition-colors disabled:opacity-60 ${
                  isCurrent
                    ? 'bg-white border-[#16a34a] border-l-4 text-[#111827] shadow-xs'
                    : isDone
                    ? 'bg-[#f8fafc] border-[#cfdbe7] text-[#101318] hover:border-[#94a3b8]'
                    : 'bg-white border-[#e0e8f0] text-[#64758c] hover:border-[#94a3b8]'
                }`}
              >
                <p className="font-semibold flex items-center justify-between gap-1">
                  <span>{idx + 1}. {stage.label}</span>
                  {isCurrent && <span className="w-2 h-2 rounded-full bg-[#16a34a] shrink-0" />}
                </p>
                <p className="text-[11px] opacity-80 mt-0.5">{stage.dayRange}</p>
                {dateWindow && (
                  <p className="text-[10px] font-medium opacity-75 mt-1">{dateWindow}</p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <section className="bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#101318] inline-flex items-center gap-2"><Sparkles className="w-4 h-4 text-[#16a34a]" /> Saran Kegiatan AI per Fase</h2>
            <p className="text-xs text-[#64758c] mt-1">Estimasi memakai kondisi tanaman, catatan lahan, dan luas lahan. Saran tersimpan dan dapat diputuskan sekali.</p>
          </div>
          <div className="flex gap-2">
            <select
              value={suggestionStage}
              onChange={(e) => setSuggestionStage(e.target.value as GrowthStage)}
              disabled={!activeCycle || suggestionLoading}
              className="h-9 px-3 text-xs border border-[#cfdbe7] rounded-lg bg-white disabled:opacity-60"
            >
              {GROWTH_STAGES.map((stage) => <option key={stage.key} value={stage.key}>{stage.label}</option>)}
            </select>
            <button type="button" disabled={!activeCycle || suggestionLoading} onClick={() => void requestSuggestion(suggestionStage)} className="h-9 px-3.5 bg-[#16a34a] text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 disabled:opacity-60">
              {suggestionLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}{suggestionLoading ? 'Memproses...' : 'Minta Saran'}
            </button>
          </div>
        </div>
        {suggestionError && <p className="text-xs text-red-600">{suggestionError}</p>}
        {suggestions.length > 0 && <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {suggestions.map((suggestion, index) => {
            const task = suggestion.newTasks?.[0];
            if (!task) return null;
            return <article key={suggestion.id} className="p-4 rounded-xl bg-[#f8fafc] border border-[#e0e8f0] space-y-2">
              <div className="flex flex-wrap justify-between gap-2"><div><p className="text-[11px] font-semibold text-[#16a34a]">Alternatif {index + 1} · {GROWTH_STAGES.find((s) => s.key === suggestion.growthStage)?.label} · Dibuat Gemini AI</p><p className="text-sm font-semibold text-[#101318] mt-0.5">{task.title}</p><p className="text-[11px] text-[#64758c]">{task.scheduled_date}</p></div><span className="text-sm font-semibold text-[#16a34a]">{formatRupiah(task.estimated_cost)}</span></div>
              <p className="text-xs text-[#586c85]">{task.description}</p><p className="text-[11px] text-[#586c85]">{suggestion.explanation}</p><p className={`text-[11px] font-medium ${suggestion.remainingBudgetAfter < 0 ? 'text-red-600' : 'text-[#16a34a]'}`}>Sisa anggaran setelah kegiatan: {formatRupiah(suggestion.remainingBudgetAfter)}</p>
              {suggestion.status === 'pending' ? <div className="flex flex-wrap gap-2 pt-1"><button type="button" disabled={suggestionLoading} onClick={() => void decideSuggestion(suggestion, 'approved')} className="px-3 py-2 rounded-lg bg-[#16a34a] text-white text-xs font-medium inline-flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" />Setujui & Buat Jadwal</button><button type="button" disabled={suggestionLoading} onClick={() => void decideSuggestion(suggestion, 'rejected')} className="px-3 py-2 rounded-lg bg-white border border-red-200 text-red-600 text-xs font-medium inline-flex items-center gap-1.5"><X className="w-3.5 h-3.5" />Buang</button></div> : <p className="text-xs font-medium text-[#64758c]">{suggestion.status === 'approved' ? 'Disetujui dan dibuat sebagai jadwal.' : 'Saran dibuang.'}</p>}
            </article>;
          })}
        </div>}
        <p className="text-[11px] text-[#64758c]">Referensi: <a className="text-[#16a34a] underline" href="https://repository.pertanian.go.id/server/api/core/bitstreams/66d729ac-1386-437e-b472-bc64d8a81084/content" target="_blank" rel="noreferrer">Panduan persemaian padi Kementan</a> · <a className="text-[#16a34a] underline" href="https://ppid.pertanian.go.id/doc/64/panduan-teknologi-budidaya-padi-sri.pdf" target="_blank" rel="noreferrer">Panduan teknologi budidaya padi SRI</a> · <a className="text-[#16a34a] underline" href="https://www.pertanian.go.id/" target="_blank" rel="noreferrer">Kementerian Pertanian</a></p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form Tambah Kegiatan Manual */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-4 h-fit"
        >
          <h2 className="text-sm font-semibold text-[#101318]">Tambah Kegiatan Manual</h2>

          <div>
            <label className="block text-xs font-medium text-[#101318] mb-1">Nama Kegiatan</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Penyemprotan Fungisida"
              className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#101318] mb-1">Jenis Kegiatan</label>
            <select
              value={taskType}
              onChange={(e) => setTaskType(e.target.value as FarmTask['task_type'])}
              className="w-full h-9 px-3 text-sm border border-[#cfdbe7] rounded-lg bg-white focus:outline-none focus:border-[#16a34a]"
            >
              <option value="persiapan_lahan">Persiapan Lahan</option>
              <option value="persemaian">Persemaian</option>
              <option value="penanaman">Penanaman</option>
              <option value="pemupukan">Pemupukan</option>
              <option value="pengairan">Pengairan</option>
              <option value="pemeliharaan">Pemeliharaan</option>
              <option value="panen">Panen</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">Tanggal</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-9 px-2.5 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#101318] mb-1">Estimasi (Rp)</label>
              <input
                type="number"
                min="0"
                step="10000"
                required
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full h-9 px-2.5 text-sm border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!activeCycle || addingTask}
            className="w-full inline-flex items-center justify-center gap-2 h-10 bg-[#16a34a] text-white text-sm font-medium rounded-lg hover:bg-[#15803d] transition-colors disabled:opacity-60"
          >
            {addingTask ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>{addingTask ? 'Menambahkan...' : 'Tambah ke Jadwal'}</span>
          </button>
        </form>

        {/* Daftar Kegiatan */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-[#101318]">Daftar Jadwal Kegiatan</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#64758c]">
              <CalendarDays className="w-4 h-4" />
              {cycleTasks.length} kegiatan
            </span>
          </div>

          <div className="space-y-2.5">
            {cycleTasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#64758c]">
                {activeCycle
                  ? 'Belum ada kegiatan di siklus ini. Tambahkan kegiatan dari form di sebelah kiri.'
                  : 'Buat siklus budidaya terlebih dahulu di atas untuk mulai menyusun jadwal.'}
              </div>
            ) : (
              cycleTasks.map((task) => {
                const badge = STATUS_BADGE[task.status];
                const isCompleting = completionTaskId === task.id;
                const isEditing = editingTaskId === task.id;
                const isDeleting = deleteTaskId === task.id;
                const isLocked = task.status === 'completed';
                return (
                  <div
                    key={task.id}
                    className={`p-4 rounded-xl border transition-colors flex flex-col gap-3 ${
                      isCompleting || isEditing || isDeleting
                        ? 'bg-white border-[#16a34a]/50 shadow-xs'
                        : 'bg-[#f8fafc] border-[#e0e8f0]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#101318]">{task.title}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#64758c]">{task.description}</p>
                        <p className="text-xs text-[#586c85] inline-flex items-center gap-1.5 flex-wrap">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {task.status === 'completed' ? 'Pelaksanaan' : 'Jadwal'}: {task.scheduled_date}
                          </span>
                          <span>· Estimasi: {formatRupiah(task.estimated_cost)}</span>
                          {task.actual_cost !== null && (
                            <span className="font-medium text-[#16a34a]">
                              · Aktual: {formatRupiah(task.actual_cost)}
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isLocked && (
                          <>
                            <button
                              type="button"
                              onClick={() => isEditing ? setEditingTaskId(null) : openTaskEditor(task)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                                isEditing
                                  ? 'bg-[#111827] border-[#111827] text-white'
                                  : 'bg-white border-[#cfdbe7] text-[#101318] hover:border-[#16a34a] hover:text-[#16a34a]'
                              }`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>{isEditing ? 'Tutup Edit' : 'Edit'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteTaskId(isDeleting ? null : task.id);
                                setTaskActionError('');
                                setEditingTaskId(null);
                                setCompletionTaskId(null);
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                                isDeleting
                                  ? 'bg-red-600 border-red-600 text-white'
                                  : 'bg-white border-red-200 text-red-600 hover:bg-red-50'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{isDeleting ? 'Batal Hapus' : 'Hapus'}</span>
                            </button>
                          </>
                        )}
                        {task.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() =>
                              isCompleting ? setCompletionTaskId(null) : openCompletionForm(task)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                              isCompleting
                                ? 'bg-[#111827] border-[#111827] text-white'
                                : 'bg-white border-[#cfdbe7] text-[#101318] hover:border-[#16a34a] hover:text-[#16a34a]'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isCompleting ? 'Tutup Form' : 'Tandai Selesai'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing && (
                      <form onSubmit={handleSaveTask} className="w-full rounded-lg bg-[#f8fafc] border border-[#e0e8f0] p-3.5 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <label className="block text-xs font-medium text-[#101318]">
                            Nama Kegiatan
                            <input
                              type="text"
                              required
                              maxLength={160}
                              value={editTitle}
                              onChange={(event) => setEditTitle(event.target.value)}
                              className="mt-1 w-full h-9 px-2.5 text-sm bg-white border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
                            />
                          </label>
                          <label className="block text-xs font-medium text-[#101318]">
                            Jenis Kegiatan
                            <select
                              value={editTaskType}
                              onChange={(event) => setEditTaskType(event.target.value as FarmTask['task_type'])}
                              className="mt-1 w-full h-9 px-2.5 text-sm bg-white border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
                            >
                              {[
                                ['persiapan_lahan', 'Persiapan Lahan'],
                                ['persemaian', 'Persemaian'],
                                ['penanaman', 'Penanaman'],
                                ['pemupukan', 'Pemupukan'],
                                ['pengairan', 'Pengairan'],
                                ['pemeliharaan', 'Pemeliharaan'],
                                ['panen', 'Panen'],
                                ['lainnya', 'Lainnya'],
                              ].map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                          </label>
                          <label className="block text-xs font-medium text-[#101318]">
                            Tanggal Jadwal
                            <input
                              type="date"
                              required
                              value={editDate}
                              onChange={(event) => setEditDate(event.target.value)}
                              className="mt-1 w-full h-9 px-2.5 text-sm bg-white border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
                            />
                          </label>
                          <label className="block text-xs font-medium text-[#101318]">
                            Estimasi Biaya (Rp)
                            <input
                              type="number"
                              min="0"
                              step="1000"
                              required
                              value={editCost}
                              onChange={(event) => setEditCost(event.target.value)}
                              className="mt-1 w-full h-9 px-2.5 text-sm bg-white border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
                            />
                          </label>
                        </div>
                        <label className="block text-xs font-medium text-[#101318]">
                          Keterangan
                          <textarea
                            rows={2}
                            maxLength={500}
                            value={editDescription}
                            onChange={(event) => setEditDescription(event.target.value)}
                            className="mt-1 w-full p-2.5 text-sm bg-white border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
                          />
                        </label>
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => setEditingTaskId(null)} disabled={savingTask} className="h-9 px-3 rounded-lg bg-white border border-[#cfdbe7] text-xs font-medium text-[#586c85]">Batal</button>
                          <button type="submit" disabled={savingTask} className="h-9 px-3.5 rounded-lg bg-[#16a34a] text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60">
                            {savingTask && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            {savingTask ? 'Menyimpan...' : 'Simpan Perubahan'}
                          </button>
                        </div>
                        {taskActionError && <p className="text-xs text-red-600">{taskActionError}</p>}
                      </form>
                    )}

                    {isDeleting && (
                      <div className="w-full rounded-lg bg-red-50 border border-red-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs text-red-700">
                          Hapus permanen kegiatan <strong>{task.title}</strong>? Tindakan ini tidak dapat dibatalkan.
                        </p>
                        <div className="flex gap-2 shrink-0">
                          <button type="button" onClick={() => setDeleteTaskId(null)} disabled={deletingTask} className="h-9 px-3 rounded-lg bg-white border border-[#cfdbe7] text-xs font-medium text-[#586c85]">Batal</button>
                          <button type="button" onClick={() => void handleDeleteTask(task.id)} disabled={deletingTask} className="h-9 px-3.5 rounded-lg bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60">
                            {deletingTask && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            {deletingTask ? 'Menghapus...' : 'Ya, Hapus Kegiatan'}
                          </button>
                        </div>
                      </div>
                    )}
                    {isLocked && <p className="text-[11px] text-[#64758c]">Kegiatan selesai dikunci agar catatan biaya aktual tetap terjaga.</p>}

                    {isCompleting && (
                      <form
                        onSubmit={handleCompleteTask}
                        className="animate-fade-in-up w-full rounded-lg bg-[#f8fafc] border border-[#e0e8f0] p-3.5 grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end"
                      >
                        <label className="block text-xs font-medium text-[#101318]">
                          Tanggal Pelaksanaan
                          <input
                            type="date"
                            required
                            value={actualDate}
                            onChange={(event) => setActualDate(event.target.value)}
                            className="mt-1 w-full h-9 px-2.5 text-sm bg-white border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
                          />
                        </label>
                        <label className="block text-xs font-medium text-[#101318]">
                          Biaya Aktual (Rp)
                          <input
                            type="number"
                            min="0"
                            step="1000"
                            required
                            value={actualCost}
                            onChange={(event) => setActualCost(event.target.value)}
                            className="mt-1 w-full h-9 px-2.5 text-sm bg-white border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
                          />
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={completingTask}
                            className="h-9 px-3.5 rounded-lg bg-[#16a34a] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#15803d] transition-colors disabled:opacity-60"
                          >
                            {completingTask && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            <span>{completingTask ? 'Menyimpan...' : 'Simpan Realisasi'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={completingTask}
                            onClick={() => setCompletionTaskId(null)}
                            className="h-9 px-3 rounded-lg bg-white border border-[#cfdbe7] text-xs font-medium text-[#586c85] hover:bg-slate-50 disabled:opacity-60"
                          >
                            Batal
                          </button>
                        </div>
                        {completionError && (
                          <p className="sm:col-span-3 text-xs text-red-600">{completionError}</p>
                        )}
                      </form>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
