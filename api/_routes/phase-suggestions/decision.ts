import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../_lib/auth.js';
import { getSupabaseAdmin } from '../../_lib/supabase.js';
import { sendError, sendJson } from '../../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return sendError(res, 405, 'Method not allowed');
  const auth = await authenticateRequest(req);
  if (!auth) return sendError(res, 401, 'Unauthorized');
  const id = String(req.query.id || '');
  const decision = req.body?.decision;
  if (!id || !['approved', 'rejected'].includes(decision)) return sendError(res, 400, 'Keputusan tidak valid.');
  const db = getSupabaseAdmin();
  if (!db || auth.isDemo) return sendError(res, 503, 'Keputusan perlu koneksi database.');
  const { data: row, error } = await db.from('phase_suggestions').select('*, crop_cycles!inner(id, farms!inner(user_id))').eq('id', id).eq('crop_cycles.farms.user_id', auth.userId).maybeSingle();
  if (error) return sendError(res, 500, 'Gagal membaca saran.', error.message);
  if (!row) return sendError(res, 404, 'Saran tidak ditemukan.');
  if (row.status !== 'pending') return sendError(res, 409, 'Saran ini sudah diputuskan.');
  let task = null;
  if (decision === 'approved') {
    const validTaskTypes = new Set(['persiapan_lahan', 'persemaian', 'penanaman', 'pemupukan', 'pengairan', 'pemeliharaan', 'panen', 'lainnya']);
    const data = row.suggestion_data as { title: string; description: string; task_type: string; scheduled_date: string; estimated_cost: number };
    const safeTaskType = validTaskTypes.has(data.task_type) ? data.task_type : 'pemeliharaan';
    const { data: created, error: taskError } = await db.from('farm_tasks').insert({ crop_cycle_id: row.crop_cycle_id, title: data.title, description: data.description, task_type: safeTaskType, scheduled_date: data.scheduled_date, estimated_cost: data.estimated_cost, actual_cost: null, status: 'pending' }).select('*').single();
    if (taskError) return sendError(res, 500, 'Gagal membuat jadwal kegiatan.', taskError.message);
    task = created;
  }
  const { data: updated, error: updateError } = await db.from('phase_suggestions').update({ status: decision, decided_at: new Date().toISOString() }).eq('id', id).eq('status', 'pending').select('*').single();
  if (updateError) return sendError(res, 500, 'Gagal menyimpan keputusan.', updateError.message);
  return sendJson(res, 200, { suggestion: updated, task });
}
