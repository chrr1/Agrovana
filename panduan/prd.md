# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# Agrovana
### AI Agent for Adaptive Rice Farming Management

**Versi:** 1.0  
**Status:** Draft — Development Specification  
**Kategori:** Software Development — Agentic AI  
**Kompetisi:** Tech League GDGoC IPB 2026/2027  
**Platform:** Web Application  
**Target Pengguna:** Petani padi skala kecil dan menengah

---

# 1. Product Overview

## 1.1 Nama Produk

**Agrovana — AI Agent for Adaptive Rice Farming Management**

Agrovana adalah aplikasi berbasis web yang membantu petani padi mengelola kegiatan budidaya melalui perencanaan dan penyesuaian jadwal pertanian berdasarkan kondisi cuaca, fase pertumbuhan tanaman, dan keterbatasan anggaran.

Agrovana menggunakan AI Agent untuk memahami tujuan petani, mengambil data yang relevan, mengevaluasi kondisi pertanian, menyusun rekomendasi tindakan, serta mengajukan perubahan jadwal yang dapat disetujui atau ditolak oleh petani.

## 1.2 Latar Belakang

Kegiatan budidaya padi melibatkan berbagai aktivitas yang saling berkaitan, seperti persiapan lahan, persemaian, penanaman, pemupukan, pengairan, dan pemeliharaan tanaman.

Berdasarkan hasil Pencacahan Lengkap Sensus Pertanian 2023 (ST2023) oleh Badan Pusat Statistik (BPS), jumlah Rumah Tangga Usaha Pertanian (RTUP) gurem di Indonesia—yakni petani yang menguasai lahan kurang dari 0,5 hektare—mencapai **16,89 juta rumah tangga** (16.891.120 RTUP), atau sekitar **62,05%** dari total petani pengguna lahan, meningkat 15,68% dibandingkan tahun 2013.

Dalam konteks **ekonomi digital**, kelompok petani skala kecil dan menengah ini beroperasi dengan modal kerja dan margin anggaran yang sangat terbatas. Di sisi lain, kajian Kementerian Pertanian (Kementan) dan BMKG menunjukkan bahwa perubahan iklim dan anomali curah hujan (seperti *El Niño* dan *La Niña*) memicu pergeseran awal musim hujan, ketidakpastian waktu tanam, risiko banjir atau kekeringan hingga gagal panen (*puso*), serta peningkatan serangan Organisme Pengganggu Tanaman (OPT).

Ketika hujan berlangsung lebih lama dari perkiraan atau cuaca bergeser, petani harus mengevaluasi ulang jadwal kegiatan yang sudah direncanakan. Kesalahan penentuan waktu tanam atau pemupukan bukan hanya berdampak teknis pada tanaman, tetapi juga menyebabkan pemborosan biaya input (benih, pupuk, dan tenaga kerja) yang memberatkan ekonomi rumah tangga tani.

Informasi cuaca dan kalender tanam statis saja belum cukup untuk membantu petani mengambil keputusan finansial dan operasional harian. Diperlukan sistem digital yang mampu menghubungkan data cuaca terkini dengan jadwal budidaya dan batas anggaran secara adaptif.

Agrovana dikembangkan untuk membantu proses pengambilan keputusan tersebut melalui pendekatan **Agentic AI** dan **Human-AI Collaboration**, di mana AI membantu menganalisis serta menyusun opsi penjadwalan yang terukur, sementara kendali keputusan tetap berada di tangan petani.

## 1.3 Problem Statement

Petani padi membutuhkan cara yang lebih terstruktur untuk mengevaluasi dan menyesuaikan kegiatan budidaya ketika kondisi cuaca atau anggaran berubah.

Saat ini, informasi mengenai cuaca, jadwal kegiatan, dan anggaran sering kali perlu dipertimbangkan secara terpisah. Hal ini dapat menyulitkan petani ketika harus menentukan aktivitas mana yang perlu dipertahankan, ditunda, atau dijadwalkan ulang.

**Masalah utama yang ingin diselesaikan:**

Bagaimana membantu petani padi menyesuaikan jadwal kegiatan budidaya secara lebih terstruktur berdasarkan perubahan cuaca, fase pertumbuhan tanaman, dan keterbatasan anggaran?

## 1.4 Product Vision

Menjadi asisten pengelolaan kegiatan pertanian yang membantu petani mengambil keputusan operasional secara lebih terencana, adaptif, dan transparan melalui kolaborasi manusia dan AI Agent.

---

# 2. Product Goals & Objectives

## 2.1 Product Goals

1. Membantu petani menyusun jadwal kegiatan budidaya padi.
2. Menghubungkan informasi cuaca dengan jadwal pertanian.
3. Membantu mengevaluasi dampak perubahan kondisi terhadap kegiatan yang direncanakan.
4. Menghasilkan usulan penyesuaian jadwal berdasarkan anggaran yang tersedia.
5. Memastikan keputusan akhir dan perubahan data tetap berada di tangan petani.
6. Mendemonstrasikan penerapan Agentic AI yang benar-benar melakukan serangkaian tindakan melalui tools.

## 2.2 Success Metrics

Target berikut merupakan sasaran pengujian produk, bukan klaim dampak yang sudah terbukti.

| Indikator | Target MVP |
|---|---|
| Pembuatan jadwal budidaya | Berhasil membuat jadwal berdasarkan input petani |
| Evaluasi jadwal | Mampu mengidentifikasi kegiatan terdampak |
| Integrasi cuaca | Berhasil mengambil data dari sumber eksternal |
| Evaluasi anggaran | Mampu memeriksa batas anggaran |
| Agent tool execution | Minimal 4 tools berbeda dapat dijalankan dalam satu workflow |
| Human approval | Semua perubahan jadwal membutuhkan persetujuan |
| Penyimpanan | Perubahan yang disetujui tersimpan di database |
| Riwayat aktivitas | Aktivitas agent dan keputusan petani dapat ditelusuri |

## 2.4 Expected Impact & Sustainability

