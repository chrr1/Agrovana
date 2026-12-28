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

  const runId = String(req.query.id || '');
  if (!runId) {
    return sendError(res, 400, 'ID eksekusi agent wajib diisi.');
  }

  const adminClient = getSupabaseAdmin();
  if (auth.isDemo || !adminClient) {
    return sendJson(res, 200, {
      id: runId,
      execution_status: 'completed',
      isDemo: true,
    });
  }

  const { data, error } = await adminClient
    .from('agent_runs')
    .select('*')
    .eq('id', runId)
    .eq('user_id', auth.userId)
    .maybeSingle();

  if (error) {
    return sendError(res, 500, 'Gagal mengambil status agent run.', error.message);
  }
  if (!data) {
    return sendError(res, 404, 'Riwayat eksekusi agent tidak ditemukan.');
  }

  return sendJson(res, 200, data);
}
