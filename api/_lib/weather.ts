import type { SupabaseClient } from '@supabase/supabase-js';
import type { Farm, WeatherForecastDay } from '../../src/types/agrovana.js';

const CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 hours cache per PRD 7.3
const EXTERNAL_API_TIMEOUT_MS = 3500;

const DAY_NAMES_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function getDayNameId(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 'Hari';
  return DAY_NAMES_ID[d.getUTCDay()] || 'Hari';
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

/**
 * Maps known Indonesian rice regions to BMKG adm4 codes.
 * Defaults to Karawang Barat (32.15.01.1001) if location is in Karawang/Jawa Barat.
 */
function resolveBmkgAdm4(locationName: string): string | null {
  const loc = locationName.toLowerCase();
  if (loc.includes('karawang')) return '32.15.01.1001';
  if (loc.includes('subang')) return '32.13.03.2001';
  if (loc.includes('indramayu')) return '32.12.15.2001';
  if (loc.includes('bogor')) return '32.01.01.2001';
  if (loc.includes('cianjur')) return '32.03.01.2001';
  return null;
}

async function fetchFromBmkg(adm4: string): Promise<WeatherForecastDay[] | null> {
  try {
    const url = `https://api.bmkg.go.id/publik/prakiraan-cuaca?adm4=${encodeURIComponent(adm4)}`;
    const response = await fetch(url, {
      signal: AbortSignal.timeout(EXTERNAL_API_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return null;

    const json = (await response.json()) as {
      data?: Array<{
        cuaca?: Array<
          Array<{
            local_datetime?: string;
            t?: number;
            tp?: number;
            hu?: number;
            ws?: number;
            weather_desc?: string;
          }>
        >;
      }>;
    };

    const blocks = json.data?.[0]?.cuaca;
    if (!Array.isArray(blocks) || blocks.length === 0) return null;

    const nowIso = new Date().toISOString();
    const byDate = new Map<
      string,
      {
        temps: number[];
        precips: number[];
        humidities: number[];
        winds: number[];
        conditions: string[];
      }
    >();

    for (const dayGroup of blocks) {
      if (!Array.isArray(dayGroup)) continue;
      for (const slot of dayGroup) {
        const dt = slot.local_datetime?.slice(0, 10);
        if (!dt) continue;
        const entry = byDate.get(dt) || {
          temps: [],
          precips: [],
          humidities: [],
          winds: [],
          conditions: [],
        };
        if (typeof slot.t === 'number') entry.temps.push(slot.t);
        if (typeof slot.tp === 'number') entry.precips.push(slot.tp);
        if (typeof slot.hu === 'number') entry.humidities.push(slot.hu);
        if (typeof slot.ws === 'number') entry.winds.push(slot.ws);
        if (slot.weather_desc) entry.conditions.push(slot.weather_desc);
        byDate.set(dt, entry);
      }
    }

    const days: WeatherForecastDay[] = [];
    for (const [date, agg] of Array.from(byDate.entries()).sort((a, b) =>
      a[0].localeCompare(b[0])
    )) {
      const tempMax = agg.temps.length ? Math.round(Math.max(...agg.temps)) : 31;
      const tempMin = agg.temps.length ? Math.round(Math.min(...agg.temps)) : 24;
      const totalRain = Number(
        agg.precips.reduce((sum, v) => sum + v, 0).toFixed(1)
      );
      const avgHum = agg.humidities.length
        ? Math.round(agg.humidities.reduce((s, v) => s + v, 0) / agg.humidities.length)
        : 80;
      const avgWind = agg.winds.length
        ? Math.round(agg.winds.reduce((s, v) => s + v, 0) / agg.winds.length)
        : 10;

      days.push({
        date,
        dayName: getDayNameId(date),
        condition: agg.conditions[Math.floor(agg.conditions.length / 2)] || 'Berawan',
        tempMax,
        tempMin,
        feelsLike: tempMax + 2,
        precipitationMm: totalRain,
        humidity: avgHum,
        windSpeedKmh: avgWind,
        source: 'BMKG',
        fetchedAt: nowIso,
      });
    }

    return days.slice(0, 7);
  } catch {
    return null;
  }
}

async function fetchFromNasaPower(
  latitude: number,
  longitude: number
): Promise<WeatherForecastDay[] | null> {
  try {
    const end = new Date();
    end.setUTCDate(end.getUTCDate() - 2);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 4);

    const fmt = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '');
    const url = `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN,PRECTOTCORR,RH2M,WS2M&community=AG&longitude=${longitude}&latitude=${latitude}&start=${fmt(
      start
    )}&end=${fmt(end)}&format=JSON`;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(EXTERNAL_API_TIMEOUT_MS),
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return null;

    const json = (await response.json()) as {
      properties?: {
        parameter?: {
          T2M_MAX?: Record<string, number>;
          T2M_MIN?: Record<string, number>;
          PRECTOTCORR?: Record<string, number>;
          RH2M?: Record<string, number>;
          WS2M?: Record<string, number>;
        };
      };
    };

    const params = json.properties?.parameter;
    if (!params?.PRECTOTCORR) return null;

    const nowIso = new Date().toISOString();
    const dates = Object.keys(params.PRECTOTCORR).sort();

    return dates.map((rawDate) => {
      const isoDate = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`;
      const rain = Math.max(0, Number((params.PRECTOTCORR?.[rawDate] ?? 0).toFixed(1)));
      const tMax = Math.round(params.T2M_MAX?.[rawDate] ?? 31);
      const tMin = Math.round(params.T2M_MIN?.[rawDate] ?? 24);
      const hum = Math.round(params.RH2M?.[rawDate] ?? 80);
      const wind = Math.round((params.WS2M?.[rawDate] ?? 2.5) * 3.6);

      return {
        date: isoDate,
        dayName: getDayNameId(isoDate),
        condition: rain >= 15 ? 'Hujan Lebat (Historis)' : rain >= 3 ? 'Hujan Ringan' : 'Berawan',
        tempMax: tMax,
        tempMin: tMin,
        feelsLike: tMax + 2,
        precipitationMm: rain,
        humidity: hum,
        windSpeedKmh: wind,
        source: 'NASA_POWER',
        fetchedAt: nowIso,
      };
    });
  } catch {
    return null;
  }
}

export interface WeatherServiceResult {
  forecast: WeatherForecastDay[];
  source: 'BMKG' | 'NASA_POWER' | 'CACHE' | 'UNAVAILABLE';
  fetchedAt: string;
  isCached: boolean;
  uncertaintyNote?: string;
}

/**
 * Retrieves weather forecast for a farm:
 * 1. Checks `weather_snapshots` cache (3h TTL) in Supabase if available.
 * 2. Calls BMKG API with 3.5s timeout.
 * 3. Falls back to NASA POWER agro-climatology or stale DB snapshot if BMKG fails.
 * Never fabricates fake weather data when all sources fail.
 */
export async function getWeatherForFarm(
  farm: Pick<Farm, 'id' | 'location_name' | 'latitude' | 'longitude'>,
  adminClient: SupabaseClient | null
): Promise<WeatherServiceResult> {
  const canUseDb = Boolean(adminClient && isUuid(farm.id));

  // 1. Check fresh cache in weather_snapshots
  if (canUseDb && adminClient) {
    const { data: cachedRows } = await adminClient
      .from('weather_snapshots')
      .select('*')
      .eq('farm_id', farm.id)
      .order('fetched_at', { ascending: false })
      .limit(7);

    if (cachedRows && cachedRows.length > 0) {
      const latestFetched = new Date(cachedRows[0].fetched_at).getTime();
      if (Date.now() - latestFetched < CACHE_TTL_MS) {
        const forecast: WeatherForecastDay[] = cachedRows
          .map((row) => ({
            date: row.forecast_date,
            dayName: getDayNameId(row.forecast_date),
            condition: row.weather_condition || 'Berawan',
            tempMax: Number(row.temperature ?? 31),
            tempMin: Math.max(20, Number(row.temperature ?? 31) - 6),
            feelsLike: Number(row.temperature ?? 31) + 2,
            precipitationMm: Number(row.precipitation ?? 0),
            humidity: Number((row.raw_data as { humidity?: number } | null)?.humidity ?? 80),
            windSpeedKmh: Number((row.raw_data as { windSpeedKmh?: number } | null)?.windSpeedKmh ?? 10),
            source: row.source,
            fetchedAt: row.fetched_at,
          }))
          .sort((a, b) => a.date.localeCompare(b.date));

        return {
          forecast,
          source: 'CACHE',
          fetchedAt: cachedRows[0].fetched_at,
          isCached: true,
        };
      }
    }
  }

  // 2. Try live BMKG API
  const adm4 = resolveBmkgAdm4(farm.location_name);
  let liveForecast = adm4 ? await fetchFromBmkg(adm4) : null;
  let sourceUsed: 'BMKG' | 'NASA_POWER' = 'BMKG';
  let uncertaintyNote: string | undefined;

  // 3. Fallback to NASA POWER if BMKG unavailable
  if (!liveForecast || liveForecast.length === 0) {
    liveForecast = await fetchFromNasaPower(farm.latitude, farm.longitude);
    sourceUsed = 'NASA_POWER';
    uncertaintyNote =
      'Prakiraan BMKG tidak merespons tepat waktu; menggunakan data meteorologi NASA POWER sebagai referensi pendukung.';
  }

  if (liveForecast && liveForecast.length > 0) {
    // Persist snapshot to Supabase if using real DB
    if (canUseDb && adminClient) {
      const rowsToInsert = liveForecast.map((day) => ({
        farm_id: farm.id,
        source: day.source,
        forecast_date: day.date,
        temperature: day.tempMax,
        precipitation: day.precipitationMm,
        weather_condition: day.condition,
        fetched_at: day.fetchedAt,
        raw_data: {
          tempMin: day.tempMin,
          humidity: day.humidity,
          windSpeedKmh: day.windSpeedKmh,
        },
      }));
      await adminClient.from('weather_snapshots').insert(rowsToInsert);
    }

    return {
      forecast: liveForecast,
      source: sourceUsed,
      fetchedAt: liveForecast[0].fetchedAt,
      isCached: false,
      uncertaintyNote,
    };
  }

  // 4. Stale DB fallback if both external APIs failed
  if (canUseDb && adminClient) {
    const { data: staleRows } = await adminClient
      .from('weather_snapshots')
      .select('*')
      .eq('farm_id', farm.id)
      .order('fetched_at', { ascending: false })
      .limit(7);

    if (staleRows && staleRows.length > 0) {
      const forecast: WeatherForecastDay[] = staleRows
        .map((row) => ({
          date: row.forecast_date,
          dayName: getDayNameId(row.forecast_date),
          condition: row.weather_condition || 'Berawan',
          tempMax: Number(row.temperature ?? 31),
          tempMin: Math.max(20, Number(row.temperature ?? 31) - 6),
          feelsLike: Number(row.temperature ?? 31) + 2,
          precipitationMm: Number(row.precipitation ?? 0),
          humidity: 80,
          windSpeedKmh: 10,
          source: row.source,
          fetchedAt: row.fetched_at,
        }))
        .sort((a, b) => a.date.localeCompare(b.date));

      return {
        forecast,
        source: 'CACHE',
        fetchedAt: staleRows[0].fetched_at,
        isCached: true,
        uncertaintyNote:
          'API cuaca eksternal sedang tidak dapat dijangkau; menampilkan snapshot cuaca terakhir yang tersimpan.',
      };
    }
  }

  // 5. Explicit unavailable state (never fabricate data)
  return {
    forecast: [],
    source: 'UNAVAILABLE',
    fetchedAt: new Date().toISOString(),
    isCached: false,
    uncertaintyNote:
      'Data cuaca dari BMKG maupun NASA POWER sedang tidak tersedia. Evaluasi cuaca ditandai sebagai tidak diketahui.',
  };
}
