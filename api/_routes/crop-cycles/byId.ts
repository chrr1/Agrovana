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

  const { data: existing, error: existingError } = await adminClient
    .from('crop_cycles')
    .select('id, farm_id, farms!inner(user_id)')
    .eq('id', cycleId)
    .eq('farms.user_id', auth.userId)
    .maybeSingle();

  if (existingError) return sendError(res, 500, 'Gagal memeriksa siklus budidaya.', existingError.message);
  if (!existing) {
    return sendError(res, 404, 'Siklus budidaya tidak ditemukan.');
  }

  let previousActiveIds: string[] = [];
  if (parsed.data.status === 'active') {
    const { data: activeCycles, error: activeError } = await adminClient
      .from('crop_cycles')
      .select('id')
      .eq('farm_id', existing.farm_id)
      .eq('status', 'active')
      .neq('id', cycleId);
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
    .update(parsed.data)
    .eq('id', cycleId)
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
    return sendError(res, 500, 'Gagal memperbarui siklus budidaya.', error.message);
  }

  await adminClient
    .from('phase_suggestions')
    .delete()
    .eq('crop_cycle_id', cycleId)
    .eq('status', 'pending');

  const { data: pendingPhaseProposals } = await adminClient
    .from('plan_proposals')
    .select('id, proposal_data')
    .eq('crop_cycle_id', cycleId)
    .eq('status', 'pending');

  const pendingPhaseProposalIds = (pendingPhaseProposals || [])
    .filter((proposal) => {
      const proposalData = proposal.proposal_data as Record<string, unknown> | null;
      return proposalData?.proposalType === 'phase_suggestion';
    })
    .map((proposal) => proposal.id);

  if (pendingPhaseProposalIds.length > 0) {
    await adminClient
      .from('plan_proposals')
      .delete()
      .in('id', pendingPhaseProposalIds);
  }

  return sendJson(res, 200, { cropCycle: data });
}
