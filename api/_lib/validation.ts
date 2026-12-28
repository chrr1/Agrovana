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

export const CreateFarmSchema = z.object({
  name: z.string().trim().min(1, 'Nama lahan wajib diisi').max(120),
  location_name: z.string().trim().min(2, 'Lokasi lahan wajib diisi').max(160),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  area_hectares: z.number().positive('Luas lahan harus lebih dari 0'),
  soil_notes: z.string().max(500).optional().default(''),
  additional_info: z.string().max(500).optional().default(''),
});

export const UpdateFarmSchema = CreateFarmSchema.partial();

export const CreateCropCycleSchema = z.object({
  farm_id: z.string().uuid('farm_id tidak valid'),
  variety: z.string().trim().min(1, 'Varietas wajib diisi').max(100),
  planting_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal YYYY-MM-DD'),
  current_growth_stage: z
    .enum([
      'persiapan_lahan',
      'persemaian',
      'penanaman',
      'vegetatif',
      'reproduktif',
      'pematangan',
      'panen',
    ])
    .optional()
    .default('persiapan_lahan'),
  status: z
    .enum(['planned', 'active', 'completed', 'cancelled'])
    .optional()
    .default('active'),
  plant_condition_notes: z.string().max(500).optional().default(''),
});

export const UpdateCropCycleSchema = CreateCropCycleSchema.omit({ farm_id: true }).partial();

export const CreateScheduleTaskSchema = z.object({
  crop_cycle_id: z.string().uuid('crop_cycle_id tidak valid'),
  title: z.string().trim().min(1, 'Judul kegiatan wajib diisi').max(160),
  description: z.string().max(500).optional().default(''),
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
  scheduled_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal YYYY-MM-DD'),
  estimated_cost: z.number().nonnegative().default(0),
  actual_cost: z.number().nonnegative().nullable().optional(),
  status: z
    .enum(['pending', 'in_progress', 'completed', 'rescheduled', 'cancelled'])
    .optional()
    .default('pending'),
});

export const UpdateScheduleTaskSchema = CreateScheduleTaskSchema.omit({
  crop_cycle_id: true,
}).partial();

export const UpsertBudgetSchema = z.object({
  crop_cycle_id: z.string().uuid('crop_cycle_id tidak valid'),
  total_budget: z.number().nonnegative('Total anggaran tidak boleh negatif'),
  currency: z.string().trim().min(3).max(5).optional().default('IDR'),
});

export const UpdateBudgetSchema = z.object({
  total_budget: z.number().nonnegative('Total anggaran tidak boleh negatif'),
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
