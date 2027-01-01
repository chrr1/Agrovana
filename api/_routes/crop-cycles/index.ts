import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../_lib/auth.js';
import { getSupabaseAdmin } from '../../_lib/supabase.js';
import {
  CreateCropCycleSchema,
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
      return sendJson(res, 200, { cropCycles: [], isDemo: true });
    }
    if (req.method === 'POST') {
      return sendJson(res, 201, {
        cropCycle: { id: `cycle-${Date.now()}`, ...req.body },
        isDemo: true,
      });
    }
    return sendError(res, 405, 'Method not allowed');
  }

  if (req.method === 'GET') {
    const farmId = typeof req.query.farmId === 'string' ? req.query.farmId : null;
    let query = adminClient
      .from('crop_cycles')
      .select('*, farms!inner(user_id)')
      .eq('farms.user_id', auth.userId)
      .order('created_at', { ascending: false });

    if (farmId) {
      query = query.eq('farm_id', farmId);
    }

    const { data, error } = await query;
    if (error) {
      return sendError(res, 500, 'Gagal memuat siklus budidaya.', error.message);
    }

    const cropCycles = (data || []).map(({ farms: _f, ...rest }) => rest);
    return sendJson(res, 200, { cropCycles });
  }

  if (req.method === 'POST') {
    const parsed = CreateCropCycleSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(
        res,
        400,
        'Data siklus budidaya tidak valid.',
        parsed.error.flatten()
      );
    }

    // Verify farm ownership
    const { data: farm } = await adminClient
      .from('farms')
      .select('id')
      .eq('id', parsed.data.farm_id)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (!farm) {
      return sendError(res, 404, 'Lahan tidak ditemukan atau bukan milik pengguna.');
    }

    let previousActiveIds: string[] = [];
    if (parsed.data.status === 'active') {
      const { data: activeCycles, error: activeError } = await adminClient
        .from('crop_cycles')
        .select('id')
        .eq('farm_id', parsed.data.farm_id)
        .eq('status', 'active');
      if (activeError) return sendError(res, 500, 'Gagal memeriksa siklus aktif.', activeError.message);
      previousActiveIds = (activeCycles || []).map((cycle) => cycle.id);
      if (previousActiveIds.length > 0) {
        const { error: closeError } = await adminClient
          .from('crop_cycles')
          .update({ status: 'completed' })
          .in('id', previousActiveIds);
        if (closeError) return sendError(res, 500, 'Gagal menutup siklus sebelumnya.', closeError.message);
      }
    }

    const { data, error } = await adminClient
      .from('crop_cycles')
      .insert(parsed.data)
      .select('*')
      .single();

    if (error) {
      if (previousActiveIds.length > 0) {
        await adminClient
          .from('crop_cycles')
          .update({ status: 'active' })
          .in('id', previousActiveIds)
          .eq('status', 'completed');
      }
      return sendError(res, 500, 'Gagal membuat siklus budidaya.', error.message);
    }
    return sendJson(res, 201, { cropCycle: data });
  }

  return sendError(res, 405, 'Method not allowed');
}
