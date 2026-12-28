import { useEffect, useState } from 'react';
import {
  MapPin,
  CloudRain,
  Wind,
  Droplets,
  Thermometer,
  Sun,
  Info,
  RefreshCw,
} from 'lucide-react';
import type { Farm, WeatherForecastDay } from '../types/agrovana';

interface WeatherPageProps {
  farms: Farm[];
  weather: WeatherForecastDay[];
  onSelectFarm?: (farmId: string) => Promise<void> | void;
}

export function WeatherPage({ farms, weather, onSelectFarm }: WeatherPageProps) {
  const [unit, setUnit] = useState<'C' | 'F'>('C');
  const [selectedFarmId, setSelectedFarmId] = useState(farms[0]?.id ?? '');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!selectedFarmId && farms[0]?.id) {
      setSelectedFarmId(farms[0].id);
    }
  }, [farms, selectedFarmId]);

  const selectedFarm = farms.find((f) => f.id === selectedFarmId) ?? farms[0];
  const today = weather[0];
  const upcoming = weather.slice(1);

  const handleFarmChange = async (farmId: string) => {
    setSelectedFarmId(farmId);
    if (onSelectFarm) {
      setRefreshing(true);
      try {
        await onSelectFarm(farmId);
      } finally {
        setRefreshing(false);
      }
    }
  };

  const handleRefresh = async () => {
    if (!selectedFarm || !onSelectFarm || refreshing) return;
    setRefreshing(true);
    try {
      await onSelectFarm(selectedFarm.id);
    } finally {
      setRefreshing(false);
    }
  };

  const convert = (c: number) => (unit === 'C' ? c : Math.round((c * 9) / 5 + 32));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#101318]">Pemantauan Cuaca & Iklim</h1>
          <p className="text-sm text-[#64758c] mt-0.5">
            Prakiraan cuaca BMKG dan dukungan data meteorologi historis NASA POWER
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedFarmId}
            onChange={(e) => void handleFarmChange(e.target.value)}
            disabled={farms.length === 0}
            className="h-9 px-3 text-xs font-medium bg-white border border-[#cfdbe7] rounded-lg text-[#101318] disabled:opacity-60"
          >
            {farms.length === 0 ? (
              <option value="">Belum ada lahan</option>
            ) : (
              farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={!selectedFarm || refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#cfdbe7] text-xs text-[#64758c] hover:bg-[#f8fafc] disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#16a34a] ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Memuat...' : `Snapshot: ${today?.fetchedAt ?? '-'}`}</span>
          </button>
        </div>
      </div>

      {!selectedFarm || !today ? (
        <div className="bg-white rounded-xl border border-[#e0e8f0] p-10 text-center space-y-2">
          <MapPin className="w-8 h-8 text-[#16a34a] mx-auto" />
          <h2 className="text-base font-semibold text-[#101318]">
            Belum Ada Data Cuaca Lahan
          </h2>
          <p className="text-xs text-[#64758c] max-w-md mx-auto">
            Tambahkan lahan pertanian Anda di menu <strong>Manajemen Lahan</strong> agar sistem
            dapat mengambil prakiraan cuaca real-time sesuai koordinat lokasi lahan Anda.
          </p>
        </div>
      ) : (
      <>

      {/* Main 2-Column Layout inspired by Figma Weather Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Hero Weather + Next Days Forecast */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-xl border border-[#e0e8f0] p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16a34a] text-white text-xs font-medium">
                <MapPin className="w-3.5 h-3.5" />
                {selectedFarm?.location_name}
              </span>

              <div className="inline-flex items-center bg-[#e2e8f0] rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => setUnit('C')}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    unit === 'C' ? 'bg-[#16a34a] text-white' : 'text-[#101318]'
                  }`}
                >
                  C
                </button>
                <button
                  type="button"
                  onClick={() => setUnit('F')}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    unit === 'F' ? 'bg-[#16a34a] text-white' : 'text-[#101318]'
                  }`}
                >
                  F
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between mt-6">
              <div>
                <p className="text-lg font-medium text-[#101318]">{today?.dayName}</p>
                <p className="text-xs text-[#586c85]">{today?.date}</p>
              </div>

              <div className="w-16 h-16 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
                {today?.precipitationMm > 5 ? (
                  <CloudRain className="w-9 h-9" />
                ) : (
                  <Sun className="w-9 h-9 text-amber-500" />
                )}
              </div>

              <div className="text-right">
                <p className="text-2xl font-semibold text-[#101318]">
                  {convert(today.currentTemp ?? today.tempMax)}°{unit}
                  <span className="text-sm font-normal text-[#586c85]">
                    /{convert(today.tempMin)}°{unit}
                  </span>
                </p>
                <p className="text-sm font-semibold text-[#101318] mt-1">{today?.condition}</p>
                <p className="text-xs text-[#586c85]">
                  Terasa seperti {convert(today?.feelsLike ?? 30)}°
                </p>
              </div>
            </div>
          </div>

          {/* Prakiraan Hari Berikutnya (Inner cards #f8fafc) */}
          <div className="bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#101318]">Prakiraan Hari Berikutnya</h2>
            {upcoming.map((day) => (
              <div
                key={day.date}
                className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e0e8f0] flex items-center justify-between"
              >
                <div>
                  <p className="text-[11px] text-[#586c85]">{day.date}</p>
                  <p className="text-sm font-medium text-[#101318]">{day.dayName}</p>
                  <p className="text-xs text-[#586c85]">
                    {day.condition} · Hujan {day.precipitationMm} mm
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {day.precipitationMm > 5 ? (
                    <CloudRain className="w-6 h-6 text-sky-500" />
                  ) : (
                    <Sun className="w-6 h-6 text-amber-500" />
                  )}
                  <p className="text-sm font-semibold text-[#101318]">
                    {convert(day.tempMax)}°{' '}
                    <span className="text-xs font-normal text-[#586c85]">
                      / {convert(day.tempMin)}°
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Today's Highlight + Agronomic & Source Transparency */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-xl border border-[#e0e8f0] p-5">
            <h2 className="text-sm font-semibold text-[#101318] mb-4">Sorotan Cuaca Hari Ini</h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-xl bg-[#f8fafc] border border-[#e0e8f0]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#101318]">
                  <CloudRain className="w-4 h-4 text-sky-600" />
                  <span>Curah Hujan</span>
                </div>
                <p className="text-xl font-semibold text-[#101318] mt-2">
                  {today?.precipitationMm} <span className="text-xs font-normal">mm</span>
                </p>
                <p className="text-[11px] text-[#586c85] mt-1">Risiko pencucian pupuk</p>
              </div>

              <div className="p-4 rounded-xl bg-[#f8fafc] border border-[#e0e8f0]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#101318]">
                  <Droplets className="w-4 h-4 text-blue-600" />
                  <span>Kelembapan</span>
                </div>
                <p className="text-xl font-semibold text-[#101318] mt-2">
                  {today?.humidity} <span className="text-xs font-normal">%</span>
                </p>
                <p className="text-[11px] text-[#586c85] mt-1">Pantau jamur/OPT</p>
              </div>

              <div className="p-4 rounded-xl bg-[#f8fafc] border border-[#e0e8f0]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#101318]">
                  <Wind className="w-4 h-4 text-emerald-600" />
                  <span>Kecepatan Angin</span>
                </div>
                <p className="text-xl font-semibold text-[#101318] mt-2">
                  {today?.windSpeedKmh} <span className="text-xs font-normal">km/j</span>
                </p>
                <p className="text-[11px] text-[#586c85] mt-1">Kondisi sedang</p>
              </div>

              <div className="p-4 rounded-xl bg-[#f8fafc] border border-[#e0e8f0]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#101318]">
                  <Thermometer className="w-4 h-4 text-amber-600" />
                  <span>Suhu Maks</span>
                </div>
                <p className="text-xl font-semibold text-[#101318] mt-2">
                  {convert(today?.tempMax ?? 28)}°{unit}
                </p>
                <p className="text-[11px] text-[#586c85] mt-1">Optimal vegetatif</p>
              </div>
            </div>
          </div>

          {/* Data Source Transparency (PRD Section 4.5 & 10) */}
          <div className="bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-[#16a34a]" />
              <h2 className="text-sm font-semibold text-[#101318]">
                Transparansi Sumber Data Cuaca & Iklim
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-lg bg-[#edfdf4] border border-[#bbf7d0]">
                <p className="font-semibold text-[#101318]">Prakiraan Terkini — BMKG API</p>
                <p className="text-[#586c85] mt-1 leading-relaxed">
                  Digunakan sebagai acuan utama untuk mengevaluasi jadwal kegiatan 1–3 hari ke depan
                  dan disimpan dalam <code>weather_snapshots</code>.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#f8fafc] border border-[#e0e8f0]">
                <p className="font-semibold text-[#101318]">Iklim Historis — NASA POWER</p>
                <p className="text-[#586c85] mt-1 leading-relaxed">
                  Data meteorologi historis sebagai pembanding pola musiman, tidak diperlakukan
                  sebagai prakiraan cuaca harian terkini.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
