import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../../_lib/auth.js';
import { getSupabaseAdmin } from '../../../_lib/supabase.js';
import {
  ProposalDecisionSchema,
  sendError,
  sendJson,
} from '../../../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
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

  const parsed = ProposalDecisionSchema.safeParse(req.body || {});
  if (!parsed.success) {
    return sendError(
      res,
      400,
      'Payload penolakan tidak valid.',
      parsed.error.flatten()
    );
  }

  const { notes } = parsed.data;
  const adminClient = getSupabaseAdmin();

  if (auth.isDemo || !adminClient) {
    return sendJson(res, 200, {
      proposalId,
      status: 'rejected',
      decision: 'rejected',
      notes,
      decidedAt: new Date().toISOString(),
      isDemo: true,
    });
  }

  const { data: proposal, error: fetchError } = await adminClient
    .from('plan_proposals')
    .select('id, status, crop_cycles!inner(farms!inner(user_id))')
    .eq('id', proposalId)
    .eq('crop_cycles.farms.user_id', auth.userId)
    .maybeSingle();

  if (fetchError) {
    return sendError(res, 500, 'Gagal memuat proposal.', fetchError.message);
  }
  if (!proposal) {
    return sendError(res, 404, 'Proposal tidak ditemukan.');
  }
  if (proposal.status !== 'pending') {
    return sendError(
      res,
      409,
      `Proposal sudah berstatus "${proposal.status}" dan tidak dapat ditolak ulang.`
    );
  }

  const decidedAt = new Date().toISOString();

  await adminClient.from('approvals').insert({
    proposal_id: proposalId,
    user_id: auth.userId,
    decision: 'rejected',
    notes: notes || null,
    decided_at: decidedAt,
  });

  await adminClient
    .from('plan_proposals')
    .update({ status: 'rejected' })
    .eq('id', proposalId);
  await adminClient
    .from('phase_suggestions')
    .update({ status: 'rejected', decided_at: decidedAt })
    .eq('proposal_id', proposalId);

  return sendJson(res, 200, {
    proposalId,
    status: 'rejected',
    decision: 'rejected',
    notes,
    decidedAt,
  });
}
