import type {
  CropCycle,
  Farm,
  FarmTask,
  PlanProposal,
  ToolCallLog,
  WeatherForecastDay,
} from '../types/agrovana';

function addDaysIso(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function extractBudgetFromPrompt(prompt: string): number | null {
  const jutaMatch = prompt.match(/(\d+(?:[.,]\d+)?)\s*(?:juta|jt)\b/i);
  if (jutaMatch) {
    const val = Number(jutaMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0) return Math.round(val * 1_000_000);
  }
  const rpMatch = prompt.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{6,9})/i);
  if (rpMatch) {
    const clean = Number(rpMatch[1].replace(/[.,]/g, ''));
    if (Number.isFinite(clean) && clean >= 100_000) return clean;
  }
  return null;
}

function extractDateFromPrompt(prompt: string): string | null {
  const match = prompt.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  return match ? match[1] : null;
}

function extractVarietyFromPrompt(prompt: string): string | null {
  const match = prompt.match(/varietas\s+([a-z0-9\s-]+?)(?=\s+(?:tanam|tanggal|dengan|untuk|,|\.)|$)/i);
  return match ? match[1].trim() : null;
}

export function runLocalAgentFallback(params: {
  prompt: string;
  activeFarm?: Farm;
  activeCycle?: CropCycle;
  tasks: FarmTask[];
  totalBudget: number;
  weather: WeatherForecastDay[];
}): {
  reply: string;
  toolLogs: ToolCallLog[];
  proposal: PlanProposal | null;
} {
  const { prompt, activeFarm, activeCycle, tasks, totalBudget, weather } = params;
  const now = Date.now();

  if (!activeFarm) {
    return {
      reply:
        'Belum ada data lahan yang terdaftar. Silakan tambahkan lahan terlebih dahulu pada menu Manajemen Lahan.',
      toolLogs: [
        {
          id: `tc-${now}-1`,
          toolName: 'get_farm_data',
          status: 'completed',
          summary: 'Memuat 0 data lahan petani',
          durationMs: 25,
        },
      ],
      proposal: null,
    };
  }

  const promptBudget = extractBudgetFromPrompt(prompt);
  const promptDate = extractDateFromPrompt(prompt);
  const promptVariety = extractVarietyFromPrompt(prompt);

  const asksInitialPlan =
    /buat(kan)?\s+(semua\s+)?jadwal|dari\s+(awal|persiapan)|rencana\s+awal|sampai\s+panen/i.test(
      prompt
    ) ||
    !activeCycle ||
    tasks.length === 0;

  if (asksInitialPlan) {
    const budget = promptBudget ?? (totalBudget > 0 ? totalBudget : 5_000_000);
    const variety = promptVariety || activeCycle?.variety || 'Inpari 32 HDB';
    const plantingDate =
      promptDate || activeCycle?.planting_date || new Date().toISOString().slice(0, 10);

    const allocatable = Math.round(budget * 0.9);
    const templates: Array<{
      title: string;
      description: string;
      task_type: FarmTask['task_type'];
      offsetDays: number;
      weight: number;
    }> = [
      {
        title: 'Olah Tanah & Perbaikan Pematang',
        description: 'Pembajakan traktor, pelumpuran, dan perataan lahan sebelum tanam.',
        task_type: 'persiapan_lahan',
        offsetDays: -10,
        weight: 0.18,
      },
      {
        title: `Persemaian Bibit ${variety}`,
        description: 'Penyiapan bedengan semai dan pemeliharaan bibit hingga siap tanam.',
        task_type: 'persemaian',
        offsetDays: -18,
        weight: 0.12,
      },
      {
        title: `Penanaman Bibit ${variety}`,
        description: 'Tanam pindah sistem jajar legowo 2:1 sesuai anjuran Kementan RI.',
        task_type: 'penanaman',
        offsetDays: 0,
        weight: 0.2,
      },
      {
        title: 'Pemupukan Susulan I (Urea + NPK)',
        description: 'Aplikasi pupuk susulan fase vegetatif awal (14–21 HST).',
        task_type: 'pemupukan',
        offsetDays: 18,
        weight: 0.16,
      },
      {
        title: 'Penyiangan Gulma & Pengaturan Air',
        description: 'Pengendalian gulma mekanis dan pemeriksaan saluran drainase.',
        task_type: 'pemeliharaan',
        offsetDays: 24,
        weight: 0.08,
      },
      {
        title: 'Pemupukan Susulan II & Pengamatan OPT',
        description: 'Pemupukan fase primordia dan pemantauan hama/penyakit terpadu.',
        task_type: 'pemupukan',
        offsetDays: 40,
        weight: 0.14,
      },
      {
        title: 'Panen & Pascapanen Padi',
        description: 'Panen saat 90–95% bulir menguning dan penanganan gabah kering panen.',
        task_type: 'panen',
        offsetDays: 110,
        weight: 0.12,
      },
    ];

    const cycleId = activeCycle?.id || `cycle-${now}`;
    const newCycle: CropCycle = activeCycle || {
      id: cycleId,
      farm_id: activeFarm.id,
      variety,
      planting_date: plantingDate,
      current_growth_stage: 'persiapan_lahan',
      status: 'planned',
      plant_condition_notes: `Disusun dengan anggaran Rp ${budget.toLocaleString('id-ID')}.`,
    };

    const newTasks: Array<Omit<FarmTask, 'id'>> = templates.map((tpl) => ({
      crop_cycle_id: cycleId,
      title: tpl.title,
      description: tpl.description,
      task_type: tpl.task_type,
      scheduled_date: addDaysIso(plantingDate, tpl.offsetDays),
      estimated_cost:
        budget >= 100_000
          ? Math.round((allocatable * tpl.weight) / 10_000) * 10_000
          : Math.round(allocatable * tpl.weight),
      actual_cost: null,
      status: 'pending',
    }));

    const totalAllocated = newTasks.reduce((s, t) => s + t.estimated_cost, 0);
    const remainingReserve = Math.max(0, budget - totalAllocated);

    const proposal: PlanProposal = {
      id: `prop-${now}`,
      status: 'pending',
      proposalType: 'initial_plan',
      explanation: `Rencana budidaya padi ${variety} untuk ${activeFarm.name} (tanam ${plantingDate}) telah disusun dari Persiapan Lahan hingga Panen (7 kegiatan) dengan alokasi biaya Rp ${totalAllocated.toLocaleString(
        'id-ID'
      )} dari total anggaran Rp ${budget.toLocaleString(
        'id-ID'
      )} (cadangan adaptasi Rp ${remainingReserve.toLocaleString('id-ID')}).`,
      budgetImpact: totalAllocated,
      remainingBudgetAfter: remainingReserve,
      changes: [],
      newBudget: budget,
      newCycle,
      newTasks,
      createdAt: new Date().toISOString(),
    };

    return {
      reply: `Saya telah menyusun rencana jadwal budidaya lengkap (7 tahapan dari Persiapan Lahan sampai Panen) untuk ${activeFarm.name} sesuai anggaran Rp ${budget.toLocaleString(
        'id-ID'
      )}. Silakan tinjau dan klik "Setujui & Simpan Jadwal" pada panel Proposal Comparison di sebelah kanan.`,
      toolLogs: [
        {
          id: `tc-${now}-1`,
          toolName: 'get_farm_data',
          status: 'completed',
          summary: `Memuat lahan ${activeFarm.name} (${activeFarm.area_hectares} ha)`,
          durationMs: 32,
        },
        {
          id: `tc-${now}-2`,
          toolName: 'get_weather_forecast',
          status: 'completed',
          summary: `Cuaca (${weather[0]?.source ?? 'BMKG'}): ${weather.length} hari prakiraan`,
          durationMs: 64,
        },
        {
          id: `tc-${now}-3`,
          toolName: 'generate_initial_plan',
          status: 'completed',
          summary: `Menyusun 7 kegiatan & alokasi anggaran Rp ${budget.toLocaleString('id-ID')} (pending approval)`,
          durationMs: 95,
        },
      ],
      proposal,
    };
  }

  // Reschedule evaluation against weather
  const forecastMap = new Map(weather.map((w) => [w.date, w]));
  const pendingTasks = tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress');
  const changes = pendingTasks
    .map((task) => {
      const w = forecastMap.get(task.scheduled_date);
      if (w && w.precipitationMm >= 15 && (task.task_type === 'pemupukan' || task.task_type === 'pemeliharaan' || task.task_type === 'panen')) {
        const dryDay = weather.find((d) => d.date > task.scheduled_date && d.precipitationMm < 10);
        const newDate = dryDay ? dryDay.date : addDaysIso(task.scheduled_date, 2);
        return {
          taskId: task.id,
          taskTitle: task.title,
          oldDate: task.scheduled_date,
          newDate,
          oldCost: task.estimated_cost,
          newCost: task.estimated_cost,
          reason: `Curah hujan ${w.precipitationMm} mm/hari (${w.condition}) berisiko mengganggu efektivitas kegiatan.`,
        };
      }
      return null;
    })
    .filter((c): c is NonNullable<typeof c> => c !== null);

  const totalSpentAndPlanned = tasks
    .filter((t) => t.status !== 'cancelled')
    .reduce((s, t) => s + t.estimated_cost, 0);
  const remaining = Math.max(0, totalBudget - totalSpentAndPlanned);

  const proposal: PlanProposal | null =
    changes.length > 0
      ? {
          id: `prop-${now}`,
          status: 'pending',
          proposalType: 'reschedule',
          explanation: `Ditemukan ${changes.length} kegiatan pada ${activeFarm.name} yang berisiko terdampak hujan. Disarankan penyesuaian tanggal ke jendela cuaca yang lebih aman tanpa menambah biaya.`,
          budgetImpact: 0,
          remainingBudgetAfter: remaining,
          changes,
          createdAt: new Date().toISOString(),
        }
      : null;

  return {
    reply: proposal
      ? `Ditemukan ${changes.length} kegiatan yang berisiko terdampak hujan di ${activeFarm.name}. Silakan tinjau dan setujui usulan di panel Proposal Comparison.`
      : `Saya telah memeriksa ${pendingTasks.length} kegiatan terjadwal di ${activeFarm.name} terhadap prakiraan cuaca dan sisa anggaran (Rp ${remaining.toLocaleString('id-ID')}). Saat ini seluruh jadwal aman untuk dilaksanakan.`,
    toolLogs: [
      {
        id: `tc-${now}-1`,
        toolName: 'get_farm_data',
        status: 'completed',
        summary: `Memuat lahan ${activeFarm.name}`,
        durationMs: 28,
      },
      {
        id: `tc-${now}-2`,
        toolName: 'get_farm_schedule',
        status: 'completed',
        summary: `Mengambil ${tasks.length} kegiatan jadwal budidaya`,
        durationMs: 31,
      },
      {
        id: `tc-${now}-3`,
        toolName: 'get_weather_forecast',
        status: 'completed',
        summary: `Memeriksa ${weather.length} hari prakiraan cuaca`,
        durationMs: 42,
      },
      {
        id: `tc-${now}-4`,
        toolName: 'evaluate_schedule',
        status: 'completed',
        summary: `Evaluasi ${pendingTasks.length} kegiatan: ${changes.length} terdampak`,
        durationMs: 55,
      },
      {
        id: `tc-${now}-5`,
        toolName: 'check_budget',
        status: 'completed',
        summary: `Sisa anggaran: Rp ${remaining.toLocaleString('id-ID')}`,
        durationMs: 22,
      },
    ],
    proposal,
  };
}
