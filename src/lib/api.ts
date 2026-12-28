import { supabase } from './supabase';
import type {
  CropCycle,
  Farm,
  FarmTask,
  PlanProposal,
  ToolCallLog,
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

export async function approveProposalApi(params: {
  proposalId: string;
  notes: string;
  isDemo: boolean;
}): Promise<void> {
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
