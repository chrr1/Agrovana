import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../_lib/auth.js';
import { getSupabaseAdmin } from '../../_lib/supabase.js';
import {
  CreateScheduleTaskSchema,
  sendError,
  sendJson,
} from '../../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await authenticateRequest(req);
  if (!auth) {
    return sendError(res, 401, 'Unauthorized');
  }

  const adminClient = getSupabaseAdmin();
  if (auth.isDemo || !adminClient) {
    if (req.method === 'GET') {
      return sendJson(res, 200, { tasks: [], isDemo: true });
    }
    if (req.method === 'POST') {
      const parsed = CreateScheduleTaskSchema.safeParse(req.body);
      if (!parsed.success) {
        return sendError(res, 400, 'Data kegiatan tidak valid.', parsed.error.flatten());
      }
      return sendJson(res, 201, {
        task: { ...parsed.data, id: `task-${Date.now()}`, actual_cost: parsed.data.actual_cost ?? null },
        isDemo: true,
      });
    }
    return sendError(res, 405, 'Method not allowed');
  }

  if (req.method === 'GET') {
    const cropCycleId =
      typeof req.query.cropCycleId === 'string' ? req.query.cropCycleId : null;

    let query = adminClient
      .from('farm_tasks')
      .select('*, crop_cycles!inner(id, farms!inner(user_id))')
      .eq('crop_cycles.farms.user_id', auth.userId)
      .order('scheduled_date', { ascending: true });

    if (cropCycleId) {
      query = query.eq('crop_cycle_id', cropCycleId);
    }

    const { data, error } = await query;
    if (error) {
      return sendError(res, 500, 'Gagal memuat jadwal kegiatan.', error.message);
    }

    const tasks = (data || []).map(({ crop_cycles: _c, ...rest }) => rest);
    return sendJson(res, 200, { tasks });
  }

  if (req.method === 'POST') {
    const parsed = CreateScheduleTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'Data kegiatan tidak valid.', parsed.error.flatten());
    }

    // Verify cycle ownership
    const { data: cycle } = await adminClient
      .from('crop_cycles')
      .select('id, farms!inner(user_id)')
      .eq('id', parsed.data.crop_cycle_id)
      .eq('farms.user_id', auth.userId)
      .maybeSingle();

    if (!cycle) {
      return sendError(res, 404, 'Siklus budidaya tidak ditemukan.');
    }

    const { data, error } = await adminClient
      .from('farm_tasks')
      .insert(parsed.data)
      .select('*')
      .single();

    if (error) {
      return sendError(res, 500, 'Gagal menambahkan kegiatan jadwal.', error.message);
    }
    return sendJson(res, 201, { task: data });
  }

  return sendError(res, 405, 'Method not allowed');
}