### Dampak Terukur bagi Pengguna (User & Economic Impact)
- **Efisiensi Pengambilan Keputusan:** Memangkas waktu evaluasi ulang jadwal tanam/pemupukan saat cuaca berubah menjadi satu alur terintegrasi.
- **Transparansi & Kontrol Anggaran:** 100% usulan perubahan jadwal disertai kalkulasi dampak biaya terhadap sisa anggaran sebelum disetujui petani, sehingga meminimalkan risiko pemborosan modal kerja.
- **Akuntabilitas Keputusan:** Seluruh alasan rekomendasi dan data cuaca tersimpan sebagai jejak audit yang mudah dipahami petani maupun pendamping lapangan.

### Rencana Keberlanjutan (Post-Competition)
- **Kemitraan Kelompok Tani & Penyuluh (PPL):** Integrasi alur kerja *Secondary User* agar penyuluh pertanian dapat memantau dan mendampingi beberapa lahan sekaligus.
- **Ekspansi Komoditas & Koperasi Tani:** Penambahan referensi agronomi untuk komoditas pangan lain (jagung, kedelai) serta model keberlanjutan *freemium* untuk koperasi tani atau program dukungan pemerintah daerah.

## 2.3 Non-Goals

Fitur berikut tidak menjadi bagian dari MVP:

- Deteksi penyakit tanaman melalui gambar.
- Prediksi hasil panen menggunakan machine learning.
- Sistem jual beli hasil pertanian.
- Marketplace pupuk dan pestisida.
- Pembayaran digital.
- IoT dan sensor kelembapan tanah.
- Pengendalian irigasi otomatis.
- Sistem rekomendasi dosis pupuk otomatis tanpa referensi agronomi yang tervalidasi.
- Aplikasi mobile native.

---

# 3. Target Users

## 3.1 Primary User — Petani Padi

Petani yang mengelola satu atau beberapa lahan sawah dan membutuhkan bantuan dalam mengatur jadwal kegiatan budidaya.

**Karakteristik:**
- Mengelola jadwal kegiatan pertanian.
- Memiliki batas anggaran operasional.
- Membutuhkan informasi cuaca.
- Tidak harus memiliki pengetahuan teknis tentang AI.
- Menginginkan rekomendasi yang mudah dipahami.

**Kebutuhan utama:**
- Memasukkan informasi lahan.
- Menyusun jadwal kegiatan.
- Memahami perubahan kondisi cuaca.
- Mengetahui kegiatan yang terdampak.
- Menyetujui atau menolak rekomendasi perubahan.

## 3.2 Secondary User — Pengelola atau Pendamping Pertanian

Pengguna yang membantu petani mengelola informasi lahan dan mengevaluasi rencana kegiatan.

Kebutuhan:
- Melihat informasi beberapa lahan.
- Memantau jadwal kegiatan.
- Mengevaluasi rekomendasi.
- Membantu petani memahami perubahan rencana.

---

# 4. Product Scope & Features

## 4.1 Authentication & User Management

Pengguna dapat membuat akun dan masuk ke aplikasi.

**Functional Requirements:**
- FR-001: Pengguna dapat melakukan registrasi.
- FR-002: Pengguna dapat login dan logout.
- FR-003: Pengguna dapat mengelola informasi profil.
- FR-004: Sistem menghubungkan data pertanian dengan akun pengguna.
- FR-005: Pengguna hanya dapat mengakses data yang menjadi haknya.
- FR-005a: Sistem menyediakan **Akun Demo (Demo Credentials)** siap pakai (*one-click demo login* atau kredensial uji pada halaman login) berisi data simulasi lahan, jadwal, dan anggaran agar evaluator/juri dapat langsung menguji seluruh fitur tanpa hambatan registrasi.
- FR-005b: Sistem menyediakan rute **Preview Publik (`/preview`)** tanpa login yang menampilkan ringkasan interaktif/simulasi alur Agrovana dan tautan video demonstrasi untuk kebutuhan akses publik (termasuk QR Code poster kompetisi).

**Acceptance Criteria:**
- Pengguna yang belum login tidak dapat mengakses dashboard privat (kecuali rute `/preview` publik).
- Pengguna A tidak dapat membaca atau mengubah data milik pengguna B.
- Session pengguna dapat dipertahankan secara aman.
- Akun demo dapat digunakan untuk langsung menguji seluruh alur Agentic AI hingga *approval* dan penyimpanan database.

## 4.2 Farm Management

Fitur untuk mengelola informasi lahan pertanian.

**Data yang dimasukkan:**
- Nama lahan.
- Lokasi lahan.
- Luas lahan dalam hektare.
- Kondisi lahan yang diketahui petani.
- Informasi tambahan.

*(Catatan: Informasi varietas padi dan tanggal mulai budidaya dikelola pada level periode budidaya/Crop Cycle pada Bagian 4.3 agar selaras dengan skema database.)*

**Functional Requirements:**
- FR-006: Pengguna dapat menambahkan lahan.
- FR-007: Pengguna dapat mengubah informasi lahan.
- FR-008: Pengguna dapat menghapus lahan.
- FR-009: Pengguna dapat melihat daftar lahan.
- FR-010: Sistem dapat menggunakan lokasi lahan untuk mengambil data cuaca.

**Acceptance Criteria:**
- Setiap lahan memiliki identitas unik.
- Lokasi lahan harus cukup spesifik untuk pengambilan data cuaca.
- Luas lahan harus menggunakan nilai numerik yang valid.

## 4.3 Crop Cycle Management

Fitur untuk mengelola periode budidaya padi.

**Informasi yang disimpan:**
- Lahan terkait.
- Varietas padi.
- Tanggal mulai budidaya.
- Fase pertumbuhan.
- Status budidaya.
- Catatan kondisi tanaman.

**Functional Requirements:**
- FR-011: Pengguna dapat membuat periode budidaya baru.
- FR-012: Pengguna dapat memperbarui informasi periode budidaya.
- FR-013: Sistem menampilkan perkembangan fase pertumbuhan.
- FR-014: Sistem menghubungkan periode budidaya dengan jadwal kegiatan.

Fase pertumbuhan dapat mencakup:
1. Persiapan lahan.
2. Persemaian.
3. Penanaman.
4. Pertumbuhan vegetatif.
5. Fase reproduktif.
6. Pematangan.
7. Panen.

