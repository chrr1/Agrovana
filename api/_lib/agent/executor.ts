import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CropCycle,
  Farm,
  FarmTask,
  PlanProposal,
  ProposalChangeItem,
  ToolCallLog,
  WeatherForecastDay,
} from '../../../src/types/agrovana.js';
import {
  buildInitialRicePlan,
  calculateBudgetSummary,
  evaluateTasksAgainstWeather,
  validatePlanProposal,
} from '../agronomy.js';
import { getWeatherForFarm } from '../weather.js';

export interface AgentExecutionContext {
  userId: string;
  isDemo: boolean;
  agentRunId: string;
  adminClient: SupabaseClient | null;
  demoState?: {
    farms: Farm[];
    cycles: CropCycle[];
    tasks: FarmTask[];
    totalBudget: number;
  };
  /** Mutable state accumulated during the run */
  cachedForecast?: WeatherForecastDay[];
  latestProposal?: PlanProposal;
  toolLogs: ToolCallLog[];
}

export class AgentToolExecutor {
  private ctx: AgentExecutionContext;

  constructor(ctx: AgentExecutionContext) {
    this.ctx = ctx;
  }

  async execute(
    toolName: string,
    args: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const startedAt = Date.now();
    try {
      const result = await this.dispatch(toolName, args);
      const durationMs = Math.max(1, Date.now() - startedAt);
      this.ctx.toolLogs.push({
        id: `tc-${Date.now()}-${this.ctx.toolLogs.length + 1}`,
        toolName,
        status: 'completed',
        summary: this.summarizeResult(toolName, result),
        durationMs,
      });
      return result;
    } catch (err) {
      const durationMs = Math.max(1, Date.now() - startedAt);
      const message = err instanceof Error ? err.message : 'Tool execution error';
      this.ctx.toolLogs.push({
        id: `tc-${Date.now()}-${this.ctx.toolLogs.length + 1}`,
        toolName,
        status: 'failed',
        summary: `Gagal: ${message}`,
        durationMs,
      });
      return { error: message };
    }
  }

  private async dispatch(
    toolName: string,
    args: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    switch (toolName) {
      case 'get_farm_data':
        return this.getFarmData(typeof args.farmId === 'string' ? args.farmId : undefined);
      case 'get_crop_cycle':
        return this.getCropCycle(
          typeof args.farmId === 'string' ? args.farmId : undefined,
          typeof args.cropCycleId === 'string' ? args.cropCycleId : undefined
        );
      case 'get_farm_schedule':
        return this.getFarmSchedule(String(args.cropCycleId || ''));
      case 'get_weather_forecast':
        return this.getWeatherForecast(String(args.farmId || ''));
      case 'evaluate_schedule':
        return this.evaluateSchedule(
          String(args.cropCycleId || ''),
          String(args.farmId || '')
        );
      case 'check_budget':
        return this.checkBudget(String(args.cropCycleId || ''));
      case 'validate_plan':
        return this.validatePlan(
          String(args.cropCycleId || ''),
          Array.isArray(args.changes) ? args.changes : []
        );
      case 'generate_plan_proposal':
        return this.generatePlanProposal(
          String(args.cropCycleId || ''),
          String(args.explanation || ''),
          Array.isArray(args.changes) ? args.changes : []
        );
      case 'generate_initial_plan':
        return this.generateInitialPlan({
          farmId: String(args.farmId || ''),
          totalBudget: Number(args.totalBudget || 0),
          variety: typeof args.variety === 'string' ? args.variety : undefined,
          plantingDate:
            typeof args.plantingDate === 'string' ? args.plantingDate : undefined,
          explanation: String(args.explanation || ''),
        });
      case 'save_schedule':
        return {
          blocked: true,
          reason:
            'Human-in-the-Loop Guard: AI Agent tidak diizinkan menyimpan perubahan permanen secara langsung. Usulan harus disetujui oleh petani terlebih dahulu.',
        };
      default:
        throw new Error(`Tool "${toolName}" tidak terdaftar di Tool Registry.`);
    }
  }

  private async loadFarms(): Promise<Farm[]> {
    if (!this.ctx.isDemo && this.ctx.adminClient) {
      const { data, error } = await this.ctx.adminClient
        .from('farms')
        .select('*')
        .eq('user_id', this.ctx.userId)
        .order('created_at', { ascending: true });
      if (error) throw new Error(error.message);
      return (data || []) as Farm[];
    }
    return this.ctx.demoState?.farms || [];
  }

