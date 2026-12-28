import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../_lib/auth.js';
import { getSupabaseAdmin } from '../_lib/supabase.js';
import {
  UpdateBudgetSchema,
  sendError,
  sendJson,
} from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const auth = await authenticateRequest(req);
  if (!auth) {
    return sendError(res, 401, 'Unauthorized');
  }

  const idParam = String(req.query.cropCycleId || '');
  if (!idParam) {
    return sendError(res, 400, 'cropCycleId wajib diisi.');
  }

  const adminClient = getSupabaseAdmin();
  if (auth.isDemo || !adminClient) {
    return sendJson(res, 200, {
      budget: { crop_cycle_id: idParam, total_budget: req.body?.total_budget ?? 6500000 },
      isDemo: true,
    });
  }

  if (req.method === 'GET') {
    const { data, error } = await adminClient
      .from('farm_budgets')
      .select('*, crop_cycles!inner(farms!inner(user_id))')
      .eq('crop_cycle_id', idParam)
      .eq('crop_cycles.farms.user_id', auth.userId)
      .maybeSingle();

    if (error) {
      return sendError(res, 500, 'Gagal memuat anggaran.', error.message);
    }
    if (!data) {
      return sendError(res, 404, 'Anggaran tidak ditemukan.');
    }
    const { crop_cycles: _c, ...budget } = data;
    return sendJson(res, 200, { budget });
  }

  if (req.method === 'PATCH') {
    const parsed = UpdateBudgetSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'Data anggaran tidak valid.', parsed.error.flatten());
    }

    // Verify ownership by crop_cycle_id or budget id
    const { data: cycle } = await adminClient
      .from('crop_cycles')
      .select('id, farms!inner(user_id)')
      .eq('id', idParam)
      .eq('farms.user_id', auth.userId)
      .maybeSingle();

    if (!cycle) {
      return sendError(res, 404, 'Siklus budidaya tidak ditemukan.');
    }

    const { data, error } = await adminClient
      .from('farm_budgets')
      .upsert(
        {
          crop_cycle_id: idParam,
          total_budget: parsed.data.total_budget,
          currency: 'IDR',
        },
        { onConflict: 'crop_cycle_id' }
      )
      .select('*')
      .single();

    if (error) {
      return sendError(res, 500, 'Gagal memperbarui anggaran.', error.message);
    }
    return sendJson(res, 200, { budget: data });
  }

  return sendError(res, 405, 'Method not allowed');
}