Penentuan fase harus mengikuti varietas dan referensi budidaya yang digunakan, bukan sekadar asumsi AI.

## 4.4 Smart Farming Schedule

Fitur untuk menyusun kalender kegiatan budidaya.

**Functional Requirements:**
- FR-015: Sistem dapat membuat jadwal kegiatan berdasarkan informasi budidaya.
- FR-016: Pengguna dapat melihat jadwal dalam bentuk kalender dan daftar.
- FR-017: Pengguna dapat menambahkan kegiatan secara manual.
- FR-018: Pengguna dapat mengubah status kegiatan.
- FR-019: Pengguna dapat melihat tanggal, deskripsi, dan estimasi biaya kegiatan.
- FR-020: Sistem dapat menghubungkan kegiatan dengan fase pertumbuhan.

**Contoh kegiatan:**

| Kegiatan | Informasi |
|---|---|
| Persiapan lahan | Tanggal dan estimasi biaya |
| Persemaian | Tanggal mulai dan selesai |
| Penanaman | Tanggal pelaksanaan |
| Pemupukan | Jadwal dan referensi kegiatan |
| Pengairan | Jadwal dan catatan |
| Pemeliharaan | Tanggal dan catatan |
| Panen | Perkiraan waktu dan status |

Jadwal awal harus berasal dari referensi budidaya padi yang dapat dipertanggungjawabkan dan disesuaikan dengan varietas serta kondisi setempat.

## 4.5 Weather Monitoring

Fitur untuk memperoleh informasi cuaca berdasarkan lokasi lahan.

**Sumber data:**
- BMKG API untuk prakiraan cuaca Indonesia.
- NASA POWER untuk data iklim dan meteorologi historis.

**Functional Requirements:**
- FR-021: Sistem dapat mengambil data cuaca berdasarkan lokasi lahan.
- FR-022: Sistem dapat menampilkan prakiraan cuaca.
- FR-023: Sistem menyimpan snapshot data cuaca yang digunakan dalam evaluasi.
- FR-024: Sistem menampilkan waktu terakhir pembaruan data.
- FR-025: Sistem memberikan informasi ketika sumber cuaca tidak tersedia.

**Informasi yang ditampilkan:**
- Tanggal prakiraan.
- Kondisi cuaca.
- Temperatur.
- Curah hujan atau indikator presipitasi jika tersedia.
- Sumber data.
- Waktu pengambilan data.

Data prakiraan dan data historis harus dibedakan. Data NASA POWER tidak boleh diperlakukan sebagai prakiraan cuaca terkini.

## 4.6 Farm Budget Management

Fitur untuk mencatat dan mengevaluasi anggaran kegiatan budidaya.

**Functional Requirements:**
- FR-026: Pengguna dapat menetapkan anggaran budidaya.
- FR-027: Pengguna dapat memasukkan estimasi biaya kegiatan.
- FR-028: Sistem menghitung total estimasi biaya.
- FR-029: Sistem menghitung sisa anggaran.
- FR-030: Agent dapat menggunakan informasi anggaran dalam evaluasi jadwal.

**Rumus dasar:**

Total estimasi biaya = Jumlah seluruh estimasi biaya kegiatan.

Sisa anggaran = Total anggaran - Total estimasi biaya.

Sistem tidak boleh menganggap biaya yang belum direalisasikan sebagai pengeluaran aktual.

## 4.7 AI Agent — Agrovana Assistant

Fitur utama yang membedakan Agrovana dari aplikasi kalender pertanian biasa.

AI Agent menggunakan Gemini API dengan Function Calling untuk menjalankan serangkaian tools berdasarkan kebutuhan pengguna.

### Kemampuan Agent

1. Memahami instruksi petani.
2. Mengidentifikasi informasi yang dibutuhkan.
3. Mengambil data lahan dan jadwal.
4. Mengambil data cuaca.
5. Mengevaluasi kegiatan yang terdampak.
6. Memeriksa keterbatasan anggaran.
7. Menyusun usulan perubahan jadwal.
8. Menjelaskan alasan rekomendasi.
9. Meminta persetujuan petani.
10. Memperbarui jadwal setelah persetujuan.

### Agent Tools

| Tool | Fungsi |
|---|---|
| `get_farm_data` | Mengambil informasi lahan |
| `get_crop_cycle` | Mengambil periode budidaya |
| `get_farm_schedule` | Mengambil jadwal kegiatan |
| `get_weather_forecast` | Mengambil prakiraan cuaca |
| `evaluate_schedule` | Mengevaluasi jadwal terhadap kondisi |
| `check_budget` | Memeriksa anggaran |
| `generate_plan_proposal` | Membuat usulan jadwal baru |
| `generate_phase_suggestions` | Menyimpan empat alternatif kegiatan fase sebagai empat proposal pending |
| `validate_plan` | Memeriksa kelayakan usulan |
| `save_schedule` | Menyimpan perubahan yang telah disetujui |

### Saran Kegiatan per Fase

Saran kegiatan fase menggunakan workflow Agent yang sama dengan proposal jadwal lainnya:

1. UI mengirim permintaan bertanda `[PHASE_SUGGESTIONS]` ke `POST /api/agent/chat`.
2. `orchestrator` meminta `executor` memeriksa cache `phase_suggestions` berdasarkan siklus, fase, varietas, tanggal tanam, kondisi tanaman, kondisi lahan, luas lahan, dan anggaran. Jika empat draft dengan konteks tersebut sudah ada, hasil dikembalikan tanpa memanggil Gemini.
3. Jika belum ada, Gemini memakai `get_farm_data`, `get_crop_cycle`, dan `check_budget`, lalu memanggil tool `generate_phase_suggestions` dengan empat alternatif kegiatan dan estimasi biaya per luas lahan serta dampak terhadap sisa anggaran.
4. `executor` memvalidasi masukan dan menyimpan tiap alternatif sebagai baris `plan_proposals` berstatus `pending`.
5. Tiap draft ditautkan ke `plan_proposals` dan memakai endpoint `POST /api/agent/proposals/:id/approve` atau `/reject`. Persetujuan membuat satu `farm_task`; penolakan menyimpan keputusan tanpa membuat jadwal.

