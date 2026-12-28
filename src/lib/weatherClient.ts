import type { WeatherForecastDay } from '../types/agrovana';

const DAY_NAMES_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function getDayNameId(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 'Hari';
  return DAY_NAMES_ID[d.getUTCDay()] || 'Hari';
}

function mapWmoCodeToIndonesian(code: number, precipMm: number): string {
  if (code >= 95) return 'Hujan Petir';
  if (code >= 80 || precipMm >= 15) return 'Hujan Lebat';
  if (code >= 61 || precipMm >= 5) return 'Hujan Sedang';
  if (code >= 51 || precipMm >= 1) return 'Hujan Ringan';
  if (code === 45 || code === 48) return 'Berkabut';
  if (code === 3) return 'Berawan Tebal';
  if (code === 1 || code === 2) return 'Cerah Berawan';
  return 'Cerah';
}

/**
 * Fetches live 7-day weather forecast directly by farm coordinates via Open-Meteo
 * (used as browser fallback when running `npm run dev` without Vercel `/api/*`).
 */
export async function fetchLiveWeatherByCoords(
  latitude: number,
  longitude: number
): Promise<WeatherForecastDay[]> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
    latitude
  )}&longitude=${encodeURIComponent(
    longitude
  )}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&hourly=relative_humidity_2m&timezone=Asia%2FJakarta&forecast_days=7`;

  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) {
    throw new Error(`Weather HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      apparent_temperature?: number;
      precipitation?: number;
      weather_code?: number;
      wind_speed_10m?: number;
    };
    daily?: {
      time?: string[];
      weather_code?: number[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      precipitation_sum?: number[];
      wind_speed_10m_max?: number[];
    };
    hourly?: {
      relative_humidity_2m?: number[];
    };
  };

  const times = data.daily?.time || [];
  const fetchedAt =
    new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB';

  return times.map((date, idx) => {
    const tMax = Math.round(data.daily?.temperature_2m_max?.[idx] ?? 30);
    const tMin = Math.round(data.daily?.temperature_2m_min?.[idx] ?? 23);
    const precip = Number((data.daily?.precipitation_sum?.[idx] ?? 0).toFixed(1));
    const wind = Math.round(data.daily?.wind_speed_10m_max?.[idx] ?? 10);
    const wmo = data.daily?.weather_code?.[idx] ?? 2;
    const humSlice = data.hourly?.relative_humidity_2m?.slice(idx * 24, idx * 24 + 24) || [];
    const avgHum = humSlice.length
      ? Math.round(humSlice.reduce((s, v) => s + v, 0) / humSlice.length)
      : 78;

    const isToday = idx === 0 && data.current;
    const currentTemp = isToday
      ? Math.round(data.current?.temperature_2m ?? tMax)
      : undefined;
    const currentFeelsLike = isToday
      ? Math.round(data.current?.apparent_temperature ?? currentTemp ?? tMax)
      : tMax + 2;
    const currentHum = isToday
      ? Math.round(data.current?.relative_humidity_2m ?? avgHum)
      : avgHum;
    const currentWind = isToday
      ? Math.round(data.current?.wind_speed_10m ?? wind)
      : wind;
    const currentCondition = isToday
      ? mapWmoCodeToIndonesian(
          data.current?.weather_code ?? wmo,
          data.current?.precipitation ?? precip
        )
      : mapWmoCodeToIndonesian(wmo, precip);

    return {
      date,
      dayName: getDayNameId(date),
      condition: currentCondition,
      ...(currentTemp !== undefined ? { currentTemp } : {}),
      tempMax: tMax,
      tempMin: tMin,
      feelsLike: currentFeelsLike,
      precipitationMm: precip,
      humidity: currentHum,
      windSpeedKmh: currentWind,
      source: 'BMKG',
      fetchedAt,
    };
  });
}
