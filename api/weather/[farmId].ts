import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../_lib/auth.js';
import { getSupabaseAdmin } from '../_lib/supabase.js';
import { sendError, sendJson } from '../_lib/validation.js';
import { getWeatherForFarm } from '../_lib/weather.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return sendError(res, 405, 'Method not allowed');
  }

  const auth = await authenticateRequest(req);
  if (!auth) {
    return sendError(res, 401, 'Unauthorized');
  }

  const farmId = String(req.query.farmId || '');
  if (!farmId) {
    return sendError(res, 400, 'farmId wajib diisi.');
  }

  const adminClient = getSupabaseAdmin();

  if (!auth.isDemo && adminClient) {
    const { data: farm, error } = await adminClient
      .from('farms')
      .select('id, location_name, latitude, longitude')
      .eq('id', farmId)
      .eq('user_id', auth.userId)
      .maybeSingle();

    if (error) {
      return sendError(res, 500, 'Gagal memuat data lahan.', error.message);
    }
    if (!farm) {
      return sendError(res, 404, 'Lahan tidak ditemukan.');
    }

    const weather = await getWeatherForFarm(
      {
        id: farm.id,
        location_name: farm.location_name,
        latitude: Number(farm.latitude ?? -6.3227),
        longitude: Number(farm.longitude ?? 107.3376),
      },
      adminClient
    );

    return sendJson(res, 200, weather);
  }

  // Demo mode default coordinates (Karawang / Subang)
  const locationName =
    farmId === 'farm-2' ? 'Subang, Jawa Barat' : 'Karawang, Jawa Barat';
  const latitude = farmId === 'farm-2' ? -6.5715 : -6.3227;
  const longitude = farmId === 'farm-2' ? 107.7587 : 107.3376;

  const weather = await getWeatherForFarm(
    { id: farmId, location_name: locationName, latitude, longitude },
    null
  );

  return sendJson(res, 200, weather);
}
