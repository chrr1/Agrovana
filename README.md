# Agrovana — AI Agent for Adaptive Rice Farming Management

Aplikasi web berbasis **Agentic AI** dan **Human-AI Collaboration** untuk membantu petani padi skala kecil dan menengah menyusun, mengevaluasi, dan menyesuaikan jadwal kegiatan budidaya berdasarkan prakiraan cuaca, fase pertumbuhan tanaman, dan keterbatasan anggaran.

> Dikembangkan untuk **Tech League GDGoC IPB 2026/2027** — Cabang *Software Development* (Tema: *Agentic Era: Human-AI Collaboration in the Digital Economy*).

---

## Key Features

- **Agentic AI Orchestration (Gemini Function Calling):** Agen AI menjalankan *tools* backend, termasuk `generate_phase_suggestions`, melalui `executor` dan `orchestrator`.
- **Human-in-the-Loop Approval Gate:** Agen tidak pernah mengubah jadwal permanen secara sepihak. Setiap usulan ditampilkan dalam perbandingan jadwal lama vs. baru beserta alasan dan dampak anggaran—dan petani dapat mengubah tanggal/biaya sebelum menyetujui atau menolak.
- **Saran Kegiatan AI per Fase:** Gemini membuat empat alternatif per fase. Hasil mentah dicache di `phase_suggestions` untuk menekan pemanggilan token; tiap alternatif juga memiliki `plan_proposals` untuk keputusan approve/reject.
- **Interactive Farm Map:** Peta OpenStreetMap interaktif berbasis Leaflet untuk memvisualisasikan lokasi lahan dan memilih koordinat sawah.
- **Weather-Aware Scheduling:** Integrasi data prakiraan cuaca **BMKG** dan data historis **NASA POWER** dengan *snapshot caching* di database.
- **Budget Guardrails:** Validasi total estimasi biaya terhadap sisa anggaran budidaya sebelum perubahan disimpan.
- **Audit Trail & Transparency:** Seluruh eksekusi agen (`agent_runs`), usulan (`plan_proposals`), dan keputusan pengguna (`approvals`) tercatat di PostgreSQL.

---

## Tech Stack

| Layer | Technology | License |
|---|---|---|
| Frontend | React 19 + Vite 6 + TypeScript 5 | MIT / Apache-2.0 |
| Styling & Icons | Tailwind CSS 4 + Lucide React | MIT / ISC |
| Backend | Node.js 20+ + Vercel Functions | MIT |
| AI & Agent | Google Gemini API (`@google/genai`) | Apache-2.0 |
| Database & Auth | Supabase PostgreSQL + Auth + RLS | MIT / Apache-2.0 |
| Validation | Zod 3 | MIT |
| Maps & Charts | Leaflet + OpenStreetMap + Recharts | BSD-2-Clause / ODbL / MIT |
| Weather Data | BMKG API & NASA POWER | Public Open Data |

---

## System Prerequisites

- **Node.js** v20.x atau lebih baru
- **npm** v10.x atau lebih baru
- Akun **Supabase** (untuk PostgreSQL & Auth)
- **Google Gemini API Key**

---

## Environment Variables

Salin `.env.example` menjadi `.env.local` lalu isi nilai berikut:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3-flash-preview

VITE_DEMO_EMAIL=demo@agrovana.id
VITE_DEMO_PASSWORD=AgrovanaDemo2026!
```

---

## Getting Started

1. **Clone repositori dan masuk ke direktori proyek:**
   ```bash
   git clone <repository-url>
   cd Agrovana
   ```

2. **Install dependensi:**
   ```bash
   npm install
   ```

3. **Terapkan skema database Supabase:**
   Jalankan migrasi SQL di `supabase/migrations` secara berurutan melalui **Supabase SQL Editor**. `phase_suggestions` menyimpan cache draft Gemini; `plan_proposals` dan `approvals` menangani keputusan serta jadwal hasil persetujuan.

4. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```

5. **Build produksi:**
   ```bash
   npm run build
   ```

Server Vite lokal meneruskan seluruh `/api/*` ke router Vercel Functions yang sama dengan deployment. Saran fase memerlukan `GEMINI_API_KEY` dan kredensial server Supabase di `.env.local`; tanpa Gemini, permintaan gagal dengan pesan error dan tidak diganti template.

---

## Usage Example

1. Masuk menggunakan akun demo atau buat akun baru.
2. Tambahkan lahan sawah (mis. luas `0.5 ha`) dan buat periode budidaya (*Crop Cycle*).
3. Atur anggaran budidaya (mis. `Rp5.000.000`) dan jadwal kegiatan awal.
4. Buka halaman **AI Assistant**, lalu kirim instruksi:
   > *"Periksa jadwal kegiatan sawah saya. Kondisi cuaca beberapa hari ini hujan. Evaluasi kegiatan berikutnya dan sesuaikan dengan anggaran yang tersedia."*
5. Tinjau eksekusi *tools* agen dan perbandingan jadwal (*Proposal Comparison*), lalu klik **Setujui** atau **Tolak**.

---

## Demo Credentials

Untuk keperluan evaluasi dan pengujian cepat (*smoke test*) oleh dewan juri:

- **Email:** `demo@agrovana.id`
- **Password:** `AgrovanaDemo2026!`
- **Rute Publik Tanpa Login:** `/preview`

*(Catatan: Data lahan dan jadwal pada akun demo merupakan data simulasi untuk keperluan demonstrasi.)*

---

## License & Acknowledgments

- Proyek ini dilisensikan di bawah **MIT License**.
- Data cuaca menggunakan layanan data publik **BMKG** dan **NASA POWER**.
- Peta lokasi menggunakan **OpenStreetMap** melalui **Leaflet**.
- Referensi agronomi padi mengacu pada pedoman **Kementerian Pertanian RI** dan **FAO Crop Calendar**.
