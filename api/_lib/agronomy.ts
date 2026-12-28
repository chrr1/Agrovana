import type {
  FarmTask,
  GrowthStage,
  ProposalChangeItem,
  WeatherForecastDay,
} from '../../src/types/agrovana.js';

export interface AgronomicRuleReference {
  source: string;
  ruleCode: string;
  description: string;
}

export interface TaskEvaluationItem {
  taskId: string;
  taskTitle: string;
  taskType: FarmTask['task_type'];
  scheduledDate: string;
  weatherOnDate: WeatherForecastDay | null;
  riskLevel: 'low' | 'medium' | 'high' | 'unknown';
  impactSummary: string;
  recommendedAction: 'keep' | 'delay' | 'adjust_cost' | 'monitor';
  suggestedDate: string;
  suggestedCost: number;
  reference: AgronomicRuleReference;
}

export interface BudgetSummary {
  totalBudget: number;
  spentActual: number;
  committedPending: number;
  totalProjected: number;
  remainingBudget: number;
  isWithinBudget: boolean;
}

export const GROWTH_STAGE_ORDER: GrowthStage[] = [
  'persiapan_lahan',
  'persemaian',
  'penanaman',
  'vegetatif',
  'reproduktif',
  'pematangan',
  'panen',
];

export function addDaysIso(dateStr: string, days: number): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return dateStr;
  }
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Finds the next forecast day with precipitation below threshold,
 * or falls back to +2 days if no dry window exists in the forecast horizon.
 */
function findSaferDate(
  currentDate: string,
  forecast: WeatherForecastDay[],
  maxPrecipitationMm: number
): string {
  const sorted = [...forecast]
    .filter((d) => d.date > currentDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  const dryDay = sorted.find((d) => d.precipitationMm < maxPrecipitationMm);
  if (dryDay) {
    return dryDay.date;
  }
  return addDaysIso(currentDate, 2);
}

/**
 * Deterministic agronomic evaluation of pending/in_progress farm tasks
 * against weather forecast data. References Kementan RI / Balitbangtan / FAO.
 */
export function evaluateTasksAgainstWeather(
  tasks: FarmTask[],
  forecast: WeatherForecastDay[]
): TaskEvaluationItem[] {
  const forecastMap = new Map(forecast.map((f) => [f.date, f]));

  return tasks
    .filter((t) => t.status === 'pending' || t.status === 'in_progress' || t.status === 'rescheduled')
    .map((task) => {
      const weather = forecastMap.get(task.scheduled_date) || null;

      if (!weather) {
        return {
          taskId: task.id,
          taskTitle: task.title,
          taskType: task.task_type,
          scheduledDate: task.scheduled_date,
          weatherOnDate: null,
          riskLevel: 'unknown',
          impactSummary:
            'Data prakiraan cuaca untuk tanggal ini belum tersedia (di luar jangkauan prakiraan 5–7 hari).',
          recommendedAction: 'monitor',
          suggestedDate: task.scheduled_date,
          suggestedCost: task.estimated_cost,
          reference: {
            source: 'Kementerian Pertanian RI — Kalender Tanam Terpadu (Katam)',
            ruleCode: 'KATAM-MON-01',
            description: 'Pemantauan berkala dilakukan hingga jendela prakiraan tersedia.',
          },
        };
      }

      const rain = weather.precipitationMm;

      if (task.task_type === 'pemupukan' && rain >= 15) {
        const saferDate = findSaferDate(task.scheduled_date, forecast, 10);
        return {
          taskId: task.id,
          taskTitle: task.title,
          taskType: task.task_type,
          scheduledDate: task.scheduled_date,
          weatherOnDate: weather,
          riskLevel: 'high',
          impactSummary: `Curah hujan ${rain} mm/hari (${weather.condition}) berisiko menyebabkan pencucian pupuk (leaching) dan limpasan permukaan.`,
          recommendedAction: 'delay',
          suggestedDate: saferDate,
          suggestedCost: task.estimated_cost,
          reference: {
            source: 'Balai Besar Penelitian Tanaman Padi (BB Padi) — Kementan RI',
            ruleCode: 'BBPADI-FERT-02',
            description:
              'Aplikasi pupuk susulan (Urea/NPK) sebaiknya ditunda bila curah hujan >= 15 mm/hari untuk mencegah kehilangan hara.',
          },
        };
      }

      if (task.task_type === 'pengairan' && rain >= 10) {
        const reducedCost = Math.max(0, Math.round(task.estimated_cost * 0.3));
        return {
          taskId: task.id,
          taskTitle: task.title,
          taskType: task.task_type,
          scheduledDate: task.scheduled_date,
          weatherOnDate: weather,
          riskLevel: 'medium',
          impactSummary: `Curah hujan ${rain} mm/hari mencukupi kebutuhan air alami; pengairan pompa dapat dikurangi untuk menghemat biaya.`,
          recommendedAction: 'adjust_cost',
          suggestedDate: task.scheduled_date,
          suggestedCost: reducedCost,
          reference: {
            source: 'FAO Rice Crop Calendar & Kementan Irigasi Hemat Air (AWD)',
            ruleCode: 'FAO-IRR-04',
            description:
              'Manfaatkan curah hujan efektif >= 10 mm/hari dan alihkan fokus ke pemeriksaan saluran drainase.',
          },
        };
      }

      if (task.task_type === 'pemeliharaan' && rain >= 18) {
        const saferDate = findSaferDate(task.scheduled_date, forecast, 12);
        return {
          taskId: task.id,
          taskTitle: task.title,
          taskType: task.task_type,
          scheduledDate: task.scheduled_date,
          weatherOnDate: weather,
          riskLevel: 'medium',
          impactSummary: `Hujan ${rain} mm/hari menurunkan efektivitas penyiangan/pengendalian OPT.`,
          recommendedAction: 'delay',
          suggestedDate: saferDate,
          suggestedCost: task.estimated_cost,
          reference: {
            source: 'Pedoman Pengendalian Hama Terpadu (PHT) Padi — Kementan RI',
            ruleCode: 'PHT-MAINT-03',
            description:
              'Pemeliharaan mekanis dan aplikasi pengendalian OPT membutuhkan kondisi tidak hujan lebat.',
          },
        };
      }

      if (task.task_type === 'panen' && rain >= 20) {
        const saferDate = findSaferDate(task.scheduled_date, forecast, 10);
        return {
          taskId: task.id,
          taskTitle: task.title,
          taskType: task.task_type,
          scheduledDate: task.scheduled_date,
          weatherOnDate: weather,
          riskLevel: 'high',
          impactSummary: `Hujan lebat ${rain} mm/hari berisiko meningkatkan kadar air gabah dan susut panen.`,
          recommendedAction: 'delay',
          suggestedDate: saferDate,
          suggestedCost: task.estimated_cost,
          reference: {
            source: 'Standar Pascapanen Padi — Kementerian Pertanian RI',
            ruleCode: 'POST-HARV-01',
            description:
              'Panen sebaiknya dilakukan pada kondisi cerah/berawan untuk menjaga mutu gabah kering panen.',
          },
        };
      }

      return {
        taskId: task.id,
        taskTitle: task.title,
        taskType: task.task_type,
        scheduledDate: task.scheduled_date,
        weatherOnDate: weather,
        riskLevel: 'low',
        impactSummary: `Kondisi cuaca (${weather.condition}, hujan ${rain} mm) aman untuk pelaksanaan kegiatan.`,
        recommendedAction: 'keep',
        suggestedDate: task.scheduled_date,
        suggestedCost: task.estimated_cost,
        reference: {
          source: 'Kementerian Pertanian RI — Panduan Budidaya Padi Sawah',
          ruleCode: 'PADI-STD-01',
          description: 'Kegiatan dapat dilaksanakan sesuai jadwal.',
        },
      };
    });
}

export function calculateBudgetSummary(
  tasks: FarmTask[],
  totalBudget: number,
  proposedChanges: ProposalChangeItem[] = []
): BudgetSummary {
  const changeMap = new Map(proposedChanges.map((c) => [c.taskId, c]));

  let spentActual = 0;
  let committedPending = 0;

  for (const task of tasks) {
    if (task.status === 'cancelled') continue;
    if (task.status === 'completed') {
      spentActual += task.actual_cost ?? task.estimated_cost;
    } else {
      const override = changeMap.get(task.id);
      committedPending += override ? override.newCost : task.estimated_cost;
    }
  }

  const totalProjected = spentActual + committedPending;
  const remainingBudget = totalBudget - totalProjected;

  return {
    totalBudget,
    spentActual,
    committedPending,
    totalProjected,
    remainingBudget,
    isWithinBudget: remainingBudget >= 0,
  };
}

export interface PlanValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  budgetSummary: BudgetSummary;
}

