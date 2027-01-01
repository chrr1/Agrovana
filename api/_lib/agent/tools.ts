import { Type, type FunctionDeclaration } from '@google/genai';

export const AGROVANA_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'generate_phase_suggestions',
    description: 'Menyimpan empat alternatif kegiatan untuk fase budidaya tertentu sebagai empat plan_proposals pending. Panggil hanya untuk permintaan saran kegiatan per fase; setiap alternatif harus berbeda dan tetap menunggu persetujuan petani.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropCycleId: { type: Type.STRING, description: 'ID siklus budidaya yang dipilih petani.' },
        growthStage: { type: Type.STRING, description: 'Fase: persiapan_lahan, persemaian, penanaman, vegetatif, reproduktif, pematangan, atau panen.' },
        suggestions: {
          type: Type.ARRAY,
          description: 'Empat alternatif kegiatan yang berbeda, estimasi total biaya untuk luas lahan, tanggal, alasan, dan asumsi.',
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              scheduled_date: { type: Type.STRING, description: 'Format YYYY-MM-DD.' },
              estimated_cost: { type: Type.NUMBER, description: 'Estimasi biaya total dalam Rupiah untuk luas lahan pengguna.' },
              reasoning: { type: Type.STRING, description: 'Alasan yang mengacu pada kondisi tanaman, kondisi lahan, luas lahan, fase, dan asumsi.' },
            },
            required: ['title', 'description', 'scheduled_date', 'estimated_cost', 'reasoning'],
          },
        },
      },
      required: ['cropCycleId', 'growthStage', 'suggestions'],
    },
  },
  {
    name: 'get_farm_data',
    description:
      'Mengambil informasi lahan pertanian milik petani (nama, lokasi, koordinat, luas ha, catatan tanah).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        farmId: {
          type: Type.STRING,
          description: 'ID lahan spesifik (opsional). Kosongkan untuk mengambil semua lahan milik pengguna.',
        },
      },
    },
  },
  {
    name: 'get_crop_cycle',
    description:
      'Mengambil data periode/siklus budidaya padi aktif (varietas, tanggal tanam, fase pertumbuhan, catatan tanaman).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        farmId: {
          type: Type.STRING,
          description: 'ID lahan terkait.',
        },
        cropCycleId: {
          type: Type.STRING,
          description: 'ID siklus budidaya spesifik (opsional).',
        },
      },
    },
  },
  {
    name: 'get_farm_schedule',
    description:
      'Mengambil daftar jadwal kegiatan budidaya padi beserta tanggal, jenis kegiatan, estimasi biaya, dan statusnya.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropCycleId: {
          type: Type.STRING,
          description: 'ID siklus budidaya.',
        },
      },
      required: ['cropCycleId'],
    },
  },
  {
    name: 'get_weather_forecast',
    description:
      'Mengambil prakiraan cuaca terbaru dari BMKG atau data pendukung NASA POWER (dengan cache) untuk lokasi lahan.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        farmId: {
          type: Type.STRING,
          description: 'ID lahan yang ingin dicek cuacanya.',
        },
      },
      required: ['farmId'],
    },
  },
  {
    name: 'evaluate_schedule',
    description:
      'Mengevaluasi jadwal kegiatan terhadap prakiraan cuaca menggunakan aturan agronomi Kementan RI/BB Padi/FAO untuk mengidentifikasi kegiatan berisiko.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropCycleId: {
          type: Type.STRING,
          description: 'ID siklus budidaya yang dievaluasi.',
        },
        farmId: {
          type: Type.STRING,
          description: 'ID lahan untuk pencocokan cuaca.',
        },
      },
      required: ['cropCycleId', 'farmId'],
    },
  },
  {
    name: 'check_budget',
    description:
      'Memeriksa total anggaran operasional, biaya aktual yang sudah keluar, komitmen kegiatan pending, dan sisa anggaran.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropCycleId: {
          type: Type.STRING,
          description: 'ID siklus budidaya.',
        },
      },
      required: ['cropCycleId'],
    },
  },
  {
    name: 'validate_plan',
    description:
      'Memvalidasi kelayakan usulan perubahan jadwal (validitas tanggal, fase pertumbuhan, dan kepatuhan batas anggaran).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropCycleId: {
          type: Type.STRING,
          description: 'ID siklus budidaya.',
        },
        changes: {
          type: Type.ARRAY,
          description: 'Daftar usulan perubahan jadwal/biaya kegiatan.',
          items: {
            type: Type.OBJECT,
            properties: {
              taskId: { type: Type.STRING },
              newDate: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
              newCost: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
            required: ['taskId', 'newDate', 'newCost', 'reason'],
          },
        },
      },
      required: ['cropCycleId', 'changes'],
    },
  },
  {
    name: 'generate_plan_proposal',
    description:
      'Menyusun dan menyimpan usulan perubahan jadwal berstatus pending untuk ditinjau dan disetujui petani (Human-in-the-Loop).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        cropCycleId: {
          type: Type.STRING,
          description: 'ID siklus budidaya.',
        },
        explanation: {
          type: Type.STRING,
          description: 'Ringkasan penjelasan alasan perubahan jadwal untuk petani dalam Bahasa Indonesia.',
        },
        changes: {
          type: Type.ARRAY,
          description: 'Daftar perubahan kegiatan yang diusulkan.',
          items: {
            type: Type.OBJECT,
            properties: {
              taskId: { type: Type.STRING },
              newDate: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
              newCost: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
            required: ['taskId', 'newDate', 'newCost', 'reason'],
          },
        },
      },
      required: ['cropCycleId', 'explanation', 'changes'],
    },
  },
  {
    name: 'generate_initial_plan',
    description:
      'Menyusun rencana budidaya padi lengkap dari Persiapan Lahan sampai Panen beserta alokasi anggaran awal (berstatus pending approval) ketika petani meminta dibuatkan jadwal penuh dengan anggaran tertentu atau belum memiliki jadwal kegiatan.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        farmId: {
          type: Type.STRING,
          description: 'ID lahan pertanian target.',
        },
        totalBudget: {
          type: Type.NUMBER,
          description: 'Total anggaran operasional dalam Rupiah (misal 5000000 untuk Rp 5.000.000).',
        },
        variety: {
          type: Type.STRING,
          description: 'Varietas padi (opsional, default Inpari 32 HDB).',
        },
        plantingDate: {
          type: Type.STRING,
          description: 'Tanggal tanam format YYYY-MM-DD (opsional, default tanggal hari ini atau siklus aktif).',
        },
        explanation: {
          type: Type.STRING,
          description: 'Penjelasan ringkas penyusunan jadwal dan pembagian anggaran dalam Bahasa Indonesia.',
        },
      },
      required: ['farmId', 'totalBudget', 'explanation'],
    },
  },
  {
    name: 'save_schedule',
    description:
      'Menyimpan perubahan jadwal ke database. HANYA dapat dijalankan setelah usulan berstatus approved oleh petani melalui gerbang persetujuan.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        proposalId: {
          type: Type.STRING,
          description: 'ID proposal yang telah disetujui petani.',
        },
      },
      required: ['proposalId'],
    },
  },
];