Tidak ada endpoint API khusus untuk saran fase. `phase_suggestions` hanya menjadi cache draft Gemini; `plan_proposals` dan `approvals` tetap menjadi alur persetujuan resmi. Demo memakai konteks simulasi dan keputusan lokal; akun terautentikasi menyimpan cache, usulan, dan keputusan di database.

### Contoh Agent Workflow

**Instruksi pengguna:**

"Jadwal tanam saya terganggu karena hujan beberapa hari terakhir. Tolong evaluasi jadwal kegiatan berikutnya dengan anggaran yang tersedia."

**Tahapan eksekusi:**

1. Agent memahami permintaan pengguna.
2. Agent mengambil informasi lahan.
3. Agent mengambil jadwal budidaya.
4. Agent mengambil data cuaca terbaru.
5. Agent mengidentifikasi kegiatan yang berpotensi terdampak.
6. Sistem mengevaluasi jadwal menggunakan aturan dan referensi agronomi.
7. Agent memeriksa estimasi biaya dan anggaran.
8. Agent menyusun usulan jadwal.
9. Sistem melakukan validasi usulan.
10. Agent menampilkan perbandingan jadwal lama dan baru.
11. Petani menyetujui atau menolak perubahan.
12. Jika disetujui, backend menyimpan perubahan ke database.

### Human-in-the-Loop

Persetujuan pengguna merupakan bagian wajib dari workflow.

Ketentuan:
- Agent tidak boleh langsung mengubah jadwal permanen.
- Setiap usulan harus menampilkan alasan perubahan.
- Pengguna dapat menyetujui atau menolak usulan.
- Pengguna dapat mengubah usulan sebelum menyetujui.
- Perubahan yang disetujui disimpan ke database.
- Semua keputusan disimpan sebagai riwayat aktivitas.

### Batasan AI Agent

Agent tidak boleh:
- Mengarang data cuaca.
- Mengarang hasil pengukuran tanah.
- Memberikan diagnosis penyakit tanaman yang tidak tervalidasi.
- Menentukan dosis pupuk atau pestisida secara bebas.
- Menganggap semua kegiatan harus ditunda ketika hujan.
- Menyimpan perubahan tanpa persetujuan pengguna.
- Mengklaim rekomendasi sebagai kepastian hasil panen.

Jika data tidak cukup, Agent harus meminta informasi tambahan atau menyampaikan keterbatasannya.

## 4.8 Approval & Activity History

Fitur untuk mengelola usulan perubahan dan riwayat aktivitas.

**Functional Requirements:**
- FR-031: Pengguna dapat melihat usulan perubahan jadwal.
- FR-032: Pengguna dapat menyetujui usulan.
- FR-033: Pengguna dapat menolak usulan.
- FR-034: Pengguna dapat melihat perbedaan jadwal lama dan baru.
- FR-035: Sistem menyimpan riwayat eksekusi Agent.
- FR-036: Sistem mencatat siapa yang menyetujui perubahan.
- FR-037: Sistem menyimpan waktu dan status perubahan.

Status usulan:
- `pending`
- `approved`
- `rejected`
- `expired`
- `applied`
- `failed`

---

# 5. User Journey

## 5.1 First-Time User

1. Pengguna membuka Agrovana.
2. Pengguna melakukan registrasi.
3. Pengguna masuk ke dashboard.
4. Pengguna menambahkan informasi lahan.
5. Pengguna membuat periode budidaya.
6. Pengguna menetapkan anggaran.
7. Pengguna membuat jadwal kegiatan.
8. Agrovana siap digunakan.

## 5.2 Adaptive Scheduling

1. Petani membuka halaman AI Assistant.
2. Petani menyampaikan kondisi atau perubahan yang terjadi.
3. Agent mengidentifikasi lahan terkait.
4. Agent mengambil jadwal dan cuaca.
5. Agent mengevaluasi kegiatan yang terdampak.
6. Agent memeriksa anggaran.
7. Agent menghasilkan usulan perubahan.
8. Petani melihat perbandingan jadwal.
9. Petani menyetujui atau menolak.
10. Sistem memperbarui jadwal jika disetujui.

---

# 6. User Interface Requirements

## 6.1 Dashboard

Menampilkan:
- Ringkasan jumlah lahan.
- Periode budidaya aktif.
- Kegiatan terdekat.
- Informasi cuaca.
- Ringkasan anggaran.
- Aktivitas terbaru Agent.

## 6.2 Farm Management Page

Menampilkan:
- Daftar lahan.
- Lokasi dan luas lahan.
- Varietas padi.
- Status periode budidaya.
- Tombol tambah dan edit lahan.

## 6.3 Farming Calendar

Menampilkan:
- Kalender kegiatan.
- Daftar aktivitas.
- Status kegiatan.
- Estimasi biaya.
- Informasi fase pertumbuhan.

## 6.4 Weather Page

Menampilkan:
- Prakiraan cuaca.
- Riwayat snapshot.
- Informasi lokasi.
- Sumber dan waktu pembaruan data.

## 6.5 Budget Page

Menampilkan:
- Total anggaran.
- Total estimasi biaya.
- Total pengeluaran aktual.
- Sisa anggaran.
- Rincian biaya per kegiatan.

## 6.6 AI Assistant Page

Menampilkan:
- Percakapan dengan Agent.
- Ringkasan proses yang dijalankan.
- Data yang digunakan.
- Hasil evaluasi.
- Usulan jadwal.
- Tombol persetujuan dan penolakan.

## 6.7 Proposal Comparison

Menampilkan dua kondisi:

**Jadwal sebelumnya**
- Nama kegiatan.
- Tanggal sebelumnya.
- Estimasi biaya.
- Status.

**Usulan jadwal**
- Nama kegiatan.
- Tanggal usulan.
- Perubahan yang dilakukan.
- Alasan perubahan.
- Dampak terhadap anggaran.

Pengguna dapat menyetujui atau menolak usulan.

---

# 7. Technical Architecture

## 7.1 Technology Stack

