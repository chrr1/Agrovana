import { Sprout, ShieldCheck, CloudRain, Wallet } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-stone-50 to-amber-50 flex items-center justify-center p-6">
      <main className="max-w-2xl w-full bg-white rounded-2xl shadow-sm border border-stone-200 p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-stone-900">Agrovana</h1>
            <p className="text-sm text-stone-600">
              AI Agent for Adaptive Rice Farming Management
            </p>
          </div>
        </div>

        <p className="text-stone-700 leading-relaxed">
          Fondasi proyek telah siap. Arsitektur menggabungkan{' '}
          <span className="font-medium text-emerald-700">Gemini Function Calling</span>,{' '}
          data cuaca eksternal, validasi anggaran, dan kendali manusia{' '}
          <span className="font-medium text-emerald-700">(Human-in-the-Loop)</span>.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
            <CloudRain className="w-5 h-5 text-sky-600" />
            <h2 className="text-sm font-semibold text-stone-900">Cuaca Adaptif</h2>
            <p className="text-xs text-stone-600">Integrasi BMKG & NASA POWER</p>
          </div>
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
            <Wallet className="w-5 h-5 text-amber-600" />
            <h2 className="text-sm font-semibold text-stone-900">Validasi Anggaran</h2>
            <p className="text-xs text-stone-600">Evaluasi biaya sebelum keputusan</p>
          </div>
          <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-sm font-semibold text-stone-900">Human Approval</h2>
            <p className="text-xs text-stone-600">Perubahan jadwal wajib disetujui</p>
          </div>
        </div>
      </main>
    </div>
  );
}
