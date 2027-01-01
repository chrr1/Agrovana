import {
  Sprout,
  CloudRain,
  Bot,
  ShieldCheck,
  Wallet,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface PreviewPageProps {
  onEnterDemo: () => void;
  onGoLogin: () => void;
}

export function PreviewPage({ onEnterDemo, onGoLogin }: PreviewPageProps) {
  return (
    <div className="min-h-screen bg-[#f5f6f7] text-[#101318]">
      {/* Top Navbar */}
      <header className="bg-white border-b border-[#e0e8f0] sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#16a34a] text-white flex items-center justify-center">
              <Sprout className="w-4.5 h-4.5" />
            </div>
            <span className="text-base font-semibold">
              <span className="text-[#16a34a]">Agro</span>vana
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onGoLogin}
              className="px-3.5 py-2 text-xs font-medium text-[#101318] border border-[#cfdbe7] rounded-lg hover:bg-[#f8fafc]"
            >
              Masuk / Daftar
            </button>
            <button
              type="button"
              onClick={onEnterDemo}
              className="px-4 py-2 text-xs font-semibold bg-[#16a34a] text-white rounded-lg hover:bg-[#15803d] inline-flex items-center gap-1.5"
            >
              <span>Coba Demo Langsung</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-5xl mx-auto px-5 py-10 space-y-8">
        <section className="bg-white rounded-2xl border border-[#e0e8f0] p-7 sm:p-10 space-y-5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[#f8fafc] text-[#334155] border border-[#e2e8f0]">
            <span className="w-2 h-2 rounded-full bg-[#16a34a]" />
            Preview Publik · Tech League GDGoC IPB 2026
          </span>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#101318] leading-tight">
            AI Agent untuk Penyesuaian Jadwal Budidaya Padi yang Adaptif & Terkendali Manusia
          </h1>

          <p className="text-sm text-[#64758c] max-w-3xl leading-relaxed">
            Agrovana menghubungkan data prakiraan cuaca (BMKG), fase pertumbuhan padi, dan batas
            anggaran petani melalui orkestrasi <strong>Gemini Function Calling</strong>. Agen
            menyusun usulan perubahan jadwal, namun keputusan akhir tetap berada di tangan petani
            melalui mekanisme <strong>Human-in-the-Loop</strong>.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onEnterDemo}
              className="px-5 py-2.5 bg-[#16a34a] text-white text-sm font-semibold rounded-lg hover:bg-[#15803d] inline-flex items-center gap-2"
            >
              <span>Buka Dashboard Demo Interaktif</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Agentic Workflow Highlights */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            {
              icon: CloudRain,
              title: '1. Data Cuaca Nyata',
              desc: 'Mengambil prakiraan curah hujan BMKG & iklim historis NASA POWER.',
            },
            {
              icon: Bot,
              title: '2. Tool Calling Otonom',
              desc: 'Agen memanggil 9 tools tervalidasi untuk mengevaluasi kegiatan terdampak.',
            },
            {
              icon: Wallet,
              title: '3. Validasi Anggaran',
              desc: 'Memastikan penyesuaian jadwal tetap aman dalam batas modal kerja petani.',
            },
            {
              icon: ShieldCheck,
              title: '4. Human Approval',
              desc: 'Menampilkan perbandingan jadwal lama vs baru sebelum disimpan ke database.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-2"
              >
                <div className="w-9 h-9 rounded-lg bg-[#f1f5f9] text-[#16a34a] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-semibold text-[#101318]">{card.title}</h2>
                <p className="text-xs text-[#64758c] leading-relaxed">{card.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Simulation Snapshot */}
        <section className="bg-white rounded-2xl border border-[#e0e8f0] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#16a34a]" />
            <h2 className="text-base font-semibold text-[#101318]">
              Contoh Skenario Simulasi: Penyesuaian Pemupukan Akibat Hujan Lebat
            </h2>
          </div>
          <p className="text-xs text-[#586c85] leading-relaxed">
            Lahan 0,5 ha (Karawang) · Varietas Inpari 32 HDB · Anggaran Rp5.000.000. Ketika BMKG
            memprakirakan hujan 28–42,5 mm pada 28–29 Desember, Agrovana mengusulkan pergeseran
            Pemupukan Susulan I ke 31 Desember agar pupuk tidak tercuci air hujan tanpa menambah
            biaya operasional.
          </p>
        </section>
      </main>
    </div>
  );
}
