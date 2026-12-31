import type { VercelRequest, VercelResponse } from '@vercel/node';
import { sendError } from './_lib/validation.js';
import agentChatHandler from './_routes/agent/chat.js';
import agentRunHandler from './_routes/agent/runs/byId.js';
import proposalDetailHandler from './_routes/agent/proposals/detail.js';
import proposalApproveHandler from './_routes/agent/proposals/approve.js';
import proposalRejectHandler from './_routes/agent/proposals/reject.js';
import weatherHandler from './_routes/weather/byFarmId.js';
import farmsIndexHandler from './_routes/farms/index.js';
import farmsIdHandler from './_routes/farms/byId.js';
import cropCyclesIndexHandler from './_routes/crop-cycles/index.js';
import cropCyclesIdHandler from './_routes/crop-cycles/byId.js';
import schedulesIndexHandler from './_routes/schedules/index.js';
import schedulesIdHandler from './_routes/schedules/byId.js';
import budgetsIndexHandler from './_routes/budgets/index.js';
import budgetsIdHandler from './_routes/budgets/byCycleId.js';
import phaseSuggestionsHandler from './_routes/phase-suggestions/index.js';
import phaseSuggestionDecisionHandler from './_routes/phase-suggestions/decision.js';

function getPathSegments(req: VercelRequest): string[] {
  const urlPath = (req.url || '').split('?')[0];
  const trimmed = urlPath.replace(/^\/api\/?/, '').replace(/^\/+|\/+$/g, '');
  if (!trimmed) return [];
  return trimmed.split('/').map((seg) => decodeURIComponent(seg));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const segments = getPathSegments(req);
  const [first, second, third, fourth] = segments;

  if (first === 'phase-suggestions' && segments.length === 1) {
    return phaseSuggestionsHandler(req, res);
  }
  if (first === 'phase-suggestions' && second && third === 'decision' && segments.length === 3) {
    req.query = { ...req.query, id: second };
    return phaseSuggestionDecisionHandler(req, res);
  }

  if (first === 'agent') {
    if (second === 'chat' && segments.length === 2) {
      return agentChatHandler(req, res);
    }
    if (second === 'runs' && third && segments.length === 3) {
      req.query = { ...req.query, id: third };
      return agentRunHandler(req, res);
    }
    if (second === 'proposals' && third) {
      req.query = { ...req.query, id: third };
      if (segments.length === 3) {
        return proposalDetailHandler(req, res);
      }
      if (fourth === 'approve' && segments.length === 4) {
        return proposalApproveHandler(req, res);
      }
      if (fourth === 'reject' && segments.length === 4) {
        return proposalRejectHandler(req, res);
      }
    }
  }

  if (first === 'weather' && second && segments.length === 2) {
    req.query = { ...req.query, farmId: second };
    return weatherHandler(req, res);
  }

  if (first === 'farms') {
    if (segments.length === 1) {
      return farmsIndexHandler(req, res);
    }
    if (second && segments.length === 2) {
      req.query = { ...req.query, id: second };
      return farmsIdHandler(req, res);
    }
  }

  if (first === 'crop-cycles') {
    if (segments.length === 1) {
      return cropCyclesIndexHandler(req, res);
    }
    if (second && segments.length === 2) {
      req.query = { ...req.query, id: second };
      return cropCyclesIdHandler(req, res);
    }
  }

  if (first === 'schedules') {
    if (segments.length === 1) {
      return schedulesIndexHandler(req, res);
    }
    if (second && segments.length === 2) {
      req.query = { ...req.query, id: second };
      return schedulesIdHandler(req, res);
    }
  }

  if (first === 'budgets') {
    if (segments.length === 1) {
      return budgetsIndexHandler(req, res);
    }
    if (second && segments.length === 2) {
      req.query = { ...req.query, cropCycleId: second };
      return budgetsIdHandler(req, res);
    }
  }

  return sendError(res, 404, `Endpoint /api/${segments.join('/')} tidak ditemukan.`);
}