| Layer | Technology | Catatan Versi & Lisensi (Untuk Dokumentasi Lomba) |
|---|---|---|
| Frontend | React + Vite | React 18/19, Vite 5/6 (MIT) |
| Language | TypeScript | TypeScript 5.x (Apache-2.0) |
| Styling | Tailwind CSS | Tailwind CSS 3/4 (MIT) |
| Backend | Node.js + TypeScript | Node.js 20 LTS (MIT) |
| API Hosting | Vercel Functions | Serverless Runtime |
| AI Model | Gemini API | `@google/genai` SDK (Apache-2.0) |
| Agent Tool Calling | Gemini Function Calling | Built-in Gemini API |
| Database | Supabase PostgreSQL | `@supabase/supabase-js` (MIT) |
| Authentication | Supabase Auth | Supabase Auth SDK (MIT) |
| Weather API | BMKG API | Open Public Data BMKG |
| Historical Weather | NASA POWER | NASA Open Data |
| Maps | Leaflet + OpenStreetMap | Leaflet (BSD-2-Clause), OSM (ODbL) |
| Validation | Zod | Zod 3.x (MIT) |
| Charts | Recharts | Recharts 2.x (MIT) |
| Version Control | GitHub | Public Repository |
| Deployment | Vercel | Live Web Deployment |

## 7.2 System Architecture

Frontend berkomunikasi dengan backend melalui API.

Backend bertanggung jawab untuk:
- Memvalidasi request.
- Memverifikasi identitas pengguna.
- Mengakses database.
- Mengambil data eksternal.
- Mengelola eksekusi Agent.
- Menjalankan fungsi bisnis.
- Memproses persetujuan pengguna.
- Menyimpan perubahan.

Gemini hanya bertugas menentukan langkah yang dibutuhkan dan menghasilkan respons berdasarkan hasil tool execution.

Semua fungsi yang mengubah data harus dijalankan oleh backend dengan pemeriksaan hak akses dan validasi.

## 7.3 AI Agent Architecture

Agent menggunakan pendekatan tool-calling orchestration.

Komponen:
1. User Input Handler.
2. Context Retrieval.
3. Gemini Model.
4. Tool Registry.
5. Tool Executor.
6. Business Logic Validator.
7. Proposal Generator.
8. Approval Handler.
9. Database Persistence.

Backend harus mengendalikan jumlah iterasi tool-calling, durasi proses, dan jenis tool yang diizinkan.

**Mitigasi Batas Waktu Serverless (Vercel Functions Timeout):**
- **Weather Caching:** Tool `get_weather_forecast` memeriksa tabel `weather_snapshots` terlebih dahulu (masa berlaku cache 3–6 jam) sebelum memanggil API eksternal BMKG/NASA POWER secara langsung.
- **External API Timeout:** Setiap panggilan eksternal diberi batas waktu ketat (mis. 3–4 detik) dengan mekanisme fallback ke snapshot terakhir jika API lambat/gagal.
- **Bounded Execution & Streaming:** Membatasi iterasi tool-calling (maksimal 5–6 langkah per run) dan mendukung respons *streaming* (SSE) atau pola *async run status* (`GET /api/agent/runs/:id`) agar eksekusi multi-step tetap andal di lingkungan serverless.

## 7.4 Deployment Architecture

- Frontend di-deploy melalui Vercel.
- Backend API menggunakan Vercel Functions.
- Database menggunakan Supabase.
- Gemini API diakses dari backend.
- BMKG dan NASA POWER diakses dari backend.
- GitHub digunakan untuk version control dan integrasi deployment.

API key tidak boleh dikirimkan ke frontend.

---

# 8. Database Design

Database menggunakan PostgreSQL melalui Supabase.

## 8.1 Tables

### profiles
Menyimpan informasi pengguna.

- id (UUID, PK, FK ke auth.users)
- full_name
- phone
- created_at
- updated_at

### farms
Menyimpan informasi lahan.

- id (UUID, PK)
- user_id (UUID, FK)
- name
- location_name
- latitude
- longitude
- area_hectares
- created_at
- updated_at

### crop_cycles
Menyimpan periode budidaya.

- id (UUID, PK)
- farm_id (UUID, FK)
- variety
- planting_date
- current_growth_stage
- status
- created_at
- updated_at

### farm_tasks
Menyimpan jadwal kegiatan.

- id (UUID, PK)
- crop_cycle_id (UUID, FK)
- title
- description
- task_type
- scheduled_date
- estimated_cost
- actual_cost
- status
- created_at
- updated_at

### farm_budgets
Menyimpan anggaran periode budidaya.

- id (UUID, PK)
- crop_cycle_id (UUID, FK)
- total_budget
- currency
- created_at
- updated_at

### weather_snapshots
Menyimpan data cuaca yang digunakan.

- id (UUID, PK)
- farm_id (UUID, FK)
- source
- forecast_date
- temperature
- precipitation
- weather_condition
- fetched_at
- raw_data (JSONB)

### agent_runs
Menyimpan riwayat eksekusi Agent.

- id (UUID, PK)
- user_id (UUID, FK)
- farm_id (UUID, FK)
- crop_cycle_id (UUID, FK)
- user_prompt
- execution_status
- execution_summary
- started_at
- completed_at

### plan_proposals
Menyimpan usulan perubahan jadwal, rencana awal, dan alternatif kegiatan fase.

- id (UUID, PK)
- agent_run_id (UUID, FK)
- crop_cycle_id (UUID, FK)
- proposal_data (JSONB)
- explanation
- status
- expires_at
- created_at
- updated_at

Untuk saran fase, `proposal_data` memuat `proposalType: "phase_suggestion"`, `contextKey`, indeks alternatif, dan satu objek `task`. Setiap alternatif adalah baris proposal terpisah agar status persetujuan dapat dikelola sendiri. `contextKey` dihitung dari konteks budidaya untuk menghindari panggilan Gemini berulang.

### phase_suggestions
Menyimpan hasil Gemini per alternatif sebagai cache agar konteks yang sama tidak memanggil Gemini ulang.