  private async loadCycles(farmIds: string[]): Promise<CropCycle[]> {
    if (!this.ctx.isDemo && this.ctx.adminClient) {
      if (farmIds.length === 0) return [];
      const { data, error } = await this.ctx.adminClient
        .from('crop_cycles')
        .select('*')
        .in('farm_id', farmIds)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []) as CropCycle[];
    }
    return this.ctx.demoState?.cycles || [];
  }

  private async loadTasks(cropCycleId: string): Promise<FarmTask[]> {
    if (!this.ctx.isDemo && this.ctx.adminClient) {
      // Verify ownership via farm -> user_id
      const { data: cycle } = await this.ctx.adminClient
        .from('crop_cycles')
        .select('id, farms!inner(user_id)')
        .eq('id', cropCycleId)
        .eq('farms.user_id', this.ctx.userId)
        .maybeSingle();
      if (!cycle) {
        throw new Error('Siklus budidaya tidak ditemukan atau bukan milik pengguna.');
      }

      const { data, error } = await this.ctx.adminClient
        .from('farm_tasks')
        .select('*')
        .eq('crop_cycle_id', cropCycleId)
        .order('scheduled_date', { ascending: true });
      if (error) throw new Error(error.message);
      return (data || []) as FarmTask[];
    }
    return (this.ctx.demoState?.tasks || []).filter(
      (t) => t.crop_cycle_id === cropCycleId
    );
  }

  private async loadTotalBudget(cropCycleId: string): Promise<number> {
    if (!this.ctx.isDemo && this.ctx.adminClient) {
      const { data } = await this.ctx.adminClient
        .from('farm_budgets')
        .select('total_budget')
        .eq('crop_cycle_id', cropCycleId)
        .maybeSingle();
      return Number(data?.total_budget ?? 0);
    }
    return this.ctx.demoState?.totalBudget ?? 0;
  }

  private async getFarmData(farmId?: string): Promise<Record<string, unknown>> {
    const farms = await this.loadFarms();
    const filtered = farmId ? farms.filter((f) => f.id === farmId) : farms;
    return {
      count: filtered.length,
      farms: filtered,
    };
  }

  private async getCropCycle(
    farmId?: string,
    cropCycleId?: string
  ): Promise<Record<string, unknown>> {
    const farms = await this.loadFarms();
    const farmIds = farmId ? [farmId] : farms.map((f) => f.id);
    let cycles = await this.loadCycles(farmIds);
    if (cropCycleId) {
      cycles = cycles.filter((c) => c.id === cropCycleId);
    }
    return {
      count: cycles.length,
      cropCycles: cycles,
    };
  }

  private async getFarmSchedule(cropCycleId: string): Promise<Record<string, unknown>> {
    const tasks = await this.loadTasks(cropCycleId);
    return {
      cropCycleId,
      totalTasks: tasks.length,
      tasks,
    };
  }

  private async getWeatherForecast(farmId: string): Promise<Record<string, unknown>> {
    const farms = await this.loadFarms();
    const farm = farms.find((f) => f.id === farmId) || farms[0];
    if (!farm) {
      return { error: 'Lahan tidak ditemukan.' };
    }
    const weather = await getWeatherForFarm(farm, this.ctx.adminClient);
    this.ctx.cachedForecast = weather.forecast;
    return {
      farmId: farm.id,
      farmName: farm.name,
      location: farm.location_name,
      source: weather.source,
      fetchedAt: weather.fetchedAt,
      isCached: weather.isCached,
      uncertaintyNote: weather.uncertaintyNote,
      forecast: weather.forecast,
    };
  }

  private async evaluateSchedule(
    cropCycleId: string,
    farmId: string
  ): Promise<Record<string, unknown>> {
    const tasks = await this.loadTasks(cropCycleId);
    let forecast = this.ctx.cachedForecast;
    if (!forecast) {
      const w = await this.getWeatherForecast(farmId);
      forecast = (w.forecast as WeatherForecastDay[]) || [];
    }
    const evaluations = evaluateTasksAgainstWeather(tasks, forecast);
    const affected = evaluations.filter((e) => e.recommendedAction !== 'keep');
    return {
      cropCycleId,
      evaluatedCount: evaluations.length,
      affectedCount: affected.length,
      evaluations,
    };
  }

  private async checkBudget(cropCycleId: string): Promise<Record<string, unknown>> {
    const tasks = await this.loadTasks(cropCycleId);
    const totalBudget = await this.loadTotalBudget(cropCycleId);
    const summary = calculateBudgetSummary(tasks, totalBudget);
    return {
      cropCycleId,
      currency: 'IDR',
      ...summary,
    };
  }

  private normalizeChanges(
    tasks: FarmTask[],
    rawChanges: unknown[]
  ): ProposalChangeItem[] {
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    const normalized: ProposalChangeItem[] = [];
    for (const item of rawChanges) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const taskId = String(obj.taskId || '');
      const existing = taskMap.get(taskId);
      if (!existing) continue;
      normalized.push({
        taskId,
        taskTitle: existing.title,
        oldDate: existing.scheduled_date,
        newDate: String(obj.newDate || existing.scheduled_date),
        oldCost: existing.estimated_cost,
        newCost:
          typeof obj.newCost === 'number' && !Number.isNaN(obj.newCost)
            ? obj.newCost
            : existing.estimated_cost,
        reason: String(obj.reason || 'Penyesuaian kondisi cuaca dan anggaran.'),
      });
    }
    return normalized;
  }

  private async validatePlan(
    cropCycleId: string,
    rawChanges: unknown[]
  ): Promise<Record<string, unknown>> {
    const tasks = await this.loadTasks(cropCycleId);
    const totalBudget = await this.loadTotalBudget(cropCycleId);
    const farms = await this.loadFarms();
    const cycles = await this.loadCycles(farms.map((f) => f.id));
    const cycle = cycles.find((c) => c.id === cropCycleId);
    const plantingDate = cycle?.planting_date || '2026-01-01';

    const changes = this.normalizeChanges(tasks, rawChanges);
    const validation = validatePlanProposal(tasks, totalBudget, plantingDate, changes);
    return {
      cropCycleId,
      ...validation,
    };
  }

  private async generatePlanProposal(
    cropCycleId: string,
    explanation: string,
    rawChanges: unknown[]
  ): Promise<Record<string, unknown>> {
    const tasks = await this.loadTasks(cropCycleId);
    const totalBudget = await this.loadTotalBudget(cropCycleId);
    const farms = await this.loadFarms();
    const cycles = await this.loadCycles(farms.map((f) => f.id));
    const cycle = cycles.find((c) => c.id === cropCycleId);
    const plantingDate = cycle?.planting_date || '2026-01-01';

    const changes = this.normalizeChanges(tasks, rawChanges);
    const validation = validatePlanProposal(tasks, totalBudget, plantingDate, changes);

    if (!validation.valid) {
      return {
        created: false,
        validationErrors: validation.errors,
        warnings: validation.warnings,
      };
    }

    const oldPendingCost = changes.reduce((sum, c) => sum + c.oldCost, 0);
    const newPendingCost = changes.reduce((sum, c) => sum + c.newCost, 0);
    const budgetImpact = newPendingCost - oldPendingCost;

    let proposalId = `prop-${Date.now()}`;
    const createdAt = new Date().toISOString();

    if (!this.ctx.isDemo && this.ctx.adminClient) {
      const { data, error } = await this.ctx.adminClient
        .from('plan_proposals')
        .insert({
          agent_run_id: this.ctx.agentRunId,
          crop_cycle_id: cropCycleId,
          proposal_data: {
            changes,
            budgetImpact,
            remainingBudgetAfter: validation.budgetSummary.remainingBudget,
          },
          explanation,
          status: 'pending',
        })
        .select('id, created_at')
        .single();

      if (error) {
        throw new Error(`Gagal menyimpan proposal: ${error.message}`);
      }
      proposalId = data.id;
    }

    const proposal: PlanProposal = {
      id: proposalId,
      status: 'pending',
      explanation,
      budgetImpact,
      remainingBudgetAfter: validation.budgetSummary.remainingBudget,
      changes,
      createdAt,
    };

    this.ctx.latestProposal = proposal;

    return {
      created: true,
      proposal,
      warnings: validation.warnings,
    };
  }

  private async generateInitialPlan(params: {
    farmId: string;
    totalBudget: number;
    variety?: string;
    plantingDate?: string;
    explanation: string;
  }): Promise<Record<string, unknown>> {
    const farms = await this.loadFarms();
    const farm = farms.find((f) => f.id === params.farmId) || farms[0];
    if (!farm) {
      return { created: false, error: 'Lahan tidak ditemukan.' };
    }

    if (!Number.isFinite(params.totalBudget) || params.totalBudget <= 0) {
      return { created: false, error: 'Total anggaran harus lebih dari 0.' };
    }

    const existingCycles = await this.loadCycles([farm.id]);
    let targetCycle =
      existingCycles.find((c) => c.status === 'active') ?? existingCycles[0];

    const variety =
      params.variety?.trim() || targetCycle?.variety || 'Inpari 32 HDB';
    const plantingDate =
      params.plantingDate && /^\d{4}-\d{2}-\d{2}$/.test(params.plantingDate)
        ? params.plantingDate
        : targetCycle?.planting_date || new Date().toISOString().slice(0, 10);

    let forecast = this.ctx.cachedForecast;
    if (!forecast) {
      const weatherRes = await this.getWeatherForecast(farm.id);
      forecast = (weatherRes.forecast as WeatherForecastDay[]) || [];
    }

    const plan = buildInitialRicePlan({
      variety,
      plantingDate,
      totalBudget: params.totalBudget,
      forecast,
    });

    let cycleId = targetCycle?.id || `cycle-${Date.now()}`;
    let createdNewCycle = false;

    if (!targetCycle) {
      createdNewCycle = true;
      const cyclePayload: Omit<CropCycle, 'id'> = {
        farm_id: farm.id,
        variety,
        planting_date: plantingDate,
        current_growth_stage: 'persiapan_lahan',
        status: 'planned',
        plant_condition_notes: `Disusun otomatis oleh Agrovana AI dengan anggaran Rp ${params.totalBudget.toLocaleString('id-ID')}.`,
      };

      if (!this.ctx.isDemo && this.ctx.adminClient) {
        const { data: insertedCycle, error: cycleErr } = await this.ctx.adminClient
          .from('crop_cycles')
          .insert(cyclePayload)
          .select('*')
          .single();
        if (cycleErr) {
          throw new Error(`Gagal menyiapkan siklus budidaya: ${cycleErr.message}`);
        }
        targetCycle = insertedCycle as CropCycle;
        cycleId = targetCycle.id;
      } else {
        targetCycle = { id: cycleId, ...cyclePayload };
      }
    }

    const newTasks = plan.tasks.map((t) => ({
      ...t,
      crop_cycle_id: cycleId,
    }));

    const explanation =
      params.explanation.trim() ||
      `Rencana budidaya padi ${variety} untuk ${farm.name} telah disusun dari Persiapan Lahan hingga Panen (7 kegiatan) dengan alokasi biaya Rp ${plan.totalAllocated.toLocaleString('id-ID')} dari total anggaran Rp ${params.totalBudget.toLocaleString('id-ID')} (cadangan adaptasi Rp ${plan.remainingReserve.toLocaleString('id-ID')}).`;

    let proposalId = `prop-${Date.now()}`;
    const createdAt = new Date().toISOString();

    if (!this.ctx.isDemo && this.ctx.adminClient) {
      const { data, error } = await this.ctx.adminClient
        .from('plan_proposals')
        .insert({
          agent_run_id: this.ctx.agentRunId,
          crop_cycle_id: cycleId,
          proposal_data: {
            proposalType: 'initial_plan',
            farmId: farm.id,
            newBudget: params.totalBudget,
            activateCycle: createdNewCycle,
            newTasks,
            budgetImpact: plan.totalAllocated,
            remainingBudgetAfter: plan.remainingReserve,
          },
          explanation,
          status: 'pending',
        })
        .select('id, created_at')
        .single();

      if (error) {
        throw new Error(`Gagal menyimpan usulan rencana awal: ${error.message}`);
      }
      proposalId = data.id;
    }

    const proposal: PlanProposal = {
      id: proposalId,
      status: 'pending',
      proposalType: 'initial_plan',
      explanation,
      budgetImpact: plan.totalAllocated,
      remainingBudgetAfter: plan.remainingReserve,
      changes: [],
      newBudget: params.totalBudget,
      newCycle: targetCycle,
      newTasks,
      createdAt,
    };

    this.ctx.latestProposal = proposal;

    return {
      created: true,
      proposal,
      summary: {
        tasksCount: newTasks.length,
        totalAllocated: plan.totalAllocated,
        remainingReserve: plan.remainingReserve,
        weatherAdjustedCount: plan.weatherAdjustedCount,
      },
    };
  }

  private summarizeResult(toolName: string, result: Record<string, unknown>): string {
    switch (toolName) {
      case 'get_farm_data':
        return `Memuat ${result.count ?? 0} data lahan petani`;
      case 'get_crop_cycle':
        return `Memuat ${result.count ?? 0} siklus budidaya padi`;
      case 'get_farm_schedule':
        return `Mengambil ${result.totalTasks ?? 0} kegiatan jadwal budidaya`;
      case 'get_weather_forecast':
        return `Cuaca (${result.source ?? 'N/A'}): ${(result.forecast as unknown[])?.length ?? 0} hari prakiraan`;
      case 'evaluate_schedule':
        return `Evaluasi ${result.evaluatedCount ?? 0} kegiatan: ${result.affectedCount ?? 0} terdampak`;
      case 'check_budget':
        return `Sisa anggaran: Rp ${Number(result.remainingBudget ?? 0).toLocaleString('id-ID')}`;
      case 'validate_plan':
        return result.valid ? 'Usulan jadwal valid dan sesuai anggaran' : 'Usulan gagal validasi';
      case 'generate_plan_proposal':
        return result.created ? 'Menyusun usulan penyesuaian jadwal (pending approval)' : 'Usulan belum dapat dibuat';
      case 'generate_initial_plan':
        return result.created
          ? 'Menyusun rencana budidaya penuh & alokasi anggaran (pending approval)'
          : 'Rencana awal belum dapat dibuat';
      case 'save_schedule':
        return 'Diblokir oleh gerbang Human-in-the-Loop';
      default:
        return 'Selesai dijalankan';
    }
  }
}
