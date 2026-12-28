import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../_lib/auth.js';
import { getSupabaseAdmin } from '../../_lib/supabase.js';
import {
  UpdateCropCycleSchema,
  sendError,
  sendJson,
} from '../../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'PATCH') {
    return sendError(res, 405, 'Method not allowed');
  }

  const auth = await authenticateRequest(req);
  if (!auth) {
    return sendError(res, 401, 'Unauthorized');
  }

  const cycleId = String(req.query.id || '');
  if (!cycleId) {
    return sendError(res, 400, 'ID siklus budidaya wajib diisi.');
  }

  const parsed = UpdateCropCycleSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      400,
      'Data pembaruan siklus budidaya tidak valid.',
      parsed.error.flatten()
    );
  }

  const adminClient = getSupabaseAdmin();
  if (auth.isDemo || !adminClient) {
    return sendJson(res, 200, {
      cropCycle: { id: cycleId, ...parsed.data },
      isDemo: true,
    });
  }

  const { data: existing } = await adminClient
    .from('crop_cycles')
    .select('id, farms!inner(user_id)')
    .eq('id', cycleId)
    .eq('farms.user_id', auth.userId)
    .maybeSingle();

  if (!existing) {
    return sendError(res, 404, 'Siklus budidaya tidak ditemukan.');
  }

  const { data, error } = await adminClient
    .from('crop_cycles')
    .update(parsed.data)
    .eq('id', cycleId)
    .select('*')
    .single();

  if (error) {
    return sendError(res, 500, 'Gagal memperbarui siklus budidaya.', error.message);
  }
  return sendJson(res, 200, { cropCycle: data });
}