- id (UUID, PK)
- crop_cycle_id (UUID, FK)
- farm_id (UUID, FK)
- growth_stage
- context_key (fingerprint konteks + indeks alternatif)
- suggestion_data (JSONB)
- status (pending, approved, rejected)
- proposal_id (UUID, FK ke `plan_proposals`)
- created_at
- decided_at

### approvals
Menyimpan keputusan pengguna.

- id (UUID, PK)
- proposal_id (UUID, FK)
- user_id (UUID, FK)
- decision
- notes
- decided_at

## 8.2 Database Relationships

- Satu user dapat memiliki banyak farms.
- Satu farm dapat memiliki banyak crop_cycles.
- Satu crop_cycle dapat memiliki banyak farm_tasks.
- Satu crop_cycle memiliki anggaran.
- Satu farm dapat memiliki banyak weather_snapshots.
- Satu agent_run dapat menghasilkan satu atau beberapa plan_proposals.
- Satu plan_proposal dapat memiliki keputusan approval.

## 8.3 Database Security

- Mengaktifkan Row Level Security.
- Memastikan kepemilikan data diverifikasi melalui relasi user.
- Tidak mempercayai user_id dari request frontend tanpa validasi.
- Service role key hanya boleh berada di backend.
- Perubahan jadwal dilakukan melalui backend.
- Approval dan update jadwal harus dilakukan secara konsisten, idealnya dalam satu transaksi database.

---

# 9. API Requirements

Contoh endpoint backend yang dibutuhkan:

## Authentication
- Menggunakan Supabase Auth SDK.

## Farm API
- GET `/api/farms`
- POST `/api/farms`
- GET `/api/farms/:id`
- PATCH `/api/farms/:id`
- DELETE `/api/farms/:id`

## Crop Cycle API
- GET `/api/crop-cycles`
- POST `/api/crop-cycles`
- PATCH `/api/crop-cycles/:id`

## Schedule API
- GET `/api/schedules`
- POST `/api/schedules`
- PATCH `/api/schedules/:id`
- DELETE `/api/schedules/:id`

## Weather API
- GET `/api/weather/:farmId`

## Budget API
- GET `/api/budgets/:cropCycleId`
- POST `/api/budgets`
- PATCH `/api/budgets/:id`

## Agent API
- POST `/api/agent/chat`
- GET `/api/agent/runs/:id`
- GET `/api/agent/proposals/:id`
- POST `/api/agent/proposals/:id/approve`
- POST `/api/agent/proposals/:id/reject`

Semua endpoint privat wajib memeriksa session dan kepemilikan resource.

---

# 10. Non-Functional Requirements

## Performance
- Halaman dashboard harus dapat dimuat dengan cepat pada koneksi internet yang wajar.
- API database harus menghindari query berulang yang tidak diperlukan.
- Proses Agent harus memiliki batas waktu dan jumlah iterasi.
- Data cuaca dapat menggunakan cache untuk mengurangi pemanggilan API berulang.

## Security
- HTTPS untuk seluruh komunikasi.
- Environment variables untuk API key.
- Supabase RLS untuk isolasi data.
- Validasi semua input pengguna.
- Validasi output dan argumen tool dari Gemini.
- Tidak mengizinkan Agent mengeksekusi SQL bebas.
- Tidak mengizinkan tool mengakses data lintas pengguna.

## Reliability
- Sistem menangani kegagalan API cuaca.
- Sistem menampilkan status ketika Gemini gagal memberikan respons.
- Perubahan database harus memiliki validasi.
- Kegagalan penyimpanan tidak boleh menampilkan status berhasil.
- Proses approval harus aman dari pengiriman berulang.

## Usability
- Bahasa antarmuka menggunakan Bahasa Indonesia.
- Istilah pertanian mudah dipahami.
- Rekomendasi harus menyertakan alasan.
- Pengguna dapat memahami data yang digunakan Agent.
- Tampilan harus nyaman digunakan melalui ponsel maupun desktop.

## Transparency
- Informasi sumber data cuaca ditampilkan.
- Waktu pembaruan data ditampilkan.
- Rekomendasi AI dibedakan dari data faktual.
- Ketidakpastian dan keterbatasan informasi dijelaskan.

---

# 11. Data Sources & Agronomic References

Agrovana membutuhkan dua kategori sumber data.

## 11.1 Weather Data

**BMKG**
- Prakiraan cuaca Indonesia.
- Digunakan untuk melihat kondisi cuaca mendatang.
- Data disimpan bersama informasi waktu pengambilan.

**NASA POWER**
- Data meteorologi dan iklim historis.
- Digunakan sebagai data pendukung analisis.
- Tidak diperlakukan sebagai prakiraan cuaca terkini.

**OpenStreetMap**
- Digunakan untuk informasi dan visualisasi lokasi.
- Tidak dianggap sebagai sumber data kondisi tanah.

## 11.2 Agricultural References

Sistem harus memiliki referensi budidaya padi yang dapat dipertanggungjawabkan.

Referensi dapat berasal dari:
- Kementerian Pertanian Republik Indonesia.
- Balai Penelitian Tanaman Padi atau lembaga penelitian pertanian terkait.
- FAO Crop Calendar.
- Publikasi ilmiah dan panduan budidaya padi yang relevan.

Setiap aturan yang digunakan untuk menyusun atau mengevaluasi jadwal harus memiliki sumber dan konteks penerapan.

---

# 12. AI Agent Safety & Validation

AI Agent tidak boleh menjadi satu-satunya sumber kebenaran dalam keputusan pertanian.

Ketentuan implementasi:

1. Perhitungan tanggal dan anggaran dilakukan oleh kode backend.
2. Rekomendasi agronomi harus mengacu pada referensi yang sudah ditentukan.
3. Gemini tidak boleh membuat data cuaca palsu ketika API gagal.
4. Usulan jadwal harus divalidasi sebelum ditampilkan.
5. Setiap perubahan harus membutuhkan approval.
6. Setiap tool hanya boleh melakukan fungsi yang telah ditentukan.
7. Sistem harus menyimpan hasil dan status eksekusi Agent.
8. Data yang tidak tersedia harus ditandai sebagai tidak diketahui.

**Prinsip utama:** Gemini bertindak sebagai orchestrator dan penjelas, sedangkan backend menjadi pihak yang memvalidasi dan menjalankan operasi.

