import type { VercelRequest } from '@vercel/node';
import { getSupabaseAdmin } from './supabase.js';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  isDemo: boolean;
}

/**
 * Verifies the incoming request using Supabase Auth Bearer JWT.
 * Falls back to stateless demo mode ONLY when the client explicitly sends
 * `x-agrovana-demo: true` and no Bearer token is present (for one-click demo evaluation).
 */
export async function authenticateRequest(
  req: VercelRequest
): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.authorization;
  const token =
    typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';

  if (token) {
    const admin = getSupabaseAdmin();
    if (!admin) {
      return null;
    }
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      return null;
    }
    return {
      userId: data.user.id,
      email: data.user.email || '',
      isDemo: false,
    };
  }

  const isDemoHeader = req.headers['x-agrovana-demo'] === 'true';
  if (isDemoHeader) {
    return {
      userId: 'demo-user',
      email: process.env.VITE_DEMO_EMAIL || 'demo@agrovana.id',
      isDemo: true,
    };
  }

  return null;
}
