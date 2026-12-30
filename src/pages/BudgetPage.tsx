import { useEffect, useState, type FormEvent } from 'react';
import { Wallet, Save, Loader2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { FarmTask } from '../types/agrovana';
import { formatRupiah } from '../data/mockData';

interface BudgetPageProps {
  activeFarmName?: string;
  activeCycleVariety?: string;
  totalBudget: number;
  tasks: FarmTask[];
  onUpdateBudget: (newBudget: number) => Promise<void> | void;
}

export function BudgetPage({
  activeFarmName,
  activeCycleVariety,
  totalBudget,
  tasks,
  onUpdateBudget,
}: BudgetPageProps) {
  const [budgetInput, setBudgetInput] = useState(String(totalBudget));
  const [savingBudget, setSavingBudget] = useState(false);

  useEffect(() => {
    setBudgetInput(String(totalBudget));
  }, [totalBudget]);

  const totalEstimated = tasks
    .filter((t) => t.status !== 'cancelled')
    .reduce((sum, t) => sum + t.estimated_cost, 0);
  const totalActual = tasks.reduce((sum, t) => sum + (t.actual_cost ?? 0), 0);
  const remaining = totalBudget - totalEstimated;

  const chartData = tasks.map((t) => ({
    name: t.title.split(' ').slice(0, 2).join(' '),
    estimasi: t.estimated_cost,
    aktual: t.actual_cost ?? 0,
  }));

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (savingBudget) return;
    const val = Number(budgetInput);
    if (!Number.isNaN(val) && val >= 0) {
      setSavingBudget(true);
      try {
        await onUpdateBudget(val);
      } finally {
        setSavingBudget(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#101318]">Anggaran Budidaya</h1>
          <p className="text-sm text-[#64758c] mt-0.5">
            {activeFarmName
              ? `${activeFarmName}${activeCycleVariety ? ` · ${activeCycleVariety}` : ''}`
              : 'Pantau batas anggaran, estimasi biaya rencana, dan realisasi pengeluaran'}
          </p>
        </div>

        <form onSubmit={handleSave} className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            step="100000"
            value={budgetInput}
            onChange={(e) => setBudgetInput(e.target.value)}
            className="h-9 w-40 px-3 text-sm bg-white border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
          />
          <button
            type="submit"
            disabled={savingBudget}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 bg-[#16a34a] text-white text-xs font-medium rounded-lg hover:bg-[#15803d] transition-colors disabled:opacity-60"
          >
            {savingBudget ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{savingBudget ? 'Menyimpan...' : 'Simpan Anggaran'}</span>
          </button>
        </form>
      </div>

      {/* 4 KPI Budget Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#e0e8f0] p-4">
          <p className="text-xs text-[#64758c]">Total Anggaran</p>
          <p className="text-lg font-semibold text-[#101318] mt-1">{formatRupiah(totalBudget)}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#e0e8f0] p-4">
          <p className="text-xs text-[#64758c]">Total Estimasi Biaya</p>
          <p className="text-lg font-semibold text-[#101318] mt-1">{formatRupiah(totalEstimated)}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#e0e8f0] p-4">
          <p className="text-xs text-[#64758c]">Pengeluaran Aktual</p>
          <p className="text-lg font-semibold text-sky-600 mt-1">{formatRupiah(totalActual)}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#e0e8f0] p-4">
          <p className="text-xs text-[#64758c]">Sisa Anggaran (Estimasi)</p>
          <p
            className={`text-lg font-semibold mt-1 ${
              remaining >= 0 ? 'text-[#16a34a]' : 'text-red-600'
            }`}
          >
            {formatRupiah(remaining)}
          </p>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="bg-white rounded-xl border border-[#e0e8f0] p-5">
        <div className="flex items-center gap-2 mb-4">
          <Wallet className="w-4 h-4 text-[#16a34a]" />
          <h2 className="text-sm font-semibold text-[#101318]">Rincian Estimasi vs Aktual</h2>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: 10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e1eaf3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64758c' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64758c' }} />
              <Tooltip formatter={(v: number) => formatRupiah(v)} />
              <Bar dataKey="estimasi" name="Estimasi" fill="#16a34a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="aktual" name="Aktual" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cost Table */}
      <div className="bg-white rounded-xl border border-[#e0e8f0] overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f8fafc] border-b border-[#e0e8f0] text-[#64758c]">
            <tr>
              <th className="py-3 px-4 font-medium">Kegiatan</th>
              <th className="py-3 px-4 font-medium">Tanggal</th>
              <th className="py-3 px-4 font-medium">Estimasi Biaya</th>
              <th className="py-3 px-4 font-medium">Aktual</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e0e8f0]">
            {tasks.map((t) => (
              <tr key={t.id} className="hover:bg-[#f8fafc]">
                <td className="py-3 px-4 font-medium text-[#101318]">{t.title}</td>
                <td className="py-3 px-4 text-[#64758c]">{t.scheduled_date}</td>
                <td className="py-3 px-4 text-[#101318]">{formatRupiah(t.estimated_cost)}</td>
                <td className="py-3 px-4 text-[#64758c]">
                  {t.actual_cost !== null ? formatRupiah(t.actual_cost) : 'Belum direalisasikan'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
