export type NavPage =
  | 'dashboard'
  | 'farms'
  | 'schedule'
  | 'weather'
  | 'budget'
  | 'assistant';

export type GrowthStage =
  | 'persiapan_lahan'
  | 'persemaian'
  | 'penanaman'
  | 'vegetatif'
  | 'reproduktif'
  | 'pematangan'
  | 'panen';

export type TaskStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'rescheduled'
  | 'cancelled';

export interface Farm {
  id: string;
  name: string;
  location_name: string;
  latitude: number;
  longitude: number;
  area_hectares: number;
  soil_notes: string;
}

export interface CropCycle {
  id: string;
  farm_id: string;
  variety: string;
  planting_date: string;
  current_growth_stage: GrowthStage;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  plant_condition_notes: string;
}

export interface FarmTask {
  id: string;
  crop_cycle_id: string;
  title: string;
  description: string;
  task_type: GrowthStage | 'pemupukan' | 'pengairan' | 'pemeliharaan' | 'lainnya';
  scheduled_date: string;
  estimated_cost: number;
  actual_cost: number | null;
  status: TaskStatus;
}

export interface WeatherForecastDay {
  date: string;
  dayName: string;
  condition: string;
  currentTemp?: number;
  tempMax: number;
  tempMin: number;
  feelsLike: number;
  precipitationMm: number;
  humidity: number;
  windSpeedKmh: number;
  source: 'BMKG' | 'NASA_POWER' | 'SIMULATION';
  fetchedAt: string;
}

export interface ToolCallLog {
  id: string;
  toolName: string;
  status: 'completed' | 'running' | 'failed';
  summary: string;
  durationMs: number;
}

export interface ProposalChangeItem {
  taskId: string;
  taskTitle: string;
  oldDate: string;
  newDate: string;
  oldCost: number;
  newCost: number;
  reason: string;
}

export interface PlanProposal {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  proposalType?: 'reschedule' | 'initial_plan' | 'phase_suggestion';
  explanation: string;
  budgetImpact: number;
  remainingBudgetAfter: number;
  changes: ProposalChangeItem[];
  newBudget?: number;
  newCycle?: CropCycle;
  newTasks?: Array<Omit<FarmTask, 'id'>>;
  growthStage?: GrowthStage;
  contextKey?: string;
  createdAt: string;
}
