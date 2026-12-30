import { useState } from 'react';
import {
  MapPin,
  Calendar,
  ChevronDown,
  ChevronRight,
  Info,
  Plus,
  Bot,
  Sprout,
  Wallet,
  Wrench,
  ShieldCheck,
  Cloud,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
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

// Exact 23 tapered radial rays from Figma's Production Overview gauge (viewBox 0 0 170 114)
const GAUGE_RAYS = [
  'M42.16 107.67L14.26 105.02C11.5933 104.887 10.2033 106.003 10.09 108.37C9.97667 110.73 11.25 111.977 13.91 112.11L41.94 112.17C43.6067 112.25 44.4767 111.54 44.55 110.04C44.6233 108.54 43.8267 107.75 42.16 107.67Z',
  'M43.17 101.8L15.9 95.32C13.2733 94.8267 11.7433 95.7433 11.31 98.07C10.87 100.397 11.96 101.807 14.58 102.3L42.33 106.22C43.97 106.533 44.9267 105.953 45.2 104.48C45.48 103.007 44.8033 102.113 43.17 101.8Z',
  'M44.97 96.13L18.86 85.95C16.3333 85.0967 14.69 85.7933 13.93 88.04C13.1767 90.28 14.0633 91.8267 16.59 92.68L43.54 100.39C45.1133 100.923 46.14 100.48 46.62 99.06C47.1 97.64 46.55 96.6633 44.97 96.13Z',
  'M47.55 90.76L23.08 77.07C20.6933 75.8833 18.9733 76.3467 17.92 78.46C16.86 80.58 17.5233 82.2333 19.91 83.42L45.53 94.78C47.0233 95.5267 48.1067 95.23 48.78 93.89C49.4467 92.55 49.0367 91.5067 47.55 90.76Z',
  'M50.83 85.79L28.49 68.87C26.2967 67.3567 24.53 67.5767 23.19 69.53C21.85 71.4767 22.2767 73.2067 24.47 74.72L48.29 89.5C49.6633 90.4467 50.7733 90.3 51.62 89.06C52.4667 87.8267 52.2033 86.7367 50.83 85.79Z',
  'M54.78 81.33L34.98 61.48C33.0133 59.68 31.2333 59.6567 29.64 61.41C28.04 63.1567 28.2233 64.9267 30.19 66.72L51.74 84.65C52.9733 85.7767 54.0933 85.7867 55.1 84.68C56.1133 83.5733 56.0067 82.4567 54.78 81.33Z',
  'M59.3 77.46L42.43 55.07C40.73 53.0167 38.97 52.7433 37.15 54.25C35.3233 55.7633 35.26 57.5467 36.96 59.6L55.83 80.33C56.8967 81.61 58.0067 81.7733 59.16 80.82C60.3133 79.86 60.36 78.74 59.3 77.46Z',
  'M64.31 74.24L50.69 49.74C49.29 47.4733 47.5833 46.96 45.57 48.2C43.5567 49.4467 43.25 51.2033 44.65 53.47L60.48 76.61C61.3533 78.0233 62.43 78.3367 63.71 77.55C64.9833 76.7633 65.1833 75.66 64.31 74.24Z',
  'M69.71 71.75L59.61 45.6C58.5367 43.16 56.9167 42.4167 54.75 43.37C52.5833 44.3233 52.0367 46.02 53.11 48.46L65.6 73.56C66.2667 75.0867 67.2867 75.5467 68.66 74.94C70.0333 74.3333 70.3833 73.27 69.71 71.75Z',
  'M75.41 70.02L69.01 42.73C68.2833 40.1633 66.78 39.2033 64.5 39.85C62.2267 40.4967 61.4533 42.1033 62.18 44.67L71.08 71.25C71.54 72.8567 72.49 73.4533 73.93 73.04C75.3767 72.6333 75.87 71.6267 75.41 70.02Z',
  'M81.3 69.1L78.72 41.19C78.3533 38.55 76.9967 37.3933 74.65 37.72C72.31 38.0467 71.3233 39.53 71.69 42.17L76.84 69.72C77.0667 71.3733 77.9233 72.0967 79.41 71.89C80.8967 71.6833 81.5267 70.7533 81.3 69.1Z',
  'M87.25 69L88.55 41C88.55 38.3333 87.3667 37 85 37C82.6333 37 81.45 38.3333 81.45 41L82.75 69C82.75 70.6667 83.5 71.5 85 71.5C86.5 71.5 87.25 70.6667 87.25 69Z',
  'M93.16 69.72L98.31 42.17C98.6767 39.53 97.69 38.0467 95.35 37.72C93.0033 37.3933 91.6467 38.55 91.28 41.19L88.7 69.1C88.4733 70.7533 89.1033 71.6833 90.59 71.89C92.0767 72.0967 92.9333 71.3733 93.16 69.72Z',
  'M98.92 71.25L107.82 44.67C108.547 42.1033 107.773 40.4967 105.5 39.85C103.22 39.2033 101.717 40.1633 100.99 42.73L94.59 70.02C94.13 71.6267 94.6233 72.6333 96.07 73.04C97.51 73.4533 98.46 72.8567 98.92 71.25Z',
  'M104.4 73.56L116.89 48.46C117.963 46.02 117.417 44.3233 115.25 43.37C113.083 42.4167 111.463 43.16 110.39 45.6L100.29 71.75C99.6167 73.27 99.9667 74.3333 101.34 74.94C102.713 75.5467 103.733 75.0867 104.4 73.56Z',
  'M109.52 76.61L125.35 53.47C126.75 51.2033 126.443 49.4467 124.43 48.2C122.417 46.96 120.71 47.4733 119.31 49.74L105.69 74.24C104.817 75.66 105.017 76.7633 106.29 77.55C107.57 78.3367 108.647 78.0233 109.52 76.61Z',
  'M114.17 80.33L133.04 59.6C134.74 57.5467 134.677 55.7633 132.85 54.25C131.03 52.7433 129.27 53.0167 127.57 55.07L110.7 77.46C109.64 78.74 109.687 79.86 110.84 80.82C111.993 81.7733 113.103 81.61 114.17 80.33Z',
  'M118.26 84.65L139.81 66.72C141.777 64.9267 141.96 63.1567 140.36 61.41C138.767 59.6567 136.987 59.68 135.02 61.48L115.22 81.33C113.993 82.4567 113.887 83.5733 114.9 84.68C115.907 85.7867 117.027 85.7767 118.26 84.65Z',
  'M121.71 89.5L145.53 74.72C147.723 73.2067 148.15 71.4767 146.81 69.53C145.47 67.5767 143.703 67.3567 141.51 68.87L119.17 85.79C117.797 86.7367 117.533 87.8267 118.38 89.06C119.227 90.3 120.337 90.4467 121.71 89.5Z',
  'M124.47 94.78L150.09 83.42C152.477 82.2333 153.14 80.58 152.08 78.46C151.027 76.3467 149.307 75.8833 146.92 77.07L122.45 90.76C120.963 91.5067 120.553 92.55 121.22 93.89C121.893 95.23 122.977 95.5267 124.47 94.78Z',
  'M126.46 100.39L153.41 92.68C155.937 91.8267 156.823 90.28 156.07 88.04C155.31 85.7933 153.667 85.0967 151.14 85.95L125.03 96.13C123.45 96.6633 122.9 97.64 123.38 99.06C123.86 100.48 124.887 100.923 126.46 100.39Z',
  'M127.67 106.22L155.42 102.3C158.04 101.807 159.13 100.397 158.69 98.07C158.257 95.7433 156.727 94.8267 154.1 95.32L126.83 101.8C125.197 102.113 124.52 103.007 124.8 104.48C125.073 105.953 126.03 106.533 127.67 106.22Z',
  'M128.06 112.17L156.09 112.11C158.75 111.977 160.023 110.73 159.91 108.37C159.797 106.003 158.407 104.887 155.74 105.02L127.84 107.67C126.173 107.75 125.377 108.54 125.45 110.04C125.523 111.54 126.393 112.25 128.06 112.17Z',
];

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

  const handleFarmSelect = (farmId: string) => {
    if (farmId) {
      void onSelectFarm(farmId);
    }
  };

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
  const totalEstimated = farmTasks
    .filter((t) => t.status !== 'cancelled')
    .reduce((sum, t) => sum + t.estimated_cost, 0);
  const totalActual = farmTasks.reduce((sum, t) => sum + (t.actual_cost ?? 0), 0);
  const remainingBudget = Math.max(0, totalBudget - totalEstimated);

  const actualPct = totalBudget > 0 ? Math.round((totalActual / totalBudget) * 100) : 0;
  const plannedPct =
    totalBudget > 0 ? Math.round(((totalEstimated - totalActual) / totalBudget) * 100) : 0;
  const remainPct = Math.max(0, 100 - actualPct - plannedPct);

  const convertTemp = (c: number) => (unit === 'C' ? c : Math.round((c * 9) / 5 + 32));
  const currentStageLabel = activeCycle
    ? GROWTH_STAGES.find((s) => s.key === activeCycle.current_growth_stage)?.label ?? 'Vegetatif'
    : 'Belum Ada Siklus';

  const chartData = farmTasks.map((t) => ({
    name: t.title.split(' ').slice(0, 2).join(' '),
    estimasi: Math.round(t.estimated_cost / 1000),
  }));
  const highlightTask = chartData[2] ?? chartData[0];

  const actualSegs = Math.round((actualPct / 100) * GAUGE_RAYS.length);
  const plannedSegs = Math.round((plannedPct / 100) * GAUGE_RAYS.length);

  const getRayFill = (idx: number) => {
    if (idx < actualSegs) return '#0EA5E9';
    if (idx < actualSegs + plannedSegs) return '#8B5CF6';
    return '#22C55E';
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold text-[#101318] tracking-tight">
            Selamat Pagi !
          </h1>
          <p className="text-xs text-[#64758c] mt-0.5">
            Optimalkan Pengelolaan Budidaya Padi dengan AI Agent &amp; Data Real-Time
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedFarmId}
            onChange={(e) => handleFarmSelect(e.target.value)}
            disabled={farms.length === 0}
            className="h-9 px-3 bg-white border border-[#e0e8f0] rounded-md text-xs font-medium text-[#101318] disabled:opacity-60"
          >
            {farms.length === 0 ? (
              <option value="">Belum Ada Lahan</option>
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
            onClick={() => onNavigate('schedule')}
            className="h-9 px-3.5 bg-white border border-[#e0e8f0] rounded-md text-xs font-medium text-[#101318] inline-flex items-center gap-2 hover:bg-[#f8fafc] transition-colors"
          >
            <Calendar className="w-3.5 h-3.5 text-[#101318]" />
            <span>Siklus Ini</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#64758c]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="h-9 px-4 bg-[#16a34a] rounded-md text-xs font-medium text-white inline-flex items-center gap-2 hover:bg-[#15803d] transition-colors"
          >
            <span>Evaluasi AI</span>
            <Bot className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Row 1: Weather (4 cols) + Tapered Radial Gauge (4 cols) + 2 Stacked KPI Cards (4 cols) */}
      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 h-[210px] bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-4">
              <div className="h-6 w-28 bg-slate-200 rounded-full" />
              <div className="h-10 w-24 bg-slate-200 rounded-lg mt-6" />
              <div className="h-4 w-40 bg-slate-100 rounded" />
            </div>
            <div className="lg:col-span-4 h-[210px] bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-4">
              <div className="h-5 w-36 bg-slate-200 rounded" />
              <div className="h-24 w-40 bg-slate-100 rounded-xl mx-auto" />
            </div>
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="flex-1 bg-white rounded-xl border border-[#e0e8f0] p-4 space-y-2">
                <div className="h-4 w-28 bg-slate-200 rounded" />
                <div className="h-6 w-32 bg-slate-100 rounded" />
              </div>
              <div className="flex-1 bg-white rounded-xl border border-[#e0e8f0] p-4 space-y-2">
                <div className="h-4 w-28 bg-slate-200 rounded" />
                <div className="h-6 w-32 bg-slate-100 rounded" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 h-72 bg-white rounded-xl border border-[#e0e8f0] p-5">
              <div className="h-5 w-48 bg-slate-200 rounded mb-4" />
              <div className="h-48 w-full bg-slate-100 rounded-lg" />
            </div>
            <div className="lg:col-span-5 h-72 bg-slate-200/70 rounded-xl border border-[#e0e8f0]" />
          </div>
        </div>
      ) : (
      <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Card 1: Weather Card */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#e0e8f0] p-5 flex flex-col justify-between min-h-[210px]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16a34a] text-white text-xs font-medium">
              <MapPin className="w-3.5 h-3.5" />
              {primaryFarm?.location_name.split(',')[0] ?? 'Belum Ada Lahan'}
            </span>

            <div className="inline-flex items-center bg-[#e2e8f0] rounded-full p-0.5">
              <button
                type="button"
                onClick={() => setUnit('C')}
                className={`w-7 h-6 rounded-full text-xs font-medium transition-colors ${
                  unit === 'C' ? 'bg-[#16a34a] text-white' : 'text-[#101318]'
                }`}
              >
                C
              </button>
              <button
                type="button"
                onClick={() => setUnit('F')}
                className={`w-7 h-6 rounded-full text-xs font-medium transition-colors ${
                  unit === 'F' ? 'bg-[#16a34a] text-white' : 'text-[#101318]'
                }`}
              >
                F
              </button>
            </div>
          </div>

          <div className="flex items-end justify-between mt-3">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-lg font-medium text-[#101318]">{todayWeather?.dayName ?? 'Hari Ini'}</p>
                <Cloud className="w-5 h-5 text-[#cbd5e1]" />
              </div>
              <p className="text-xs text-[#64758c] mt-0.5">{todayWeather?.date ?? '-'}</p>
              <p className="text-[28px] font-semibold text-[#101318] leading-none mt-4">
                {todayWeather
                  ? `${convertTemp(todayWeather.currentTemp ?? todayWeather.tempMax)}° ${unit}`
                  : `--° ${unit}`}
              </p>
              <p className="text-xs font-medium text-[#101318] mt-2">
                {todayWeather
                  ? `Maks:${convertTemp(todayWeather.tempMax)} Min: ${convertTemp(todayWeather.tempMin)}`
                  : 'Tambahkan lahan untuk cuaca'}
              </p>
            </div>

            <div className="text-right flex flex-col items-end">
              <svg viewBox="0 0 84 64" className="w-20 h-16 -mr-1 mb-1">
                <circle cx="54" cy="24" r="14" fill="#fbbf24" />
                <path
                  d="M20 49h38a10 10 0 0 0 1.5-19.9A14 14 0 0 0 32 25a12 12 0 0 0-12 12 12 12 0 0 0 0 12z"
                  fill="#e2e8f0"
                />
                <path
                  d="M24 49h34a9 9 0 0 0 1.2-17.9A12 12 0 0 0 35 28a10 10 0 0 0-11 10 10 10 0 0 0 0 11z"
                  fill="#f8fafc"
                />
              </svg>
              <p className="text-base font-medium text-[#101318]">{todayWeather?.condition}</p>
              <p className="text-xs font-medium text-[#101318] mt-1">
                Terasa {convertTemp(todayWeather?.feelsLike ?? 30)}°
              </p>
            </div>
          </div>
        </div>

        {/* Card 2: Exact Figma Tapered-Ray Radial Gauge */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#e0e8f0] p-5 flex flex-col justify-between min-h-[210px]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#101318]">Ringkasan Anggaran</h2>
            <button
              type="button"
              onClick={() => onNavigate('budget')}
              className="h-7 px-2.5 bg-white border border-[#d6e2ef] rounded-md text-[11px] font-medium text-[#101318] inline-flex items-center gap-1 hover:bg-[#f8fafc]"
            >
              <span>Siklus</span>
              <ChevronDown className="w-3 h-3 text-[#64758c]" />
            </button>
          </div>

          <div className="relative flex flex-col items-center justify-center">
            <svg viewBox="0 28 170 90" className="w-full max-w-[235px] h-auto overflow-visible">
              {GAUGE_RAYS.map((d, idx) => (
                <path key={idx} d={d} fill={getRayFill(idx)} />
              ))}
            </svg>
            <div className="absolute bottom-0 text-center">
              <p className="text-[17px] font-semibold text-[#101318] leading-tight">
                {formatRupiah(totalBudget)}
              </p>
              <p className="text-[10px] text-[#64758c]">Total Anggaran</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3.5 text-[11px] font-medium text-[#101318] pt-1">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#0EA5E9]" />
              Aktual: {actualPct}%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#8B5CF6]" />
              Rencana: {plannedPct}%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
              Sisa: {remainPct}%
            </span>
          </div>
        </div>

        {/* Card 3 & 4: Stacked KPI Cards */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-[#e0e8f0] p-4 flex items-start justify-between flex-1">
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-medium text-[#101318]">Luas Lahan Terpilih</p>
                <Info className="w-3.5 h-3.5 text-[#8395ac]" />
              </div>
              <p className="text-xl font-semibold text-[#101318] mt-1.5">
                {selectedArea.toFixed(2)} hektare
              </p>
              <p className="text-[11px] mt-1">
                <span className="font-medium text-[#16a34a]">{farms.length} Lahan</span>{' '}
                <span className="text-[#64758c]">terdaftar aktif</span>
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#16a34a] text-white flex items-center justify-center shadow-xs">
              <Sprout className="w-4.5 h-4.5" />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#e0e8f0] p-4 flex items-start justify-between flex-1">
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-medium text-[#101318]">Sisa Anggaran</p>
                <Info className="w-3.5 h-3.5 text-[#8395ac]" />
              </div>
              <p className="text-xl font-semibold text-[#101318] mt-1.5">
                {formatRupiah(remainingBudget)}
              </p>
              <p className="text-[11px] mt-1">
                <span className="font-medium text-[#16a34a]">{remainPct}%</span>{' '}
                <span className="text-[#64758c]">tersedia untuk adaptasi</span>
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-[#8b5cf6] text-white flex items-center justify-center shadow-xs">
              <Wallet className="w-4.5 h-4.5" />
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Area Chart with Permanent Floating Green Callout + Visual Field Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#e0e8f0] p-5 relative">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[#101318]">
              Analisis Biaya Kegiatan (Ribu Rp)
            </h2>
            <div className="flex items-center gap-2">
              <span className="h-7 px-2.5 bg-white border border-[#d6e2ef] rounded-md text-[11px] font-medium text-[#101318] inline-flex items-center gap-1">
                {activeCycle?.variety ?? 'Belum Ada Siklus'}
              </span>
              <span className="h-7 px-2.5 bg-white border border-[#d6e2ef] rounded-md text-[11px] font-medium text-[#101318] inline-flex items-center gap-1">
                {activeCycle?.planting_date ? activeCycle.planting_date.slice(0, 4) : new Date().getFullYear()}
              </span>
            </div>
          </div>

          <div className="relative h-52 w-full">
            {/* Permanent Floating Green Callout Pill (matching Figma "Yield 300T") */}
            {highlightTask && (
              <div className="hidden sm:flex flex-col items-center absolute left-1/2 -translate-x-1/2 top-2 z-10 pointer-events-none">
                <div className="bg-[#16a34a] text-white rounded-md px-3 py-1.5 text-center shadow-sm">
                  <p className="text-[10px] text-emerald-100 leading-none">{highlightTask.name}</p>
                  <p className="text-xs font-semibold mt-0.5 leading-none">
                    Rp{highlightTask.estimasi}rb
                  </p>
                </div>
                <div className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#16a34a]" />
              </div>
            )}

            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 18, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="agrovanaGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.16} />
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e1eaf3" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#64758c' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64758c' }}
                  axisLine={false}
                  tickLine={false}
                />
                {highlightTask && (
                  <ReferenceLine
                    x={highlightTask.name}
                    stroke="#16a34a"
                    strokeDasharray="3 3"
                  />
                )}
                <Tooltip
                  cursor={{ stroke: '#16a34a', strokeDasharray: '4 4' }}
                  contentStyle={{
                    backgroundColor: '#16a34a',
                    border: 'none',
                    borderRadius: '6px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                  itemStyle={{ color: '#fff' }}
                  labelStyle={{ color: '#dcfce7' }}
                />
                <Area
                  type="monotone"
                  dataKey="estimasi"
                  name="Biaya (rb)"
                  stroke="#16a34a"
                  strokeWidth={2}
                  fill="url(#agrovanaGreen)"
                  dot={{ r: 4, fill: '#ffffff', stroke: '#16a34a', strokeWidth: 2 }}
                  activeDot={{ r: 5.5, fill: '#ffffff', stroke: '#16a34a', strokeWidth: 2.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Visual Rice Field Card with Rich Sunset Illustration & Floating White Card */}
        <div className="lg:col-span-5 relative rounded-xl overflow-hidden border border-[#e0e8f0] min-h-[265px] flex flex-col justify-end p-3.5">
          <svg
            viewBox="0 0 400 260"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id="skyWarm" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="38%" stopColor="#fdba74" />
                <stop offset="72%" stopColor="#f97316" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#166534" />
              </linearGradient>
              <linearGradient id="fieldLush" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4d7c0f" />
                <stop offset="50%" stopColor="#15803d" />
                <stop offset="100%" stopColor="#14532d" />
              </linearGradient>
            </defs>
            <rect width="400" height="260" fill="url(#skyWarm)" />
            <circle cx="295" cy="48" r="28" fill="#fef08a" opacity="0.7" />
            {/* Distant Barn Silhouette */}
            <path d="M58 106 L74 96 L90 106 L90 116 L58 116 Z" fill="#431407" opacity="0.55" />
            {/* Layered Rice Terraces */}
            <path d="M0 115 Q120 102 250 113 T400 108 L400 260 L0 260 Z" fill="url(#fieldLush)" />
            <path d="M0 135 Q160 120 400 138 L400 260 L0 260 Z" fill="#16a34a" opacity="0.5" />
            <path d="M0 165 Q210 150 400 170 L400 260 L0 260 Z" fill="#15803d" opacity="0.75" />
            {/* Rice Stalk Rows */}
            <path
              d="M0 140 L400 150 M0 155 L400 168 M0 175 L400 192"
              stroke="#84cc16"
              strokeWidth="1.2"
              strokeDasharray="6 6"
              opacity="0.45"
            />
          </svg>

          {/* Floating White Details Card */}
          <div className="relative z-10 bg-white rounded-xl p-3.5 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => onNavigate('farms')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#101318]"
              >
                <span>{primaryFarm?.name ?? 'Belum Ada Lahan'}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#64758c]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="h-7 px-2.5 bg-white border border-[#d6e2ef] rounded-md text-[11px] font-medium text-[#101318] inline-flex items-center gap-1 hover:bg-[#f8fafc]"
              >
                <span>Detail</span>
                <ChevronRight className="w-3 h-3 text-[#64758c]" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-2 rounded-md border border-[#d6e2ef] bg-white">
                <p className="text-[10px] text-[#64758c]">Fase Tumbuh</p>
                <p className="text-[11px] font-semibold text-[#101318] mt-0.5 truncate">
                  {currentStageLabel}
                </p>
              </div>
              <div className="p-2 rounded-md border border-[#d6e2ef] bg-white">
                <p className="text-[10px] text-[#64758c]">Tanggal Tanam</p>
                <p className="text-[11px] font-semibold text-[#101318] mt-0.5">
                  {activeCycle?.planting_date ?? '-'}
                </p>
              </div>
              <div className="p-2 rounded-md border border-[#d6e2ef] bg-white">
                <p className="text-[10px] text-[#64758c]">Varietas</p>
                <p className="text-[11px] font-semibold text-[#101318] mt-0.5 truncate">
                  {activeCycle?.variety ?? '-'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Task Management Table + AI Agent Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#101318]">Manajemen Kegiatan</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="h-7 px-3 bg-[#16a34a] text-white rounded-md text-[11px] font-medium inline-flex items-center gap-1.5 hover:bg-[#15803d]"
              >
                <span>Tambah Tugas</span>
                <Plus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('schedule')}
                className="h-7 px-3 bg-white border border-[#d6e2ef] text-[#101318] rounded-md text-[11px] font-medium inline-flex items-center gap-1 hover:bg-[#f8fafc]"
              >
                <span>Lihat Semua</span>
                <ChevronRight className="w-3 h-3 text-[#64758c]" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#f8fafc] text-[#64758c]">
                  <th className="py-2.5 px-3 font-medium rounded-l-md">Nama Kegiatan</th>
                  <th className="py-2.5 px-3 font-medium">Estimasi Biaya</th>
                  <th className="py-2.5 px-3 font-medium">Tanggal</th>
                  <th className="py-2.5 px-3 font-medium rounded-r-md">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e0e8f0]">
                {farmTasks.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-[#64758c]">
                      Belum ada kegiatan terjadwal untuk lahan ini.
                    </td>
                  </tr>
                ) : (
                  farmTasks.slice(0, 3).map((task) => (
                    <tr key={task.id} className="hover:bg-[#f8fafc]">
                      <td className="py-3 px-3 font-medium text-[#101318]">{task.title}</td>
                      <td className="py-3 px-3 text-[#101318]">
                        {formatRupiah(task.estimated_cost)}
                      </td>
                      <td className="py-3 px-3 text-[#64758c]">{task.scheduled_date}</td>
                      <td className="py-3 px-3 text-[#101318]">
                        {task.status === 'completed'
                          ? 'Selesai'
                          : task.status === 'rescheduled'
                          ? 'Dijadwal Ulang'
                          : 'Pending'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-[#e0e8f0] p-5 flex flex-col justify-between">
          <h2 className="text-sm font-semibold text-[#101318] mb-2">Ringkasan AI Agent</h2>

          <div className="divide-y divide-[#e2e8f0]">
            <div className="py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#edfdf4] text-[#16a34a] flex items-center justify-center shrink-0">
                  <Wrench className="w-4 h-4" />
                </div>
                <span className="text-xs font-medium text-[#101318]">Tool Calling</span>
              </div>
              <span className="text-xs font-medium text-[#101318]">
                {toolLogs.length > 0 ? `${toolLogs.length} Tools` : 'Siap'}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#edfdf4] text-[#16a34a] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="text-xs font-medium text-[#101318]">Human Approval</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="text-xs font-semibold text-[#16a34a] hover:underline"
              >
                {proposal?.status === 'pending'
                  ? '1 Menunggu'
                  : proposal
                  ? 'Selesai'
                  : 'Belum Ada'}
              </button>
            </div>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
