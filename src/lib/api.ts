import { supabase } from './supabase';
import { fetchLiveWeatherByCoords } from './weatherClient';
import type {
  CropCycle,
  Farm,
  FarmTask,
  PlanProposal,
  TaskStatus,
  ToolCallLog,
  WeatherForecastDay,
} from '../types/agrovana';

export interface AgentChatResponse {
  runId: string;
  status: 'completed' | 'failed';
  mode: 'gemini' | 'deterministic_fallback';
  reply: string;
  toolLogs: ToolCallLog[];
  proposal: PlanProposal | null;
  proposals: PlanProposal[];
  warning?: string;
}

async function buildAuthHeaders(isDemo: boolean): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (supabase && !isDemo) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
      return headers;
    }
  }

  headers['x-agrovana-demo'] = 'true';
  return headers;
}

export async function fetchFarmsApi(isDemo: boolean): Promise<Farm[]> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch('/api/farms', { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { farms?: Farm[] };
  return data.farms || [];
}

export async function createFarmApi(
  farm: Omit<Farm, 'id'>,
  isDemo: boolean
): Promise<Farm> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch('/api/farms', {
    method: 'POST',
    headers,
    body: JSON.stringify(farm),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { farm: Farm };
  return data.farm;
}

export async function deleteFarmApi(id: string, isDemo: boolean): Promise<void> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/farms/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function fetchCropCyclesApi(isDemo: boolean): Promise<CropCycle[]> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch('/api/crop-cycles', { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { cropCycles?: CropCycle[] };
  return data.cropCycles || [];
}

export async function createCropCycleApi(
  cycle: Omit<CropCycle, 'id'>,
  isDemo: boolean
): Promise<CropCycle> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch('/api/crop-cycles', {
    method: 'POST',
    headers,
    body: JSON.stringify(cycle),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { cropCycle: CropCycle };
  return data.cropCycle;
}

export async function updateCropCycleApi(
  cycleId: string,
  updates: Pick<CropCycle, 'variety' | 'planting_date' | 'plant_condition_notes'>,
  isDemo: boolean
): Promise<CropCycle> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/crop-cycles/${encodeURIComponent(cycleId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(updates),
  });
  const data = await res.json().catch(() => ({})) as { cropCycle?: CropCycle; error?: string };
  if (!res.ok || !data.cropCycle) throw new Error(data.error || `HTTP ${res.status}`);
  return data.cropCycle;
}

export async function updateCropCycleStageApi(
  cycleId: string,
  current_growth_stage: CropCycle['current_growth_stage'],
  isDemo: boolean
): Promise<void> {
  if (import.meta.env.DEV && !isDemo) {
    if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
    const { error } = await supabase.from('crop_cycles').update({ current_growth_stage }).eq('id', cycleId);
    if (error) throw new Error(error.message);
    return;
  }
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/crop-cycles/${encodeURIComponent(cycleId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ current_growth_stage }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function fetchSchedulesApi(isDemo: boolean): Promise<FarmTask[]> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch('/api/schedules', { headers });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { tasks?: FarmTask[] };
  return data.tasks || [];
}

export async function createScheduleTaskApi(
  task: Omit<FarmTask, 'id'>,
  isDemo: boolean
): Promise<FarmTask> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch('/api/schedules', {
    method: 'POST',
    headers,
    body: JSON.stringify(task),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { task: FarmTask };
  return data.task;
}

export async function updateScheduleTaskApi(
  taskId: string,
  updates: Pick<FarmTask, 'title' | 'description' | 'task_type' | 'scheduled_date' | 'estimated_cost'>,
  isDemo: boolean
): Promise<FarmTask> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/schedules/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(updates),
  });
  const data = await res.json().catch(() => ({})) as { task?: FarmTask; error?: string };
  if (!res.ok || !data.task) throw new Error(data.error || `HTTP ${res.status}`);
  return data.task;
}

export async function deleteScheduleTaskApi(
  taskId: string,
  isDemo: boolean
): Promise<void> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/schedules/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }
}

export async function updateScheduleTaskStatusApi(
  taskId: string,
  status: TaskStatus,
  updates: {
    actual_cost: number | null;
    scheduled_date: string;
  },
  isDemo: boolean
): Promise<void> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/schedules/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status, ...updates }),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }
}

export async function fetchBudgetApi(
  cropCycleId: string,
  isDemo: boolean
): Promise<number | null> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/budgets/${encodeURIComponent(cropCycleId)}`, {
    headers,
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { budget?: { total_budget?: number } };
  return typeof data.budget?.total_budget === 'number'
    ? data.budget.total_budget
    : null;
}

export async function updateBudgetApi(
  cropCycleId: string,
  totalBudget: number,
  isDemo: boolean
): Promise<void> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/budgets/${encodeURIComponent(cropCycleId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ total_budget: totalBudget }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function fetchWeatherApi(
  farm: Pick<Farm, 'id' | 'latitude' | 'longitude'>,
  isDemo: boolean
): Promise<WeatherForecastDay[]> {
  try {
    const headers = await buildAuthHeaders(isDemo);
    const res = await fetch(`/api/weather/${encodeURIComponent(farm.id)}`, {
      headers,
    });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as { forecast?: WeatherForecastDay[] };
        if (data.forecast && data.forecast.length > 0) {
          return data.forecast;
        }
      }
    }
  } catch {
    // Fall through to direct coordinate-based live weather
  }

  return fetchLiveWeatherByCoords(farm.latitude, farm.longitude);
}

export async function runAgentChatApi(params: {
  prompt: string;
  farmId?: string;
  cropCycleId?: string;
  isDemo: boolean;
  demoContext?: {
    farms: Farm[];
    cycles: CropCycle[];
    tasks: FarmTask[];
    totalBudget: number;
  };
}): Promise<AgentChatResponse> {
  const headers = await buildAuthHeaders(params.isDemo);
  const res = await fetch('/api/agent/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      prompt: params.prompt,
      farmId: params.farmId,
      cropCycleId: params.cropCycleId,
      ...(params.isDemo && params.demoContext
        ? { demoContext: params.demoContext }
        : {}),
    }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }

  return (await res.json()) as AgentChatResponse;
}

export interface ApproveProposalResponse {
  proposalId: string;
  proposalType?: 'reschedule' | 'initial_plan' | 'phase_suggestion';
  status: string;
  appliedBudget?: number;
  createdTasks?: FarmTask[];
  cropCycleId?: string;
}

export interface EditedProposalChange {
  taskId: string;
  newDate: string;
  newCost: number;
}

export async function approveProposalApi(params: {
  proposalId: string;
  notes: string;
  isDemo: boolean;
  editedChanges?: EditedProposalChange[];
}): Promise<ApproveProposalResponse> {
  const headers = await buildAuthHeaders(params.isDemo);
  const res = await fetch(`/api/agent/proposals/${encodeURIComponent(params.proposalId)}/approve`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      notes: params.notes,
      ...(params.editedChanges && params.editedChanges.length > 0
        ? { editedChanges: params.editedChanges }
        : {}),
    }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }

  return (await res.json()) as ApproveProposalResponse;
}

export async function rejectProposalApi(params: {
  proposalId: string;
  notes: string;
  isDemo: boolean;
}): Promise<void> {
  const headers = await buildAuthHeaders(params.isDemo);
  const res = await fetch(`/api/agent/proposals/${encodeURIComponent(params.proposalId)}/reject`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ notes: params.notes }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || `HTTP ${res.status}`);
  }
}
