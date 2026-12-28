import { useState, type FormEvent } from 'react';
import { CalendarDays, CheckCircle2, Clock, Plus, Sprout } from 'lucide-react';
import type { CropCycle, Farm, FarmTask, TaskStatus } from '../types/agrovana';
import { formatRupiah, GROWTH_STAGES } from '../data/mockData';

interface SchedulePageProps {
  farms: Farm[];
  cycles: CropCycle[];
  tasks: FarmTask[];
  onAddTask: (task: Omit<FarmTask, 'id'>) => void;
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => void;
}

const STATUS_BADGE: Record<TaskStatus, { label: string; className: string }> = {
  pending: { label: 'Terjadwal', className: 'bg-slate-100 text-slate-700' },
  in_progress: { label: 'Berlangsung', className: 'bg-sky-50 text-sky-700' },
  completed: { label: 'Selesai', className: 'bg-[#edfdf4] text-[#16a34a]' },
  rescheduled: { label: 'Dijadwal Ulang AI', className: 'bg-amber-50 text-amber-700' },
  cancelled: { label: 'Dibatalkan', className: 'bg-red-50 text-red-600' },
};

export function SchedulePage({
  farms,
  cycles,
  tasks,
  onAddTask,
  onUpdateTaskStatus,
}: SchedulePageProps) {
  const activeCycle = cycles[0];
  const activeFarm = farms.find((f) => f.id === activeCycle?.farm_id);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2027-01-05');
  const [cost, setCost] = useState('350000');
  const [taskType, setTaskType] = useState<FarmTask['task_type']>('pemeliharaan');

  const currentStageIndex = GROWTH_STAGES.findIndex(
    (s) => s.key === activeCycle?.current_growth_stage
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !activeCycle) return;
    onAddTask({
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
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#101318]">Jadwal & Siklus Budidaya</h1>
          <p className="text-sm text-[#64758c] mt-0.5">
            {activeFarm?.name} · Varietas <span className="font-medium text-[#101318]">{activeCycle?.variety}</span> (Tanam: {activeCycle?.planting_date})
          </p>
        </div>
      </div>

      {/* 7 Fase Pertumbuhan Padi (PRD Bagian 4.3) */}
      <div className="bg-white rounded-xl border border-[#e0e8f0] p-5">
        <div className="flex items-center gap-2 mb-4">
          <Sprout className="w-4 h-4 text-[#16a34a]" />
          <h2 className="text-sm font-semibold text-[#101318]">Fase Pertumbuhan Padi</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {GROWTH_STAGES.map((stage, idx) => {
            const isCurrent = idx === currentStageIndex;
            const isDone = idx < currentStageIndex;
            return (
              <div
                key={stage.key}
                className={`p-3 rounded-lg border text-xs transition-colors ${
                  isCurrent
                    ? 'bg-[#edfdf4] border-[#16a34a] text-[#16a34a]'
                    : isDone
                    ? 'bg-[#f8fafc] border-[#cfdbe7] text-[#101318]'
                    : 'bg-white border-[#e0e8f0] text-[#64758c]'
                }`}
              >
                <p className="font-semibold">
                  {idx + 1}. {stage.label}
                </p>
                <p className="text-[11px] opacity-80 mt-0.5">{stage.dayRange}</p>
              </div>
            );
          })}
        </div>
      </div>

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
            className="w-full inline-flex items-center justify-center gap-2 h-10 bg-[#16a34a] text-white text-sm font-medium rounded-lg hover:bg-[#15803d] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah ke Jadwal</span>
          </button>
        </form>

        {/* Daftar Kegiatan */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-[#101318]">Daftar Jadwal Kegiatan</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#64758c]">
              <CalendarDays className="w-4 h-4" />
              {tasks.length} kegiatan
            </span>
          </div>

          <div className="space-y-2.5">
            {tasks.map((task) => {
              const badge = STATUS_BADGE[task.status];
              return (
                <div
                  key={task.id}
                  className="p-4 rounded-xl bg-[#f8fafc] border border-[#e0e8f0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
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
                    <p className="text-xs text-[#586c85] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {task.scheduled_date} · Estimasi: {formatRupiah(task.estimated_cost)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {task.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTaskStatus(task.id, 'completed')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#cfdbe7] text-xs font-medium text-[#101318] hover:border-[#16a34a] hover:text-[#16a34a] transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Tandai Selesai</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
