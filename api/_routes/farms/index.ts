import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../_lib/auth.js';
import { getSupabaseAdmin } from '../../_lib/supabase.js';
import {
  CreateFarmSchema,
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
      return sendJson(res, 200, { farms: [], isDemo: true });
    }
    if (req.method === 'POST') {
      const parsed = CreateFarmSchema.safeParse(req.body);
      if (!parsed.success) {
        return sendError(res, 400, 'Data lahan tidak valid.', parsed.error.flatten());
      }
      return sendJson(res, 201, {
        farm: { ...parsed.data, id: `farm-${Date.now()}` },
        isDemo: true,
      });
    }
    return sendError(res, 405, 'Method not allowed');
  }

  if (req.method === 'GET') {
    const { data, error } = await adminClient
      .from('farms')
      .select('*')
      .eq('user_id', auth.userId)
      .order('created_at', { ascending: true });

    if (error) {
      return sendError(res, 500, 'Gagal memuat daftar lahan.', error.message);
    }
    return sendJson(res, 200, { farms: data || [] });
  }

  if (req.method === 'POST') {
    const parsed = CreateFarmSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(res, 400, 'Data lahan tidak valid.', parsed.error.flatten());
    }

    const { data, error } = await adminClient
      .from('farms')
      .insert({
        user_id: auth.userId,
        ...parsed.data,
      })
      .select('*')
      .single();

    if (error) {
      return sendError(res, 500, 'Gagal menyimpan lahan baru.', error.message);
    }
    return sendJson(res, 201, { farm: data });
  }

  return sendError(res, 405, 'Method not allowed');
}
