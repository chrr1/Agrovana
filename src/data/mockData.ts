import type {
  CropCycle,
  Farm,
  FarmTask,
  GrowthStage,
  PlanProposal,
  ToolCallLog,
  WeatherForecastDay,
} from '../types/agrovana';

export interface GrowthStageInfo {
  key: GrowthStage;
  label: string;
  dayRange: string;
  startHst: number;
  endHst: number;
}

export const GROWTH_STAGES: GrowthStageInfo[] = [
  { key: 'persiapan_lahan', label: 'Persiapan Lahan', dayRange: 'H-14 s.d. H-1', startHst: -14, endHst: -1 },
  { key: 'persemaian', label: 'Persemaian', dayRange: 'H-21 s.d. H-1', startHst: -21, endHst: -1 },
  { key: 'penanaman', label: 'Penanaman', dayRange: '0 s.d. 7 HST', startHst: 0, endHst: 7 },
  { key: 'vegetatif', label: 'Vegetatif', dayRange: '8 s.d. 45 HST', startHst: 8, endHst: 45 },
  { key: 'reproduktif', label: 'Reproduktif', dayRange: '46 s.d. 75 HST', startHst: 46, endHst: 75 },
  { key: 'pematangan', label: 'Pematangan', dayRange: '76 s.d. 105 HST', startHst: 76, endHst: 105 },
  { key: 'panen', label: 'Panen', dayRange: '106 s.d. 120 HST', startHst: 106, endHst: 120 },
];

export const INITIAL_FARMS: Farm[] = [
  {
    id: 'farm-1',
    name: 'Sawah Blok A (Karawang)',
    location_name: 'Karawang, Jawa Barat',
    latitude: -6.3227,
    longitude: 107.3376,
    area_hectares: 0.5,
    soil_notes: 'Lempung liat berpasir, irigasi teknis tersier',
  },
  {
    id: 'farm-2',
    name: 'Sawah Blok B (Subang)',
    location_name: 'Subang, Jawa Barat',
    latitude: -6.5715,
    longitude: 107.7587,
    area_hectares: 0.75,
    soil_notes: 'Tadah hujan, perlu pemantauan drainase saat curah hujan tinggi',
  },
];

export const INITIAL_CYCLES: CropCycle[] = [
  {
    id: 'cycle-1',
    farm_id: 'farm-1',
    variety: 'Inpari 32 HDB',
    planting_date: '2026-12-10',
    current_growth_stage: 'vegetatif',
    status: 'active',
    plant_condition_notes: 'Pertumbuhan anakan aktif normal, genangan air 3 cm.',
  },
  {
    id: 'cycle-2',
    farm_id: 'farm-2',
    variety: 'Ciherang',
    planting_date: '2026-12-20',
    current_growth_stage: 'penanaman',
    status: 'active',
    plant_condition_notes: 'Baru selesai tanam pindah bibit umur 21 hari.',
  },
];

export const INITIAL_TASKS: FarmTask[] = [
  {
    id: 'task-1',
    crop_cycle_id: 'cycle-1',
    title: 'Olah Tanah & Perbaikan Pematang',
    description: 'Pembajakan traktor dan perataan lahan sebelum tanam.',
    task_type: 'persiapan_lahan',
    scheduled_date: '2026-12-05',
    estimated_cost: 950000,
    actual_cost: 950000,
    status: 'completed',
  },
  {
    id: 'task-2',
    crop_cycle_id: 'cycle-1',
    title: 'Penanaman Bibit Inpari 32',
    description: 'Tanam sistem jajar legowo 2:1 dengan jarak 25x25 cm.',
    task_type: 'penanaman',
    scheduled_date: '2026-12-10',
    estimated_cost: 1100000,
    actual_cost: 1050000,
    status: 'completed',
  },
  {
    id: 'task-3',
    crop_cycle_id: 'cycle-1',
    title: 'Pemupukan Susulan I (Urea + NPK)',
    description: 'Aplikasi pupuk susulan fase vegetatif awal (14–21 HST).',
    task_type: 'pemupukan',
    scheduled_date: '2026-12-29',
    estimated_cost: 850000,
    actual_cost: null,
    status: 'pending',
  },
  {
    id: 'task-4',
    crop_cycle_id: 'cycle-1',
    title: 'Penyiangan Gulma & Pengaturan Air',
    description: 'Pengendalian gulma mekanis dan pemeriksaan saluran pembuangan.',
    task_type: 'pemeliharaan',
    scheduled_date: '2026-12-31',
    estimated_cost: 450000,
    actual_cost: null,
    status: 'pending',
  },
  {
    id: 'task-5',
    crop_cycle_id: 'cycle-1',
    title: 'Pemupukan Susulan II & Pengamatan OPT',
    description: 'Pemupukan fase primordia dan pengecekan wereng/blas.',
    task_type: 'pemupukan',
    scheduled_date: '2027-01-12',
    estimated_cost: 750000,
    actual_cost: null,
    status: 'pending',
  },
];

