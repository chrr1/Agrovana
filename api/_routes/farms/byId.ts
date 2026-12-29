import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../_lib/auth.js';
import { getSupabaseAdmin } from '../../_lib/supabase.js';
import {
  UpdateFarmSchema,
  sendError,
  sendJson,
} from '../../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await authenticateRequest(req);
  if (!auth) {
    return sendError(res, 401, 'Unauthorized');
  }

  const farmId = String(req.query.id || '');
  if (!farmId) {
    return sendError(res, 400, 'ID lahan wajib diisi.');
  }

  const adminClient = getSupabaseAdmin();
  if (auth.isDemo || !adminClient) {
    if (req.method === 'DELETE') {
      return sendJson(res, 200, { deleted: true, id: farmId, isDemo: true });
    }
    if (req.method === 'PATCH') {
      return sendJson(res, 200, { farm: { id: farmId, ...req.body }, isDemo: true });
    }
    return sendJson(res, 200, { farm: { id: farmId }, isDemo: true });
  }

  if (req.method === 'GET') {
    const { data, error } = await adminClient
      .from('farms')
      .select('*')
      .eq('id', farmId)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (error) return sendError(res, 500, 'Gagal memuat detail lahan.', error.message);
    if (!data) return sendError(res, 404, 'Lahan tidak ditemukan.');
    return sendJson(res, 200, { farm: data });
  }

  if (req.method === 'PATCH') {
    const parsed = UpdateFarmSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'Data pembaruan lahan tidak valid.', parsed.error.flatten());
    }

    const { data, error } = await adminClient
      .from('farms')
      .update(parsed.data)
      .eq('id', farmId)
      .eq('user_id', auth.userId)
      .select('*')
      .maybeSingle();

    if (error) return sendError(res, 500, 'Gagal memperbarui lahan.', error.message);
    if (!data) return sendError(res, 404, 'Lahan tidak ditemukan.');
    return sendJson(res, 200, { farm: data });
  }

  if (req.method === 'DELETE') {
    const { data, error } = await adminClient
      .from('farms')
      .delete()
      .eq('id', farmId)
      .eq('user_id', auth.userId)
      .select('id')
      .maybeSingle();

    if (error) return sendError(res, 500, 'Gagal menghapus lahan.', error.message);
    if (!data) return sendError(res, 404, 'Lahan tidak ditemukan atau bukan milik pengguna.');
    return sendJson(res, 200, { deleted: true, id: farmId });
  }

  return sendError(res, 405, 'Method not allowed');
}
