import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../_lib/auth.js';
import { getSupabaseAdmin } from '../_lib/supabase.js';
import {
  UpdateScheduleTaskSchema,
  sendError,
  sendJson,
} from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await authenticateRequest(req);
  if (!auth) {
    return sendError(res, 401, 'Unauthorized');
  }

  const taskId = String(req.query.id || '');
  if (!taskId) {
    return sendError(res, 400, 'ID kegiatan wajib diisi.');
  }

  const adminClient = getSupabaseAdmin();
  if (auth.isDemo || !adminClient) {
    if (req.method === 'DELETE') {
      return sendJson(res, 200, { deleted: true, id: taskId, isDemo: true });
    }
    if (req.method === 'PATCH') {
      return sendJson(res, 200, { task: { id: taskId, ...req.body }, isDemo: true });
    }
    return sendError(res, 405, 'Method not allowed');
  }

  // Verify ownership
  const { data: existing } = await adminClient
    .from('farm_tasks')
    .select('id, crop_cycles!inner(farms!inner(user_id))')
    .eq('id', taskId)
    .eq('crop_cycles.farms.user_id', auth.userId)
    .maybeSingle();

  if (!existing) {
    return sendError(res, 404, 'Kegiatan tidak ditemukan.');
  }

  if (req.method === 'PATCH') {
    const parsed = UpdateScheduleTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'Data pembaruan kegiatan tidak valid.', parsed.error.flatten());
    }

    const { data, error } = await adminClient
      .from('farm_tasks')
      .update(parsed.data)
      .eq('id', taskId)
      .select('*')
      .single();

    if (error) {
      return sendError(res, 500, 'Gagal memperbarui kegiatan.', error.message);
    }
    return sendJson(res, 200, { task: data });
  }

  if (req.method === 'DELETE') {
    const { error } = await adminClient
      .from('farm_tasks')
      .delete()
      .eq('id', taskId);

    if (error) {
      return sendError(res, 500, 'Gagal menghapus kegiatan.', error.message);
    }
    return sendJson(res, 200, { deleted: true, id: taskId });
  }

  return sendError(res, 405, 'Method not allowed');
}