export const INITIAL_BUDGET = {
  crop_cycle_id: 'cycle-1',
  total_budget: 5000000,
  currency: 'IDR',
};

export const INITIAL_WEATHER: WeatherForecastDay[] = [
  {
    date: '2026-12-28',
    dayName: 'Senin',
    condition: 'Hujan Lebat',
    tempMax: 28,
    tempMin: 23,
    feelsLike: 30,
    precipitationMm: 42.5,
    humidity: 89,
    windSpeedKmh: 18.4,
    source: 'BMKG',
    fetchedAt: '2026-12-28 11:30 WIB',
  },
  {
    date: '2026-12-29',
    dayName: 'Selasa',
    condition: 'Hujan Sedang',
    tempMax: 29,
    tempMin: 23,
    feelsLike: 31,
    precipitationMm: 28.0,
    humidity: 86,
    windSpeedKmh: 15.2,
    source: 'BMKG',
    fetchedAt: '2026-12-28 11:30 WIB',
  },
  {
    date: '2026-12-30',
    dayName: 'Rabu',
    condition: 'Berawan',
    tempMax: 31,
    tempMin: 24,
    feelsLike: 33,
    precipitationMm: 6.2,
    humidity: 78,
    windSpeedKmh: 11.0,
    source: 'BMKG',
    fetchedAt: '2026-12-28 11:30 WIB',
  },
  {
    date: '2026-12-31',
    dayName: 'Kamis',
    condition: 'Cerah Berawan',
    tempMax: 32,
    tempMin: 24,
    feelsLike: 34,
    precipitationMm: 1.5,
    humidity: 72,
    windSpeedKmh: 9.8,
    source: 'BMKG',
    fetchedAt: '2026-12-28 11:30 WIB',
  },
];

export const INITIAL_TOOL_LOGS: ToolCallLog[] = [
  {
    id: 'tc-1',
    toolName: 'get_farm_data',
    status: 'completed',
    summary: 'Mengambil data Sawah Blok A (0,5 ha, Karawang)',
    durationMs: 140,
  },
  {
    id: 'tc-2',
    toolName: 'get_farm_schedule',
    status: 'completed',
    summary: 'Memuat 5 kegiatan budidaya pada siklus Inpari 32 HDB',
    durationMs: 185,
  },
  {
    id: 'tc-3',
    toolName: 'get_weather_forecast',
    status: 'completed',
    summary: 'BMKG: Hujan lebat–sedang 28–29 Des (28–42,5 mm), cerah 31 Des',
    durationMs: 420,
  },
  {
    id: 'tc-4',
    toolName: 'evaluate_schedule',
    status: 'completed',
    summary: '1 kegiatan berisiko terdampak pencucian pupuk (Pemupukan Susulan I)',
    durationMs: 210,
  },
  {
    id: 'tc-5',
    toolName: 'check_budget',
    status: 'completed',
    summary: 'Total anggaran Rp5.000.000 | Estimasi terpakai Rp4.100.000 | Sisa Rp900.000',
    durationMs: 120,
  },
  {
    id: 'tc-6',
    toolName: 'generate_plan_proposal',
    status: 'completed',
    summary: 'Menyusun usulan penyesuaian jadwal dengan validasi agronomi & anggaran',
    durationMs: 260,
  },
];

export const INITIAL_PROPOSAL: PlanProposal = {
  id: 'prop-demo-1',
  status: 'pending',
  explanation:
    'Prakiraan BMKG menunjukkan curah hujan tinggi pada 28–29 Desember 2026 (28–42,5 mm). Pemupukan Susulan I pada 29 Desember berisiko tinggi mengalami pencucian unsur hara (run-off). Penundaan 2 hari ke 31 Desember 2026 (cuaca cerah berawan) menjaga efektivitas serapan pupuk tanpa menambah biaya operasional.',
  budgetImpact: 0,
  remainingBudgetAfter: 900000,
  createdAt: '2026-12-28 11:45 WIB',
  changes: [
    {
      taskId: 'task-3',
      taskTitle: 'Pemupukan Susulan I (Urea + NPK)',
      oldDate: '2026-12-29',
      newDate: '2026-12-31',
      oldCost: 850000,
      newCost: 850000,
      reason: 'Menghindari pencucian pupuk akibat hujan sedang-lebat (28 mm) pada 29 Des.',
    },
    {
      taskId: 'task-4',
      taskTitle: 'Penyiangan Gulma & Pengaturan Air',
      oldDate: '2026-12-31',
      newDate: '2027-01-02',
      oldCost: 450000,
      newCost: 450000,
      reason: 'Disesuaikan 2 hari setelah pemupukan agar tidak mengganggu penyerapan hara.',
    },
  ],
};

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}
