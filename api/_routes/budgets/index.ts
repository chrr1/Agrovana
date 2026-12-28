import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../_lib/auth.js';
import { getSupabaseAdmin } from '../../_lib/supabase.js';
import {
  UpsertBudgetSchema,
  sendError,
  sendJson,
} from '../../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'Method not allowed');
  }

  const auth = await authenticateRequest(req);
  if (!auth) {
    return sendError(res, 401, 'Unauthorized');
  }

  const parsed = UpsertBudgetSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(res, 400, 'Data anggaran tidak valid.', parsed.error.flatten());
  }

  const adminClient = getSupabaseAdmin();
  if (auth.isDemo || !adminClient) {
    return sendJson(res, 200, {
      budget: parsed.data,
      isDemo: true,
    });
  }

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
    .from('farm_budgets')
    .upsert(parsed.data, { onConflict: 'crop_cycle_id' })
    .select('*')
    .single();

  if (error) {
    return sendError(res, 500, 'Gagal menyimpan anggaran.', error.message);
  }
  return sendJson(res, 200, { budget: data });
}
