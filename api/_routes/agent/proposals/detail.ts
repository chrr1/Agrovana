import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../../_lib/auth.js';
import { getSupabaseAdmin } from '../../../_lib/supabase.js';
import { sendError, sendJson } from '../../../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return sendError(res, 405, 'Method not allowed');
  }

  const auth = await authenticateRequest(req);
  if (!auth) {
    return sendError(res, 401, 'Unauthorized');
  }

  const proposalId = String(req.query.id || '');
  if (!proposalId) {
    return sendError(res, 400, 'ID proposal wajib diisi.');
  }

  const adminClient = getSupabaseAdmin();
  if (auth.isDemo || !adminClient) {
    return sendError(
      res,
      404,
      'Mode demo tidak menyimpan proposal di database server.'
    );
  }

  const { data, error } = await adminClient
    .from('plan_proposals')
    .select('*, crop_cycles!inner(id, farms!inner(user_id))')
    .eq('id', proposalId)
    .eq('crop_cycles.farms.user_id', auth.userId)
    .maybeSingle();

  if (error) {
    return sendError(res, 500, 'Gagal mengambil detail proposal.', error.message);
  }
  if (!data) {
    return sendError(res, 404, 'Proposal tidak ditemukan.');
  }

  return sendJson(res, 200, data);
}
