import type { VercelResponse } from '@vercel/node';
import { z } from 'zod';

export const ClientFarmSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  location_name: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  area_hectares: z.number().positive(),
  soil_notes: z.string().default(''),
});

export const ClientCycleSchema = z.object({
  id: z.string().min(1),
  farm_id: z.string().min(1),
  variety: z.string().min(1),
  planting_date: z.string().min(1),
  current_growth_stage: z.enum([
    'persiapan_lahan',
    'persemaian',
    'penanaman',
    'vegetatif',
    'reproduktif',
    'pematangan',
    'panen',
  ]),
  status: z.enum(['planned', 'active', 'completed', 'cancelled']),
  plant_condition_notes: z.string().default(''),
});

export const ClientTaskSchema = z.object({
  id: z.string().min(1),
  crop_cycle_id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(''),
  task_type: z.enum([
    'persiapan_lahan',
    'persemaian',
    'penanaman',
    'pemupukan',
    'pengairan',
    'pemeliharaan',
    'panen',
    'lainnya',
  ]),
  scheduled_date: z.string().min(1),
  estimated_cost: z.number().nonnegative(),
  actual_cost: z.number().nonnegative().nullable(),
  status: z.enum([
    'pending',
    'in_progress',
    'completed',
    'rescheduled',
    'cancelled',
  ]),
});

export const AgentChatRequestSchema = z.object({
  prompt: z.string().trim().min(3, 'Instruksi minimal 3 karakter').max(1500),
  farmId: z.string().min(1).optional(),
  cropCycleId: z.string().min(1).optional(),
  /** Optional snapshot for stateless demo mode */
  demoContext: z
    .object({
      farms: z.array(ClientFarmSchema),
      cycles: z.array(ClientCycleSchema),
      tasks: z.array(ClientTaskSchema),
      totalBudget: z.number().nonnegative(),
    })
    .optional(),
});

export const ProposalDecisionSchema = z.object({
  notes: z.string().max(500).optional().default(''),
  /** Optional edited changes when user modifies dates/costs before approving */
  editedChanges: z
    .array(
      z.object({
        taskId: z.string().min(1),
        newDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        newCost: z.number().nonnegative(),
      })
    )
    .optional(),
});

export function sendJson(res: VercelResponse, status: number, body: unknown) {
  return res.status(status).json(body);
}

export function sendError(
  res: VercelResponse,
  status: number,
  message: string,
  details?: unknown
) {
  return res.status(status).json({
    error: message,
    ...(details !== undefined ? { details } : {}),
  });
}
