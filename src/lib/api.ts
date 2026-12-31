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
  warning?: string;
}

export interface PhaseSuggestion {
  id: string;
  growth_stage: string;
  suggestion_data: { title: string; description: string; task_type: FarmTask['task_type']; scheduled_date: string; estimated_cost: number; reasoning: string; source?: string };
  status: 'pending' | 'approved' | 'rejected';
}

async function createLocalPhaseSuggestion(cropCycleId: string, growthStage: string): Promise<PhaseSuggestion[]> {
  void cropCycleId;
  void growthStage;
  throw new Error('Backend AI tidak ditemukan. Restart server development agar endpoint Gemini aktif.');
}

export async function requestPhaseSuggestionApi(cropCycleId: string, growthStage: string, isDemo: boolean, demoContext?: { cycle: CropCycle; farm: Pick<Farm, 'id' | 'area_hectares' | 'soil_notes'> }): Promise<PhaseSuggestion[]> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch('/api/phase-suggestions', { method: 'POST', headers, body: JSON.stringify({ cropCycleId, growthStage, ...(demoContext ? { demoContext } : {}) }) });
  if (res.status === 404 && !isDemo) return createLocalPhaseSuggestion(cropCycleId, growthStage);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data.suggestions as PhaseSuggestion[];
}

export async function decidePhaseSuggestionApi(id: string, decision: 'approved' | 'rejected', isDemo: boolean): Promise<{ suggestion: PhaseSuggestion; task: FarmTask | null }> {
  if (import.meta.env.DEV && !isDemo) return decidePhaseSuggestionDirectly(id, decision);
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/phase-suggestions/${encodeURIComponent(id)}/decision`, { method: 'POST', headers, body: JSON.stringify({ decision }) });
  if (res.status === 404 && !isDemo) {
    if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
    const { data: suggestion, error } = await supabase.from('phase_suggestions').select('*').eq('id', id).single();
    if (error || !suggestion) throw new Error(error?.message || 'Saran tidak ditemukan.');
    if (suggestion.status !== 'pending') throw new Error('Saran ini sudah diputuskan.');
    let task: FarmTask | null = null;
    if (decision === 'approved') {
      const item = suggestion.suggestion_data as PhaseSuggestion['suggestion_data'];
      const { data: created, error: taskError } = await supabase.from('farm_tasks').insert({ crop_cycle_id: suggestion.crop_cycle_id, title: item.title, description: item.description, task_type: item.task_type, scheduled_date: item.scheduled_date, estimated_cost: item.estimated_cost, actual_cost: null, status: 'pending' }).select('*').single();
      if (taskError) throw new Error(taskError.message);
      task = created as FarmTask;
    }
    const { data: updated, error: updateError } = await supabase.from('phase_suggestions').update({ status: decision, decided_at: new Date().toISOString() }).eq('id', id).eq('status', 'pending').select('*').single();
    if (updateError) throw new Error(updateError.message);
    return { suggestion: updated as PhaseSuggestion, task };
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data as { suggestion: PhaseSuggestion; task: FarmTask | null };
}

async function decidePhaseSuggestionDirectly(id: string, decision: 'approved' | 'rejected'): Promise<{ suggestion: PhaseSuggestion; task: FarmTask | null }> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.');
  const { data: suggestion, error } = await supabase.from('phase_suggestions').select('*').eq('id', id).single();
  if (error || !suggestion) throw new Error(error?.message || 'Saran tidak ditemukan.');
  if (suggestion.status !== 'pending') throw new Error('Saran ini sudah diputuskan.');
  let task: FarmTask | null = null;
  if (decision === 'approved') {
    const item = suggestion.suggestion_data as PhaseSuggestion['suggestion_data'];
    const { data: created, error: taskError } = await supabase.from('farm_tasks').insert({ crop_cycle_id: suggestion.crop_cycle_id, title: item.title, description: item.description, task_type: item.task_type, scheduled_date: item.scheduled_date, estimated_cost: item.estimated_cost, actual_cost: null, status: 'pending' }).select('*').single();
    if (taskError) throw new Error(taskError.message);
    task = created as FarmTask;
  }
  const { data: updated, error: updateError } = await supabase.from('phase_suggestions').update({ status: decision, decided_at: new Date().toISOString() }).eq('id', id).eq('status', 'pending').select('*').single();
  if (updateError) throw new Error(updateError.message);
  return { suggestion: updated as PhaseSuggestion, task };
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

export async function updateScheduleTaskStatusApi(
  taskId: string,
  status: TaskStatus,
  actualCost: number | null,
  isDemo: boolean
): Promise<void> {
  const headers = await buildAuthHeaders(isDemo);
  const res = await fetch(`/api/schedules/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status, actual_cost: actualCost }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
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
  proposalType?: 'reschedule' | 'initial_plan';
  status: string;
  appliedBudget?: number;
  createdTasks?: FarmTask[];
  cropCycleId?: string;
}

export async function approveProposalApi(params: {
  proposalId: string;
  notes: string;
  isDemo: boolean;
}): Promise<ApproveProposalResponse> {
  const headers = await buildAuthHeaders(params.isDemo);
  const res = await fetch(`/api/agent/proposals/${encodeURIComponent(params.proposalId)}/approve`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ notes: params.notes }),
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
