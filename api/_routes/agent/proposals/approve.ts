import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { FarmTask, ProposalChangeItem } from '../../../../src/types/agrovana.js';
import { validatePlanProposal } from '../../../_lib/agronomy.js';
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
      'Payload persetujuan tidak valid.',
      parsed.error.flatten()
    );
  }

  const { notes, editedChanges } = parsed.data;
  const adminClient = getSupabaseAdmin();

  if (auth.isDemo || !adminClient) {
    return sendJson(res, 200, {
      proposalId,
      status: 'approved',
      decision: 'approved',
      notes,
      appliedAt: new Date().toISOString(),
      isDemo: true,
    });
  }

  const { data: proposal, error: fetchError } = await adminClient
    .from('plan_proposals')
    .select('*, crop_cycles!inner(id, planting_date, farms!inner(user_id))')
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
      `Proposal sudah berstatus "${proposal.status}" dan tidak dapat diproses ulang.`
    );
  }

  const proposalData = proposal.proposal_data as {
    proposalType?: 'reschedule' | 'initial_plan' | 'phase_suggestion';
    newBudget?: number;
    newTasks?: Array<Omit<FarmTask, 'id'>>;
    task?: Omit<FarmTask, 'id'>;
    changes?: ProposalChangeItem[];
  };

  if (proposalData?.proposalType === 'phase_suggestion') {
    const taskData = proposalData.task;
    if (!taskData || taskData.crop_cycle_id !== proposal.crop_cycle_id || !taskData.title || !/^\d{4}-\d{2}-\d{2}$/.test(taskData.scheduled_date) || !Number.isFinite(taskData.estimated_cost) || taskData.estimated_cost < 0) {
      return sendError(res, 422, 'Data usulan kegiatan per fase tidak valid.');
    }
    const { data: createdTask, error: taskError } = await adminClient
      .from('farm_tasks')
      .insert({ ...taskData, crop_cycle_id: proposal.crop_cycle_id, actual_cost: null, status: 'pending' })
      .select('*')
      .single();
    if (taskError) return sendError(res, 500, 'Gagal membuat jadwal dari saran fase.', taskError.message);

    const decidedAt = new Date().toISOString();
    await adminClient.from('approvals').insert({
      proposal_id: proposalId,
      user_id: auth.userId,
      decision: 'approved',
      notes: notes || null,
      decided_at: decidedAt,
    });
    const { error: applyError } = await adminClient
      .from('plan_proposals')
      .update({ status: 'applied' })
      .eq('id', proposalId)
      .eq('status', 'pending');
    if (applyError) return sendError(res, 500, 'Kegiatan dibuat tetapi status proposal gagal diperbarui.', applyError.message);
    await adminClient
      .from('phase_suggestions')
      .update({ status: 'approved', decided_at: decidedAt })
      .eq('proposal_id', proposalId);
    return sendJson(res, 200, {
      proposalId,
      proposalType: 'phase_suggestion',
      status: 'applied',
      decision: 'approved',
      createdTasks: [createdTask as FarmTask],
      cropCycleId: proposal.crop_cycle_id,
      appliedAt: decidedAt,
    });
  }

  if (proposalData?.proposalType === 'initial_plan') {
    const newTasks = Array.isArray(proposalData.newTasks)
      ? proposalData.newTasks
      : [];
    const newBudget = Number(proposalData.newBudget ?? 0);

    const totalCost = newTasks.reduce((s, t) => s + Number(t.estimated_cost || 0), 0);
    if (newBudget < 0 || totalCost > newBudget) {
      return sendError(
        res,
        422,
        'Total estimasi jadwal awal melebihi anggaran yang ditetapkan.'
      );
    }

    const { data: cycleToActivate, error: cycleLookupError } = await adminClient
      .from('crop_cycles')
      .select('id, farm_id')
      .eq('id', proposal.crop_cycle_id)
      .maybeSingle();
    if (cycleLookupError) {
      return sendError(res, 500, 'Gagal memeriksa siklus budidaya.', cycleLookupError.message);
    }

    if (cycleToActivate?.farm_id) {
      const { error: closeError } = await adminClient
        .from('crop_cycles')
        .update({ status: 'completed' })
        .eq('farm_id', cycleToActivate.farm_id)
        .eq('status', 'active')
        .neq('id', proposal.crop_cycle_id);
      if (closeError) {
        return sendError(res, 500, 'Gagal menutup siklus aktif sebelumnya.', closeError.message);
      }
    }

    await adminClient
      .from('crop_cycles')
      .update({ status: 'active' })
      .eq('id', proposal.crop_cycle_id);

    if (newBudget > 0) {
      const { error: budgetErr } = await adminClient
        .from('farm_budgets')
        .upsert(
          {
            crop_cycle_id: proposal.crop_cycle_id,
            total_budget: newBudget,
            currency: 'IDR',
          },
          { onConflict: 'crop_cycle_id' }
        );
      if (budgetErr) {
        return sendError(res, 500, 'Gagal menyimpan anggaran baru.', budgetErr.message);
      }
    }

    let createdTasks: FarmTask[] = [];
    if (newTasks.length > 0) {
      const payload = newTasks.map((t) => ({
        ...t,
        crop_cycle_id: proposal.crop_cycle_id,
      }));
      const { data: insertedTasks, error: insertErr } = await adminClient
        .from('farm_tasks')
        .insert(payload)
        .select('*');

      if (insertErr) {
        await adminClient
          .from('plan_proposals')
          .update({ status: 'failed' })
          .eq('id', proposalId);
        return sendError(
          res,
          500,
          'Gagal menyimpan daftar kegiatan awal ke database.',
          insertErr.message
        );
      }
      createdTasks = (insertedTasks || []) as FarmTask[];
    }

    const decidedAt = new Date().toISOString();
    await adminClient.from('approvals').insert({
      proposal_id: proposalId,
      user_id: auth.userId,
      decision: 'approved',
      notes: notes || null,
      decided_at: decidedAt,
    });

    await adminClient
      .from('plan_proposals')
      .update({ status: 'applied' })
      .eq('id', proposalId);

    return sendJson(res, 200, {
      proposalId,
      proposalType: 'initial_plan',
      status: 'applied',
      decision: 'approved',
      notes,
      appliedBudget: newBudget,
      createdTasks,
      cropCycleId: proposal.crop_cycle_id,
      appliedAt: decidedAt,
    });
  }

  const baseChanges = Array.isArray(proposalData?.changes)
    ? proposalData.changes
    : [];

  const editMap = new Map(
    (editedChanges || []).map((e) => [e.taskId, e])
  );
  const finalChanges: ProposalChangeItem[] = baseChanges.map((c) => {
    const edit = editMap.get(c.taskId);
    return edit
      ? { ...c, newDate: edit.newDate, newCost: edit.newCost }
      : c;
  });

  const [{ data: tasksData }, { data: budgetData }] = await Promise.all([
    adminClient
      .from('farm_tasks')
      .select('*')
      .eq('crop_cycle_id', proposal.crop_cycle_id),
    adminClient
      .from('farm_budgets')
      .select('total_budget')
      .eq('crop_cycle_id', proposal.crop_cycle_id)
      .maybeSingle(),
  ]);

  const tasks = (tasksData || []) as FarmTask[];
  const totalBudget = Number(budgetData?.total_budget ?? 0);
  const plantingDate = String(
    (proposal.crop_cycles as { planting_date?: string })?.planting_date ||
      '2026-01-01'
  );

  const validation = validatePlanProposal(
    tasks,
    totalBudget,
    plantingDate,
    finalChanges
  );
  if (!validation.valid) {
    return sendError(
      res,
      422,
      'Perubahan gagal validasi agronomi/anggaran.',
      validation.errors
    );
  }

  for (const change of finalChanges) {
    const { error: updateErr } = await adminClient
      .from('farm_tasks')
      .update({
        scheduled_date: change.newDate,
        estimated_cost: change.newCost,
        status: 'rescheduled',
      })
      .eq('id', change.taskId)
      .eq('crop_cycle_id', proposal.crop_cycle_id);

    if (updateErr) {
      await adminClient
        .from('plan_proposals')
        .update({ status: 'failed' })
        .eq('id', proposalId);
      return sendError(
        res,
        500,
        'Gagal menyimpan perubahan jadwal ke database.',
        updateErr.message
      );
    }
  }

  const decidedAt = new Date().toISOString();

  await adminClient.from('approvals').insert({
    proposal_id: proposalId,
    user_id: auth.userId,
    decision: 'approved',
    notes: notes || null,
    decided_at: decidedAt,
  });

  await adminClient
    .from('plan_proposals')
    .update({ status: 'applied' })
    .eq('id', proposalId);

  return sendJson(res, 200, {
    proposalId,
    status: 'applied',
    decision: 'approved',
    notes,
    appliedChanges: finalChanges,
    appliedAt: decidedAt,
  });
}
