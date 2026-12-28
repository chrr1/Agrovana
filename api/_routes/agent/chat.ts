import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../_lib/auth.js';
import { getSupabaseAdmin } from '../../_lib/supabase.js';
import {
  AgentChatRequestSchema,
  sendError,
  sendJson,
} from '../../_lib/validation.js';
import { runAgrovanaAgent } from '../../_lib/agent/orchestrator.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'Method not allowed');
  }

  const auth = await authenticateRequest(req);
  if (!auth) {
    return sendError(res, 401, 'Unauthorized: silakan login terlebih dahulu.');
  }

  const parsed = AgentChatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(
      res,
      400,
      'Payload permintaan tidak valid.',
      parsed.error.flatten()
    );
  }

  const { prompt, farmId, cropCycleId, demoContext } = parsed.data;
  const adminClient = getSupabaseAdmin();

  const result = await runAgrovanaAgent({
    userId: auth.userId,
    isDemo: auth.isDemo,
    prompt,
    farmId,
    cropCycleId,
    adminClient,
    demoState: demoContext,
  });

  return sendJson(res, 200, result);
}