export function validatePlanProposal(
  tasks: FarmTask[],
  totalBudget: number,
  plantingDate: string,
  changes: ProposalChangeItem[]
): PlanValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const seenIds = new Set<string>();
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  for (const change of changes) {
    if (seenIds.has(change.taskId)) {
      errors.push(`Duplikasi perubahan untuk tugas ${change.taskId}.`);
    }
    seenIds.add(change.taskId);

    const existing = taskMap.get(change.taskId);
    if (!existing) {
      errors.push(`Tugas dengan ID ${change.taskId} tidak ditemukan dalam siklus budidaya.`);
      continue;
    }

    if (existing.status === 'completed' || existing.status === 'cancelled') {
      errors.push(
        `Tugas "${existing.title}" sudah berstatus ${existing.status} sehingga tidak dapat dijadwalkan ulang.`
      );
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(change.newDate)) {
      errors.push(`Format tanggal baru untuk "${existing.title}" tidak valid (${change.newDate}).`);
    } else if (
      existing.task_type !== 'persiapan_lahan' &&
      existing.task_type !== 'persemaian' &&
      change.newDate < plantingDate
    ) {
      warnings.push(
        `Tanggal baru "${existing.title}" (${change.newDate}) lebih awal dari tanggal tanam (${plantingDate}).`
      );
    }

    if (change.newCost < 0) {
      errors.push(`Estimasi biaya untuk "${existing.title}" tidak boleh negatif.`);
    }
  }

  const budgetSummary = calculateBudgetSummary(tasks, totalBudget, changes);
  if (!budgetSummary.isWithinBudget) {
    errors.push(
      `Total proyeksi biaya (Rp ${budgetSummary.totalProjected.toLocaleString('id-ID')}) melebihi batas anggaran (Rp ${totalBudget.toLocaleString('id-ID')}).`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    budgetSummary,
  };
}
