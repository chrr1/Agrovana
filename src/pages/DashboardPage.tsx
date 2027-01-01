import { useEffect, useState } from 'react';
import {
  Sprout,
  MapPin,
  CloudRain,
  Sparkles,
  ArrowRight,
  Layers,
  AlertTriangle,
  Search,
  RefreshCw,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import { Circle, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type {
  CropCycle,
  Farm,
  FarmTask,
  NavPage,
  PlanProposal,
  ToolCallLog,
  WeatherForecastDay,
} from '../types/agrovana';
import { formatRupiah, GROWTH_STAGES } from '../data/mockData';

const agriPinIcon = L.divIcon({
  className: '',
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#2e9d5b;border:2.5px solid #ffffff;box-shadow:0 0 0 6px rgba(46,157,91,0.3);"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function MapCenterUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, 15, { animate: true });
  }, [center[0], center[1], map]);
  return null;
}

interface DashboardPageProps {
  farms: Farm[];
  selectedFarmId: string;
  cycles: CropCycle[];
  tasks: FarmTask[];
  totalBudget: number;
  weather: WeatherForecastDay[];
  toolLogs: ToolCallLog[];
  proposal: PlanProposal | null;
  isLoading?: boolean;
  onNavigate: (page: NavPage) => void;
  onSelectFarm: (farmId: string) => Promise<void> | void;
}

export function DashboardPage({
  farms,
  selectedFarmId,
  cycles,
  tasks,
  totalBudget,
  weather,
  toolLogs,
  proposal,
  isLoading = false,
  onNavigate,
  onSelectFarm,
}: DashboardPageProps) {
  const [unit, setUnit] = useState<'C' | 'F'>('C');

  const primaryFarm = farms.find((f) => f.id === selectedFarmId) ?? farms[0];
  const farmCycles = primaryFarm
    ? cycles.filter((c) => c.farm_id === primaryFarm.id)
    : [];
  const activeCycle = farmCycles.find((c) => c.status === 'active') ?? farmCycles[0];
  const farmTasks = activeCycle
    ? tasks.filter((t) => t.crop_cycle_id === activeCycle.id)
    : [];
  const todayWeather = weather[0];

  const selectedArea = primaryFarm ? Number(primaryFarm.area_hectares || 0) : 0;
  const areaSqm = Math.round(selectedArea * 10000);
  const totalEstimated = farmTasks
    .filter((t) => t.status !== 'cancelled')
    .reduce((sum, t) => sum + t.estimated_cost, 0);
  const totalActual = farmTasks.reduce((sum, t) => sum + (t.actual_cost ?? 0), 0);
  const plannedPending = Math.max(0, totalEstimated - totalActual);
  const remainingBudget = totalBudget - totalEstimated;

  const actualPct =
    totalBudget > 0 ? Math.min(100, Math.round((totalActual / totalBudget) * 100)) : 0;
  const plannedPct =
    totalBudget > 0
      ? Math.min(100 - actualPct, Math.round((plannedPending / totalBudget) * 100))
      : 0;
  const remainPct = Math.max(0, 100 - actualPct - plannedPct);

  const completedCount = farmTasks.filter((t) => t.status === 'completed').length;
  const scheduleReadinessPct =
    farmTasks.length > 0
      ? Math.round(
          ((farmTasks.length -
            farmTasks.filter((t) => t.status === 'cancelled').length) /
            farmTasks.length) *
            (remainingBudget >= 0 ? 94 : 68)
        )
      : 0;

  const convertTemp = (c: number) => (unit === 'C' ? c : Math.round((c * 9) / 5 + 32));
  const currentTemp = todayWeather
    ? convertTemp(todayWeather.currentTemp ?? todayWeather.tempMax)
    : null;
  const tempArcPct =
    todayWeather && currentTemp !== null
      ? Math.min(100, Math.max(15, Math.round(((todayWeather.currentTemp ?? todayWeather.tempMax) / 40) * 100)))
      : 50;

  const currentStageLabel = activeCycle
    ? GROWTH_STAGES.find((s) => s.key === activeCycle.current_growth_stage)?.label ?? 'Vegetatif'
    : 'Belum Ada Siklus';

  const upcomingTasks = farmTasks
    .filter((t) => t.status !== 'completed' && t.status !== 'cancelled')
    .slice(0, 2);

  const rainyRiskCount = weather.filter((w) => w.precipitationMm >= 15).length;

  const now = new Date();
  const dayNumber = String(now.getDate()).padStart(2, '0');
  const monthName = now.toLocaleDateString('id-ID', { month: 'long' });

  const mapCenter: [number, number] = primaryFarm
    ? [primaryFarm.latitude, primaryFarm.longitude]
    : [-6.3227, 107.3376];

  const totalTicks = 34;
  const optimizedRatio =
    totalBudget > 0 ? Math.max(0.15, Math.min(1, 1 - totalEstimated / (totalBudget * 1.15))) : 0.5;
  const activeTicks = Math.round(optimizedRatio * totalTicks);

  // Bar proportions for Budget Comparison card (matching AgriVision 612 vs 600 bars)
  const budgetBarHeightPct =
    totalBudget > 0 || totalEstimated > 0
      ? Math.max(35, Math.min(100, Math.round((totalBudget / Math.max(totalBudget, totalEstimated, 1)) * 100)))
      : 50;
  const estBarHeightPct =
    totalBudget > 0 || totalEstimated > 0
      ? Math.max(35, Math.min(100, Math.round((totalEstimated / Math.max(totalBudget, totalEstimated, 1)) * 100)))
      : 45;

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-4">
            <div className="h-36 bg-white rounded-2xl border border-[#e5e7eb]" />
            <div className="grid grid-cols-2 gap-3.5">
              <div className="h-28 bg-white rounded-2xl border border-[#e5e7eb]" />
              <div className="h-28 bg-white rounded-2xl border border-[#e5e7eb]" />
              <div className="h-32 bg-white rounded-2xl border border-[#e5e7eb]" />
              <div className="h-32 bg-white rounded-2xl border border-[#e5e7eb]" />
            </div>
            <div className="h-36 bg-white rounded-2xl border border-[#e5e7eb]" />
          </div>
          <div className="lg:col-span-7 space-y-4">
            <div className="h-[300px] bg-slate-200 rounded-2xl border border-[#e5e7eb]" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="h-52 bg-white rounded-2xl border border-[#e5e7eb]" />
              <div className="h-52 bg-white rounded-2xl border border-[#e5e7eb]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main AgriVision Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT COLUMN (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-3.5">
          {/* Card 1: Schedule (Date + 2 Upcoming Tasks) */}
          <div className="bg-white rounded-2xl border border-[#e5e7eb] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
            <div className="grid grid-cols-12 gap-3 items-stretch">
              <div className="col-span-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#111827]" />
                    <span className="text-sm font-semibold text-[#111827]">Jadwal</span>
                  </div>
                  <p className="text-[11px] text-[#6b7280] mt-0.5">Kegiatan Terdekat</p>
                </div>

                <div className="flex items-baseline gap-1.5 pt-3">
                  <span className="text-[38px] font-medium text-[#111827] leading-none tracking-tight">
                    {dayNumber}
                  </span>
                  <span className="text-xs text-[#6b7280]">{monthName}</span>
                </div>
              </div>

              <div className="col-span-7 flex flex-col justify-center gap-2">
                {upcomingTasks.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('schedule')}
                    className="p-3 rounded-xl bg-[#f4f6f8] text-left text-xs text-[#6b7280] hover:bg-[#ebeff2] transition-colors"
                  >
                    Belum ada kegiatan terjadwal. Klik untuk tambah.
                  </button>
                ) : (
                  upcomingTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => onNavigate('schedule')}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#f4f6f8] hover:bg-[#ebeff2] transition-colors flex items-center justify-between gap-2 text-left"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#111827] truncate">
                          {task.title}
                        </p>
                        <p className="text-[10px] text-[#6b7280]">{task.scheduled_date}</p>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-medium text-white ${
                          task.status === 'rescheduled' ? 'bg-[#e86f38]' : 'bg-[#2e9d5b]'
                        }`}
                      >
                        {task.status === 'rescheduled' ? 'Revisi' : 'Aktif'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Row 2: 2 Clean KPI Cards (Total Cultivated Area & Active Farms) */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="bg-white rounded-2xl border border-[#e5e7eb] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#eef5f0] text-[#2e9d5b] flex items-center justify-center shrink-0">
                  <Sprout className="w-4 h-4" />
                </span>
                <p className="text-xs font-medium text-[#374151] leading-tight">
                  Luas Lahan Terpilih
                </p>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-semibold text-[#111827]">
                  {selectedArea.toFixed(2)}
                </span>
                <span className="text-xs text-[#6b7280]">Hektare</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#e5e7eb] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#eef5f0] text-[#2e9d5b] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <p className="text-xs font-medium text-[#374151] leading-tight">
                  Lahan Terdaftar
                </p>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-semibold text-[#111827]">
                  {String(farms.length).padStart(2, '0')}
                </span>
                <span className="text-xs text-[#6b7280]">Lokasi</span>
              </div>
            </div>
          </div>

          {/* Row 3: Climate Overview Arc Gauge & Schedule Efficiency */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Climate Overview Semi-Circle Gauge */}
            <div className="bg-white rounded-2xl border border-[#e5e7eb] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#111827]">Iklim Lahan</span>
                <button
                  type="button"
                  onClick={() => setUnit((u) => (u === 'C' ? 'F' : 'C'))}
                  className="text-[10px] font-medium text-[#6b7280] hover:text-[#111827]"
                >
                  °{unit}
                </button>
              </div>

              {/* Semi-circular green arc */}
              <div className="relative flex flex-col items-center pt-2">
                <svg viewBox="0 0 120 68" className="w-28 h-16">
                  <path
                    d="M 12 60 A 48 48 0 0 1 108 60"
                    fill="none"
                    stroke="#e5e7eb"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 12 60 A 48 48 0 0 1 108 60"
                    fill="none"
                    stroke="#2e9d5b"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={`${Math.round((tempArcPct / 100) * 151)} 151`}
                  />
                </svg>
                <p className="text-xl font-semibold text-[#111827] -mt-7">
                  {currentTemp !== null ? `${currentTemp}°` : '--°'}
                </p>
              </div>

              <div className="flex items-center justify-between text-[10px] text-[#6b7280] pt-2">
                <span>{todayWeather ? `${todayWeather.humidity}% Lembap` : '-'}</span>
                <span>{todayWeather ? `${todayWeather.precipitationMm}mm` : '-'}</span>
              </div>
            </div>

            {/* Schedule & Budget Efficiency */}
            <div className="bg-white rounded-2xl border border-[#e5e7eb] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-[#eef5f0] text-[#2e9d5b] flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </span>
                <p className="text-xs font-medium text-[#374151] leading-tight">
                  Kesiapan Siklus
                </p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-[#111827]">
                  {scheduleReadinessPct}%
                </p>
                <p className="text-[11px] text-[#6b7280] mt-0.5">
                  {completedCount}/{farmTasks.length} kegiatan selesai
                </p>
              </div>
            </div>
          </div>

          {/* Card 4: Farm Resource Usage (Budget Breakdown + Green Gradient Vertical Ticks) */}
          <div className="bg-white rounded-2xl border border-[#e5e7eb] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#111827]">
                  Penggunaan Anggaran Siklus
                </h2>
                <p className="text-[11px] text-[#6b7280]">
                  {activeCycle
                    ? `${activeCycle.variety} · Fase ${currentStageLabel}`
                    : 'Belum ada siklus aktif'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('budget')}
                className="p-1.5 rounded-lg text-[#6b7280] hover:bg-[#f4f6f8] hover:text-[#111827]"
                title="Buka Anggaran Tani"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <p className="text-lg font-semibold text-[#111827]">{actualPct}%</p>
                <p className="text-[10px] text-[#6b7280]">Realisasi Aktual</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-[#111827]">{plannedPct}%</p>
                <p className="text-[10px] text-[#6b7280]">Rencana Pending</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-[#111827]">{remainPct}%</p>
                <p className="text-[10px] text-[#6b7280]">Sisa Cadangan</p>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[10px] text-[#6b7280]">
                <span>Padat Biaya</span>
                <span>Optimal</span>
              </div>
              <div className="flex items-center gap-[3px] h-7">
                {Array.from({ length: totalTicks }).map((_, idx) => {
                  const active = idx < activeTicks;
                  const opacity = active ? 0.32 + (idx / totalTicks) * 0.68 : 1;
                  return (
                    <span
                      key={idx}
                      className={`flex-1 h-full rounded-[2px] ${
                        active ? 'bg-[#2e9d5b]' : 'bg-[#e5e7eb]'
                      }`}
                      style={active ? { opacity } : undefined}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-3.5">
          {/* Top: Satellite Farm Map with Floating Glass Telemetry */}
          <div className="relative rounded-2xl overflow-hidden border border-[#e5e7eb] h-[310px] bg-[#1f2937]">
            <MapContainer
              center={mapCenter}
              zoom={15}
              scrollWheelZoom={false}
              zoomControl={false}
              className="h-full w-full z-0"
            >
              <TileLayer
                attribution="Tiles &copy; Esri"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              />
              <MapCenterUpdater center={mapCenter} />
              {primaryFarm && (
                <>
                  <Circle
                    center={mapCenter}
                    radius={Math.max(70, Math.sqrt(areaSqm) * 0.6)}
                    pathOptions={{
                      color: '#4ade80',
                      weight: 2,
                      fillColor: '#2e9d5b',
                      fillOpacity: 0.24,
                    }}
                  />
                  <Marker position={mapCenter} icon={agriPinIcon} />
                </>
              )}
            </MapContainer>

            {/* Top-Left Circular Glass Action Buttons (Matching Reference) */}
            <div className="absolute top-3.5 left-3.5 z-[400] flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('farms')}
                title="Kelola Lahan"
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('weather')}
                title="Pantau Cuaca"
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                title="Jadwal & Siklus"
                className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Top-Right Farm Switcher Pill */}
            <div className="absolute top-3.5 right-3.5 z-[400]">
              <select
                value={selectedFarmId}
                onChange={(e) => e.target.value && void onSelectFarm(e.target.value)}
                disabled={farms.length === 0}
                className="h-8 px-3 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-medium border border-white/20 focus:outline-none disabled:opacity-60"
              >
                {farms.length === 0 ? (
                  <option value="" className="text-[#111827]">
                    Belum Ada Lahan
                  </option>
                ) : (
                  farms.map((f) => (
                    <option key={f.id} value={f.id} className="text-[#111827]">
                      {f.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Center Translucent Glass Telemetry Card (Matching Reference "Moisture 21.4%") */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[400] w-52 rounded-2xl bg-black/45 backdrop-blur-md border border-white/15 p-3.5 text-white shadow-xl">
              <div className="flex items-center justify-between text-xs text-white/85">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CloudRain className="w-3.5 h-3.5 text-[#4ade80]" />
                  <span>Curah Hujan</span>
                </span>
                <span className="text-[10px] text-white/65">
                  {todayWeather?.source ?? 'BMKG'}
                </span>
              </div>

              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-2xl font-semibold">
                  {todayWeather ? `${todayWeather.precipitationMm} mm` : '-- mm'}
                </p>
                <span className="text-[11px] text-white/75">
                  {todayWeather?.condition ?? '-'}
                </span>
              </div>

              <div className="mt-2.5 flex justify-center">
                <span
                  className={`px-3 py-1 rounded-full text-[11px] font-medium ${
                    (todayWeather?.precipitationMm ?? 0) >= 15
                      ? 'bg-[#e86f38]/85 text-white'
                      : 'bg-[#2e9d5b]/85 text-white'
                  }`}
                >
                  {(todayWeather?.precipitationMm ?? 0) >= 15
                    ? 'Risiko Hujan Tinggi'
                    : 'Kondisi Lapangan Aman'}
                </span>
              </div>
            </div>

            {/* Bottom-Left Location Tag */}
            <div className="absolute bottom-3 left-3.5 z-[400] px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md text-white/90 text-[11px] inline-flex items-center gap-1.5">
              <MapPin className="w-3 h-3 text-[#4ade80]" />
              <span>{primaryFarm?.location_name ?? 'Belum ada lokasi'}</span>
            </div>
          </div>

          {/* Middle Row: 2 Cards Below Map (Budget Comparison + AI Smart Farm Insight) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1">
            {/* Left: Budget Allocation & Gradient Bars (Matching Reference "Forecasted Yield") */}
            <div className="bg-white rounded-2xl border border-[#e5e7eb] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#6b7280]">Anggaran Siklus (Aktif)</p>
                  <p className="text-2xl font-semibold text-[#111827] mt-0.5">
                    {formatRupiah(totalBudget)}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#6b7280] shrink-0">
                  Sisa {formatRupiah(Math.max(0, remainingBudget))}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-[#6b7280]">
                  Selisih{' '}
                  <span
                    className={`font-semibold ${
                      remainingBudget < 0 ? 'text-[#e86f38]' : 'text-[#2e9d5b]'
                    }`}
                  >
                    {remainPct}%
                  </span>
                </span>
                <span className="text-[11px] text-[#6b7280]">
                  Estimasi: {formatRupiah(totalEstimated)}
                </span>
              </div>

              {/* Dual Gradient Comparison Bars (Green vs Coral-Orange matching reference) */}
              <div className="grid grid-cols-12 gap-2 items-end pt-1">
                <div className="col-span-6 space-y-1.5">
                  <div className="grid grid-cols-4 gap-1">
                    {['T1', 'T2', 'T3', 'T4'].map((tag, i) => (
                      <div
                        key={tag}
                        className="h-5 rounded bg-[#eef5f0] flex items-center justify-center text-[9px] font-medium text-[#2e9d5b]"
                        style={{ opacity: 0.55 + i * 0.15 }}
                      >
                        {tag}
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-[#6b7280]">
                    Aktual: {formatRupiah(totalActual)}
                  </p>
                </div>

                <div className="col-span-6 grid grid-cols-2 gap-2 items-end h-20">
                  <div className="flex flex-col items-center justify-end h-full">
                    <div
                      className="w-full rounded-xl bg-gradient-to-b from-[#3eb46e] to-[#237a46] text-white flex items-start justify-center pt-1.5 text-[10px] font-semibold shadow-xs"
                      style={{ height: `${budgetBarHeightPct}%` }}
                    >
                      Pagu
                    </div>
                    <span className="text-[10px] text-[#6b7280] mt-1">100%</span>
                  </div>
                  <div className="flex flex-col items-center justify-end h-full">
                    <div
                      className="w-full rounded-xl bg-gradient-to-b from-[#f0874f] to-[#d9532f] text-white flex items-start justify-center pt-1.5 text-[10px] font-semibold shadow-xs"
                      style={{ height: `${estBarHeightPct}%` }}
                    >
                      Pakai
                    </div>
                    <span className="text-[10px] text-[#6b7280] mt-1">
                      {100 - remainPct}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Agrovana AI Insight + Pill CTA */}
            <div className="bg-white rounded-2xl border border-[#e5e7eb] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#111827]">
                    Agrovana AI Insight
                  </h2>
                  <span className="text-[10px] font-medium text-[#6b7280]">
                    {toolLogs.length > 0 ? `${toolLogs.length} tools` : 'Siap'}
                  </span>
                </div>
                <p className="text-xs text-[#4b5563] leading-relaxed">
                  {proposal?.status === 'pending'
                    ? 'Terdapat 1 usulan penyesuaian jadwal yang menunggu persetujuan Anda sebelum disimpan ke database.'
                    : rainyRiskCount > 0
                    ? `Prakiraan mencatat ${rainyRiskCount} hari bercurah hujan tinggi. Evaluasi jadwal pemupukan dan drainase Anda.`
                    : 'Kondisi cuaca mendukung jadwal aktif saat ini. Gunakan AI Assistant untuk simulasi atau penyesuaian anggaran.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="w-full h-11 pl-1.5 pr-4 rounded-full bg-[#f4f6f8] hover:bg-[#ebeff2] border border-[#e5e7eb] flex items-center justify-between transition-colors group"
              >
                <span className="inline-flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-[#2e9d5b] text-white flex items-center justify-center shadow-xs">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-medium text-[#111827]">
                    {proposal?.status === 'pending'
                      ? 'Tinjau Usulan AI'
                      : 'Minta Rekomendasi AI'}
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-[#6b7280] group-hover:text-[#111827] transition-colors" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM STRIP: 4 Compact Cards (Matching Reference Bottom Row) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {farmTasks.length === 0 ? (
          <div className="sm:col-span-2 lg:col-span-4 bg-white rounded-2xl border border-[#e5e7eb] p-4 flex items-center justify-between text-xs text-[#6b7280]">
            <span>Belum ada kegiatan pada siklus aktif lahan ini.</span>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="px-3 py-1.5 rounded-full bg-[#2e9d5b] text-white font-medium hover:bg-[#25854c]"
            >
              Buat Jadwal
            </button>
          </div>
        ) : (
          farmTasks.slice(0, 4).map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => onNavigate('schedule')}
              className="bg-white rounded-2xl border border-[#e5e7eb] px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-[#cbd5e1] transition-colors flex items-center justify-between gap-2 text-left"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[#f4f6f8] text-[#2e9d5b] flex items-center justify-center shrink-0">
                  {task.task_type === 'pemupukan' ? (
                    <Sprout className="w-4 h-4" />
                  ) : task.task_type === 'pengairan' ? (
                    <CloudRain className="w-4 h-4" />
                  ) : (
                    <Calendar className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111827] truncate">
                    {task.title}
                  </p>
                  <p className="text-[11px] text-[#6b7280]">
                    {task.scheduled_date} · {formatRupiah(task.actual_cost ?? task.estimated_cost)}
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-medium text-white ${
                  task.status === 'completed'
                    ? 'bg-[#2e9d5b]'
                    : task.status === 'rescheduled'
                    ? 'bg-[#e86f38]'
                    : 'bg-[#6b7280]'
                }`}
              >
                {task.status === 'completed'
                  ? 'Selesai'
                  : task.status === 'rescheduled'
                  ? 'Revisi'
                  : 'Terjadwal'}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