---

# 13. MVP Development Priority

## P0 — Must Have

Fitur wajib agar produk dapat digunakan dan didemonstrasikan.

- Registrasi dan login.
- Manajemen lahan.
- Manajemen periode budidaya.
- Pembuatan jadwal kegiatan.
- Pencatatan anggaran.
- Integrasi data cuaca.
- Gemini Function Calling.
- Agent workflow.
- Evaluasi jadwal.
- Proposal perubahan.
- Approval dan rejection.
- Penyimpanan perubahan.
- Riwayat aktivitas Agent.

## P1 — Should Have

- Visualisasi kalender yang lebih lengkap.
- Riwayat data cuaca.
- Grafik anggaran.
- Multi-lahan.
- Export laporan.
- Riwayat perubahan jadwal yang lebih detail.

## P2 — Future Development

- Prediksi hasil panen.
- Deteksi penyakit melalui gambar.
- Integrasi sensor IoT.
- Analisis kondisi tanah.
- Rekomendasi penggunaan input pertanian yang lebih komprehensif.
- Integrasi harga komoditas.

---

# 14. Demo Scenario

Skenario ini dirancang untuk memperlihatkan kemampuan Agentic AI dalam presentasi kompetisi.

## Scenario: Adaptive Rice Farming Schedule

**Kondisi awal:**

Seorang petani memiliki lahan sawah dengan informasi:
- Luas lahan: 0,5 hektare.
- Varietas: sesuai data contoh yang dipilih.
- Anggaran: Rp5.000.000.
- Memiliki beberapa kegiatan budidaya yang sudah dijadwalkan.

**Situasi:**

Petani mendapatkan informasi bahwa cuaca mengalami perubahan dan ingin mengevaluasi kegiatan pertanian berikutnya.

**Instruksi kepada Agent:**

"Periksa jadwal kegiatan sawah saya. Kondisi cuaca beberapa hari ini berubah. Evaluasi kegiatan berikutnya dan sesuaikan dengan anggaran yang tersedia."

**Ekspektasi proses:**

1. Agent mengambil informasi lahan.
2. Agent mengambil jadwal kegiatan.
3. Agent mengambil prakiraan cuaca.
4. Agent mengevaluasi kegiatan yang berpotensi terdampak.
5. Agent memeriksa anggaran.
6. Agent menyusun proposal.
7. Sistem menampilkan perbandingan jadwal.
8. Petani menyetujui perubahan.
9. Sistem menyimpan perubahan.
10. Dashboard menampilkan jadwal terbaru.

**Hal yang harus terlihat saat demo:**

- Tool calls yang benar-benar dieksekusi.
- Data yang diambil dari database.
- Data cuaca dari API eksternal.
- Proses evaluasi dan validasi.
- Proposal yang dihasilkan.
- Persetujuan manusia.
- Perubahan database setelah approval.

Data simulasi boleh digunakan untuk membuat skenario demo, tetapi harus diberi label sebagai data simulasi dan tidak boleh ditampilkan sebagai kondisi nyata petani.

---

# 15. Testing Strategy

## Functional Testing

- Registrasi dan login.
- CRUD lahan.
- CRUD periode budidaya.
- CRUD jadwal.
- Pencatatan anggaran.
- Pengambilan data cuaca.
- Eksekusi tools.
- Pembuatan proposal.
- Approval dan rejection.

## Agent Testing

Uji beberapa jenis instruksi:

1. Evaluasi jadwal akibat perubahan cuaca.
2. Evaluasi jadwal berdasarkan anggaran.
3. Evaluasi jadwal dengan informasi yang tidak lengkap.
4. Permintaan yang tidak berkaitan dengan pengelolaan pertanian.
5. Permintaan perubahan jadwal yang tidak valid.
6. Permintaan yang membutuhkan persetujuan pengguna.

## Security Testing

- Mencoba mengakses lahan milik pengguna lain.
- Mencoba mengirimkan parameter tidak valid.
- Mencoba memanggil approval tanpa autentikasi.
- Mencoba menyimpan proposal yang belum disetujui.
- Mencoba mengirim approval berulang.

## Failure Testing

- Gemini API tidak tersedia.
- BMKG API gagal.
- Data cuaca kosong.
- Database tidak dapat diakses.
- Pengguna menolak proposal.
- Proses penyimpanan gagal.

---

# 16. Development Roadmap

Urutan pengerjaan yang disarankan:

### Phase 1 — Foundation
- Setup repository.
- Setup React dan TypeScript.
- Setup Supabase.
- Membuat database schema.
- Authentication.
- Farm management.

### Phase 2 — Farming Management
- Crop cycle.
- Schedule management.
- Budget management.
- Dashboard.
- Kalender kegiatan.

### Phase 3 — External Integration
- Integrasi BMKG.
- Integrasi NASA POWER jika diperlukan.
- Penyimpanan weather snapshot.
- Penanganan kegagalan API.

### Phase 4 — AI Agent
- Integrasi Gemini API.
- Membuat tool registry.
- Implementasi Function Calling.
- Implementasi task orchestration.
- Schedule evaluation.
- Budget validation.
- Proposal generation.

### Phase 5 — Human-in-the-Loop
- Approval interface.
- Rejection interface.
- Schedule comparison.
- Database update.
- Activity history.

### Phase 6 — Finalization
- Pengujian keseluruhan.
- Perbaikan bug.
- Deployment.
- Pengujian live.
- Dokumentasi teknis.
- Persiapan video demo dan presentasi.

---

# 17. Risks & Mitigation

| Risiko | Mitigasi |
|---|---|
| Gemini menghasilkan rekomendasi keliru | Validasi menggunakan aturan backend dan referensi pertanian |
| API cuaca gagal | Cache, fallback, dan informasi keterbatasan |
| Data pertanian tidak lengkap | Form input dan validasi data |
| Agent terlalu lama | Batasi iterasi dan waktu eksekusi |
| Biaya API meningkat | Batasi penggunaan token dan cache hasil |
| Perubahan jadwal tidak konsisten | Approval dan transaksi database |
| Scope terlalu luas | Prioritaskan P0 |
| Data demo tidak realistis | Gunakan skenario yang masuk akal dan label simulasi |

