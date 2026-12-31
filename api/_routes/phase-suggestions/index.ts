import { createHash } from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest } from '../../_lib/auth.js';
import { getSupabaseAdmin } from '../../_lib/supabase.js';
import { sendError, sendJson } from '../../_lib/validation.js';

const stages = ['persiapan_lahan', 'persemaian', 'penanaman', 'vegetatif', 'reproduktif', 'pematangan', 'panen'];
const validTaskTypes = new Set(['persiapan_lahan', 'persemaian', 'penanaman', 'pemupukan', 'pengairan', 'pemeliharaan', 'panen', 'lainnya']);
const stageNames: Record<string, string> = { persiapan_lahan: 'Persiapan Lahan', persemaian: 'Persemaian', penanaman: 'Penanaman', vegetatif: 'Vegetatif', reproduktif: 'Reproduktif', pematangan: 'Pematangan', panen: 'Panen' };

function normalizeTaskType(rawType: unknown, growthStage: string, title: string): string {
  if (typeof rawType === 'string' && validTaskTypes.has(rawType)) return rawType;
  const lower = title.toLowerCase();
  if (lower.includes('pupuk') || lower.includes('urea') || lower.includes('npk')) return 'pemupukan';
  if (lower.includes('air') || lower.includes('irigasi') || lower.includes('drainase') || lower.includes('genang') || lower.includes('kering')) return 'pengairan';
  if (validTaskTypes.has(growthStage)) return growthStage;
  return 'pemeliharaan';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return sendError(res, 405, 'Method not allowed');
  const auth = await authenticateRequest(req);
  if (!auth) return sendError(res, 401, 'Unauthorized');
  const { cropCycleId, growthStage, demoContext } = req.body || {};
  if (typeof cropCycleId !== 'string' || !stages.includes(growthStage)) return sendError(res, 400, 'Siklus dan fase tidak valid.');
  const db = getSupabaseAdmin();
  if (!auth.isDemo && !db) return sendError(res, 503, 'Koneksi database server belum tersedia.');

  let cycle: { id: string; farm_id: string; variety: string; planting_date: string; plant_condition_notes: string };
  let farm: { id: string; area_hectares: number; soil_notes: string };
  if (auth.isDemo) {
    const demoCycle = demoContext?.cycle;
    const demoFarm = demoContext?.farm;
    if (!demoCycle || !demoFarm || demoCycle.id !== cropCycleId || demoCycle.farm_id !== demoFarm.id) return sendError(res, 400, 'Konteks siklus demo tidak lengkap.');
    cycle = demoCycle;
    farm = demoFarm;
  } else {
    const { data, error } = await db!.from('crop_cycles').select('*, farms!inner(id, user_id, area_hectares, soil_notes)').eq('id', cropCycleId).eq('farms.user_id', auth.userId).maybeSingle();
    if (error) return sendError(res, 500, 'Gagal membaca kondisi budidaya.', error.message);
    if (!data) return sendError(res, 404, 'Siklus budidaya tidak ditemukan.');
    cycle = data;
    farm = data.farms as { id: string; area_hectares: number; soil_notes: string };
  }
  const context = { stage: growthStage, variety: cycle.variety, plantingDate: cycle.planting_date, plantCondition: cycle.plant_condition_notes, soil: farm.soil_notes, areaHectares: farm.area_hectares };
  const contextKey = createHash('sha256').update(JSON.stringify(context)).digest('hex');

  const suggestionKeyPrefix = `${contextKey}:gemini-v1:`;
  if (!auth.isDemo) {
    const { data: cached, error: cacheError } = await db!.from('phase_suggestions').select('*').eq('crop_cycle_id', cropCycleId).eq('growth_stage', growthStage).like('context_key', `${suggestionKeyPrefix}%`).order('created_at', { ascending: true });
    if (cacheError) return sendError(res, 500, 'Gagal memeriksa saran tersimpan.', cacheError.message);
    if (cached?.length) return sendJson(res, 200, { suggestions: cached, cached: true });
  }

  type SuggestionData = { title: string; description: string; task_type: string; scheduled_date: string; estimated_cost: number; reasoning: string };
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes('your-gemini-api-key')) return sendError(res, 503, 'GEMINI_API_KEY belum dikonfigurasi di environment server. Saran AI tidak dibuat.');
  let suggestions: SuggestionData[];
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Buat 4 alternatif kegiatan yang BERBEDA (jenis pekerjaan/metode) untuk fase ${stageNames[growthStage]}. Jangan mengulang satu saran dengan judul lain. Konteks: ${JSON.stringify(context)}. Rujukan teknis Kementan: persemaian menekankan media bersih/gembur dan pengelolaan kelembapan; panduan SRI menyebut pengaturan air sesuai fase (awal tanam 2-5 cm, vegetatif basah-kering berselang, fase generatif digenangi kembali, dan pengeringan menjelang panen); pemupukan perlu tepat jenis/dosis/waktu/cara/sasaran dan mengikuti kondisi lahan. Referensi: https://repository.pertanian.go.id/server/api/core/bitstreams/66d729ac-1386-437e-b472-bc64d8a81084/content ; https://ppid.pertanian.go.id/doc/64/panduan-teknologi-budidaya-padi-sri.pdf ; https://sulbar.brmp.pertanian.go.id/berita/pendampingan-teknis-pemupukan-padi-brmp-kawal-tahap-krusial-budidaya ; https://www.pertanian.go.id/. Jangan memberi dosis pupuk/pestisida tanpa data uji/rekomendasi setempat. Estimasi biaya total untuk luas ${farm.area_hectares} ha, tanggal YYYY-MM-DD sesuai fase/tanggal tanam. Kembalikan JSON array 4 objek, tiap objek berisi title, description, task_type (pilih satu dari: persiapan_lahan, persemaian, penanaman, pemupukan, pengairan, pemeliharaan, panen, lainnya), scheduled_date, estimated_cost (angka Rupiah), reasoning. Sebut asumsi dan sarankan verifikasi harga lokal.`;
    const result = await ai.models.generateContent({ model: process.env.GEMINI_MODEL || 'gemini-3-flash-preview', contents: prompt, config: { responseMimeType: 'application/json', temperature: 0.35 } });
    suggestions = JSON.parse(result.text || '') as SuggestionData[];
  } catch (error) {
    return sendError(res, 502, 'Gemini gagal menghasilkan saran. Periksa konfigurasi model/kunci dan coba lagi.', error instanceof Error ? error.message : String(error));
  }
  suggestions = suggestions.filter((s) => s && typeof s.title === 'string' && typeof s.description === 'string' && Number.isFinite(s.estimated_cost) && s.estimated_cost >= 0 && /^\d{4}-\d{2}-\d{2}$/.test(s.scheduled_date)).map((s) => ({ ...s, task_type: normalizeTaskType(s.task_type, growthStage, s.title) })).slice(0, 5);
  if (suggestions.length < 2) return sendError(res, 502, 'AI perlu menghasilkan minimal dua saran valid.');
  if (auth.isDemo) return sendJson(res, 200, { suggestions: suggestions.map((suggestion, index) => ({ id: `demo-gemini-${Date.now()}-${index}`, growth_stage: growthStage, suggestion_data: { ...suggestion, source: 'gemini' }, status: 'pending' })), cached: false, source: 'gemini' });
  const rows = suggestions.map((suggestion, index) => ({ crop_cycle_id: cropCycleId, farm_id: farm.id, growth_stage: growthStage, context_key: `${suggestionKeyPrefix}${index}`, suggestion_data: { ...suggestion, source: 'gemini' }, status: 'pending' }));
  const { error: insertError } = await db!.from('phase_suggestions').upsert(rows, { onConflict: 'crop_cycle_id,growth_stage,context_key', ignoreDuplicates: true });
  if (insertError) return sendError(res, 500, 'Gagal menyimpan saran.', insertError.message);
  const { data: saved, error: readError } = await db!.from('phase_suggestions').select('*').eq('crop_cycle_id', cropCycleId).eq('growth_stage', growthStage).like('context_key', `${suggestionKeyPrefix}%`).order('created_at', { ascending: true });
  if (readError) return sendError(res, 500, 'Gagal memuat saran tersimpan.', readError.message);
  return sendJson(res, 201, { suggestions: saved || [], cached: false, source: 'gemini' });
}