---

# 18. Product Acceptance Criteria

Agrovana dinyatakan memenuhi MVP apabila:

1. Pengguna dapat membuat akun dan mengelola lahan.
2. Pengguna dapat membuat periode budidaya.
3. Pengguna dapat menyusun jadwal kegiatan.
4. Pengguna dapat memasukkan anggaran.
5. Sistem dapat mengambil data cuaca.
6. Agent dapat memahami instruksi pengguna.
7. Agent dapat menentukan dan menjalankan beberapa tools.
8. Agent dapat menggabungkan informasi lahan, jadwal, cuaca, dan anggaran.
9. Agent dapat menghasilkan proposal perubahan jadwal.
10. Sistem dapat menampilkan alasan dan perbandingan perubahan.
11. Pengguna dapat menyetujui atau menolak proposal.
12. Database hanya diperbarui setelah persetujuan.
13. Sistem menyimpan riwayat eksekusi dan keputusan.
14. Aplikasi dapat diakses melalui deployment publik.
15. Demo dapat memperlihatkan keseluruhan workflow tanpa bergantung pada respons yang sudah disiapkan sebelumnya.

---

# 19. Product Differentiation

Agrovana tidak diposisikan sebagai aplikasi prakiraan cuaca, kalender tanam statis, atau chatbot pertanian biasa.

Perbedaan utama Agrovana terletak pada kemampuannya menghubungkan beberapa informasi untuk membantu menyelesaikan satu tugas operasional:

**Weather Information → Schedule Evaluation → Budget Validation → Plan Proposal → Human Approval → Database Update**

## 19.1 Perbandingan dengan Solusi Eksisting

| Aspek | Agrovana | Kalender Tanam (mis. KATAM Terpadu Kementan) | Aplikasi Cuaca (mis. Info BMKG) | Chatbot AI Umum (ChatGPT / Gemini Standar) |
|---|---|---|---|---|
| **Basis Rekomendasi** | Data lahan pengguna + prakiraan cuaca + fase tumbuh + anggaran | Data iklim makro per kecamatan (statis musiman) | Prakiraan cuaca umum per wilayah | Pengetahuan teks generik |
| **Penjadwalan Adaptif** | Ya, mengevaluasi ulang kegiatan terdampak secara dinamis | Terbatas pada pedoman awal musim tanam | Tidak ada manajemen jadwal tanam | Hanya saran teks, tidak terhubung ke jadwal |
| **Validasi Anggaran** | Ya, menghitung dampak biaya terhadap sisa anggaran | Tidak mencakup anggaran pribadi petani | Tidak ada | Tidak terhubung ke data anggaran |
| **Eksekusi Aksi (Tool Calling)** | Ya, membaca & menulis ke database melalui validasi backend | Tidak ada | Tidak ada | Tidak ada akses ke database lahan pengguna |
| **Kendali Manusia (HITL)** | Wajib *approval gate* & perbandingan jadwal sebelum simpan | Tidak relevan (informasi satu arah) | Tidak relevan | Tidak ada alur persetujuan terstruktur |

Dengan pendekatan tersebut, AI tidak hanya memberikan informasi, tetapi membantu menjalankan proses pengambilan keputusan yang dapat ditinjau dan dikendalikan oleh manusia.

---

# 20. Final Product Definition

Agrovana adalah AI Agent untuk pengelolaan jadwal budidaya padi yang membantu petani mengevaluasi dan menyesuaikan kegiatan pertanian berdasarkan informasi cuaca, fase pertumbuhan, dan anggaran.

Melalui integrasi Gemini Function Calling, Supabase PostgreSQL, dan data cuaca eksternal, Agrovana mampu menjalankan workflow yang melibatkan pengambilan data, evaluasi, penyusunan proposal, dan pembaruan jadwal setelah mendapatkan persetujuan petani.

**Core Value Proposition:**

"Agrovana helps rice farmers adapt their farming schedules through intelligent planning, real-world data, and human-controlled AI decisions."

**Prinsip produk:**

AI membantu menganalisis dan mengusulkan. Petani tetap memegang kendali atas keputusan akhir.

---

# 21. Competition Compliance Checklist (Tech League GDGoC IPB 2026)

Ringkasan syarat administratif & teknis yang wajib dipenuhi sebelum tenggat pengumpulan **Preliminary (6 Januari 2027, 23.59 WIB)**:

- **Repositori Publik (GitHub/GitLab):** Wajib memuat `README.md` dengan 9 komponen wajib: (1) *project header*, (2) *key features*, (3) *tech stack*, (4) *system prerequisites*, (5) *environment variables*, (6) *getting started*, (7) *usage example*, (8) *demo credentials*, dan (9) *license & acknowledgments*.
- **Live Deployment:** Aktif minimal hingga **19 Januari 2027 (23.59 WIB)**, dapat diakses juri dengan *demo credentials* yang tersedia.
- **Video Demonstrasi:** Durasi ketat **90 detik – 3 menit**, resolusi minimal **720p**, rekaman layar **one-take berkelanjutan** (tanpa potongan menyembunyikan error), menampilkan alur *end-to-end*, eksekusi tool calling nyata, dan *human-in-the-loop*.
- **Poster Karya:** Orientasi potret **4:5 (1080 × 1350 px)**, JPG/PNG maks 5 MB, wajib memuat **QR Code** menuju preview karya yang dapat diakses **tanpa login**.
- **Proposal Teknis:** PDF maks 10 MB, format Times New Roman 12/14, spasi 1,5, margin 4-3-3-3 cm, maks 10 halaman isi (+ cover template resmi, maks 1 hal daftar pustaka IEEE, maks 5 hal lampiran berisi 3–6 tangkapan layar aplikasi berjalan).
- **Orisinalitas & Deklarasi AI:** Melampirkan Surat Pernyataan Orisinalitas (PDF maks 2 MB) dan mendeklarasikan pemanfaatan AI bantu serta sumber data/pustaka pihak ketiga (BPS, BMKG, NASA POWER, Kementan/FAO).
