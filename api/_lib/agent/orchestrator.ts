import { GoogleGenAI, type Content, type Part } from '@google/genai';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  CropCycle,
  Farm,
  FarmTask,
  PlanProposal,
  ToolCallLog,
} from '../../../src/types/agrovana.js';
import { AgentToolExecutor, type AgentExecutionContext } from './executor.js';
import { AGROVANA_TOOL_DECLARATIONS } from './tools.js';

const MAX_ITERATIONS = 6;

const SYSTEM_INSTRUCTION = `Anda adalah Agrovana AI Assistant, asisten manajemen budidaya padi adaptif untuk petani Indonesia.
Tugas Anda:
1. Memahami instruksi petani dan mengambil data faktual menggunakan tools yang tersedia.
2. Untuk evaluasi jadwal biasa, periksa data lahan (get_farm_data), siklus budidaya (get_crop_cycle), dan prakiraan cuaca (get_weather_forecast).
3. Jika petani meminta dibuatkan jadwal lengkap dari awal sampai panen dengan anggaran tertentu (misal "anggaran 5 juta buatkan jadwal dari awal sampai akhir"), atau belum ada kegiatan di siklus budidaya, gunakan tool generate_initial_plan dengan totalBudget sesuai permintaan petani.
4. Untuk prompt yang diawali [PHASE_SUGGESTIONS], gunakan data get_farm_data, get_crop_cycle, dan check_budget lalu panggil generate_phase_suggestions tepat satu kali. Buat empat kegiatan yang benar-benar berbeda untuk fase yang diminta. Sesuaikan estimasi biaya dengan luas lahan dan pertimbangkan kondisi tanaman, catatan tanah, serta sisa anggaran. Jadwal harus sesuai tanggal tanam dan fase. Rujuk prinsip panduan Kementan: [persemaian padi](https://repository.pertanian.go.id/server/api/core/bitstreams/66d729ac-1386-437e-b472-bc64d8a81084/content), [budidaya SRI](https://ppid.pertanian.go.id/doc/64/panduan-teknologi-budidaya-padi-sri.pdf), dan [pemupukan sesuai kondisi](https://sulbar.brmp.pertanian.go.id/berita/pendampingan-teknis-pemupukan-padi-brmp-kawal-tahap-krusial-budidaya). Jangan mengarang diagnosis atau memberi dosis pupuk/pestisida tanpa data/rekomendasi setempat.
5. Jika sudah ada jadwal kegiatan, panggil get_farm_schedule, evaluate_schedule, dan check_budget; lalu jika ada kegiatan terdampak, panggil validate_plan dan generate_plan_proposal.
6. JANGAN PERNAH mengarang data cuaca, dosis pupuk/pestisida, atau mengklaim jadwal sudah disimpan permanen.
7. Jelaskan rekomendasi dalam Bahasa Indonesia yang jelas, ringkas, dan mudah dipahami petani, serta minta petani meninjau dan menyetujui usulan pada panel Proposal Comparison.`;

export interface RunAgentInput {
  userId: string;
  isDemo: boolean;
  prompt: string;
  farmId?: string;
  cropCycleId?: string;
  adminClient: SupabaseClient | null;
  demoState?: {
    farms: Farm[];
    cycles: CropCycle[];
    tasks: FarmTask[];
    totalBudget: number;
  };
}

export interface RunAgentOutput {
  runId: string;
  status: 'completed' | 'failed';
  mode: 'gemini' | 'deterministic_fallback';
  reply: string;
  toolLogs: ToolCallLog[];
  proposal: PlanProposal | null;
  proposals: PlanProposal[];
  warning?: string;
}

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY || '';
  return Boolean(key && !key.includes('your-gemini-api-key'));
}

function extractBudgetFromPrompt(prompt: string): number | null {
  const jutaMatch = prompt.match(/(\d+(?:[.,]\d+)?)\s*(?:juta|jt)\b/i);
  if (jutaMatch) {
    const val = Number(jutaMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0) return Math.round(val * 1_000_000);
  }
  const rpMatch = prompt.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{6,9})/i);
  if (rpMatch) {
    const clean = Number(rpMatch[1].replace(/[.,]/g, ''));
    if (Number.isFinite(clean) && clean >= 100_000) return clean;
  }
  return null;
}

async function runDeterministicFallback(
  executor: AgentToolExecutor,
  input: RunAgentInput
): Promise<{ reply: string; proposalCreated: boolean }> {
  const farmsRes = await executor.execute('get_farm_data', {
    ...(input.farmId ? { farmId: input.farmId } : {}),
  });
  const farms = (farmsRes.farms as Farm[]) || [];
  const targetFarm = farms[0];
  if (!targetFarm) {
    return {
      reply:
        'Belum ada data lahan yang terdaftar. Silakan tambahkan lahan terlebih dahulu pada menu Manajemen Lahan.',
      proposalCreated: false,
    };
  }

  await executor.execute('get_weather_forecast', { farmId: targetFarm.id });

  const cyclesRes = await executor.execute('get_crop_cycle', {
    farmId: targetFarm.id,
    ...(input.cropCycleId ? { cropCycleId: input.cropCycleId } : {}),
  });
  const cycles = (cyclesRes.cropCycles as CropCycle[]) || [];
  const targetCycle = cycles[0];

  const promptBudget = extractBudgetFromPrompt(input.prompt);
  const asksInitialPlan =
    /buat(kan)?\s+(semua\s+)?jadwal|dari\s+awal|rencana\s+awal/i.test(input.prompt) ||
    !targetCycle;

  if (asksInitialPlan) {
    const budgetToUse = promptBudget ?? input.demoState?.totalBudget ?? 5_000_000;
    const initRes = await executor.execute('generate_initial_plan', {
      farmId: targetFarm.id,
      totalBudget: budgetToUse,
      variety: targetCycle?.variety || 'Inpari 32 HDB',
      plantingDate:
        targetCycle?.planting_date || new Date().toISOString().slice(0, 10),
      explanation: `Rencana budidaya padi lengkap dari Persiapan Lahan hingga Panen untuk ${targetFarm.name} dengan batas anggaran Rp ${budgetToUse.toLocaleString('id-ID')} (menyisakan 10% cadangan adaptasi).`,
    });
    const created = Boolean(initRes.created);
    return {
      reply: created
        ? `Saya telah menyusun rencana jadwal budidaya lengkap (7 tahapan dari Persiapan Lahan sampai Panen) untuk ${targetFarm.name} sesuai anggaran Rp ${budgetToUse.toLocaleString('id-ID')}. Silakan tinjau dan klik "Setujui & Simpan Jadwal" pada panel Proposal Comparison agar seluruh jadwal dan anggaran otomatis tersimpan.`
        : 'Gagal menyusun rencana budidaya awal.',
      proposalCreated: created,
    };
  }

  const schedRes = await executor.execute('get_farm_schedule', {
    cropCycleId: targetCycle.id,
  });
  if ((schedRes.totalTasks as number) === 0 && promptBudget) {
    const initRes = await executor.execute('generate_initial_plan', {
      farmId: targetFarm.id,
      totalBudget: promptBudget,
      variety: targetCycle.variety,
      plantingDate: targetCycle.planting_date,
      explanation: `Rencana budidaya padi lengkap untuk ${targetFarm.name} (${targetCycle.variety}) dengan anggaran Rp ${promptBudget.toLocaleString('id-ID')}.`,
    });
    const created = Boolean(initRes.created);
    return {
      reply: created
        ? `Saya telah menyusun jadwal budidaya lengkap untuk ${targetFarm.name} sesuai anggaran Rp ${promptBudget.toLocaleString('id-ID')}. Silakan tinjau dan setujui pada panel Proposal Comparison.`
        : 'Gagal menyusun jadwal awal.',
      proposalCreated: created,
    };
  }

  const evalRes = await executor.execute('evaluate_schedule', {
    cropCycleId: targetCycle.id,
    farmId: targetFarm.id,
  });
  const budgetRes = await executor.execute('check_budget', {
    cropCycleId: targetCycle.id,
  });

  const evaluations =
    (evalRes.evaluations as Array<{
      taskId: string;
      recommendedAction: string;
      suggestedDate: string;
      suggestedCost: number;
      impactSummary: string;
    }>) || [];

  const changes = evaluations
    .filter((e) => e.recommendedAction === 'delay' || e.recommendedAction === 'adjust_cost')
    .map((e) => ({
      taskId: e.taskId,
      newDate: e.suggestedDate,
      newCost: e.suggestedCost,
      reason: e.impactSummary,
    }));

  let proposalCreated = false;
  if (changes.length > 0) {
    const valRes = await executor.execute('validate_plan', {
      cropCycleId: targetCycle.id,
      changes,
    });
    if (valRes.valid) {
      const propRes = await executor.execute('generate_plan_proposal', {
        cropCycleId: targetCycle.id,
        explanation: `Berdasarkan evaluasi cuaca dan anggaran untuk ${targetFarm.name} (${targetCycle.variety}), terdapat ${changes.length} kegiatan yang disarankan untuk disesuaikan agar terhindar dari risiko hujan dan tetap dalam batas anggaran.`,
        changes,
      });
      proposalCreated = Boolean(propRes.created);
    }
  }

  const remaining = Number(budgetRes.remainingBudget ?? 0).toLocaleString('id-ID');
  const reply = proposalCreated
    ? `Saya telah mengevaluasi jadwal budidaya ${targetCycle.variety} di ${targetFarm.name} bersama data cuaca dan sisa anggaran (Rp ${remaining}). Ditemukan ${changes.length} kegiatan yang perlu disesuaikan. Silakan tinjau dan setujui usulan pada panel Proposal Comparison sebelum disimpan.`
    : `Saya telah memeriksa jadwal budidaya ${targetCycle.variety} di ${targetFarm.name}, prakiraan cuaca terkini, serta sisa anggaran (Rp ${remaining}). Saat ini seluruh kegiatan yang terjadwal masih aman dan sesuai anggaran.`;

  return { reply, proposalCreated };
}

export async function runAgrovanaAgent(
  input: RunAgentInput
): Promise<RunAgentOutput> {
  let runId = `run-${Date.now()}`;

  if (!input.isDemo && input.adminClient) {
    const { data, error } = await input.adminClient
      .from('agent_runs')
      .insert({
        user_id: input.userId,
        farm_id: input.farmId || null,
        crop_cycle_id: input.cropCycleId || null,
        user_prompt: input.prompt,
        execution_status: 'running',
      })
      .select('id')
      .single();
    if (!error && data?.id) {
      runId = data.id;
    }
  }

  const ctx: AgentExecutionContext = {
    userId: input.userId,
    isDemo: input.isDemo,
    agentRunId: runId,
    adminClient: input.adminClient,
    demoState: input.demoState,
    toolLogs: [],
  };

  const executor = new AgentToolExecutor(ctx);

  let mode: 'gemini' | 'deterministic_fallback' = 'gemini';
  let reply = '';
  let warning: string | undefined;
  let status: 'completed' | 'failed' = 'completed';
  const isPhaseSuggestionPrompt = input.prompt.startsWith('[PHASE_SUGGESTIONS]');

  try {
    if (isPhaseSuggestionPrompt) {
      const growthStage = input.prompt.match(/growthStage=([a-z_]+)/)?.[1] || '';
      if (!growthStage || !input.cropCycleId) throw new Error('Fase atau siklus budidaya untuk saran tidak ditemukan.');
      const cacheResult = await executor.execute('get_cached_phase_suggestions', {
        cropCycleId: input.cropCycleId,
        growthStage,
      });
      if (cacheResult.error) throw new Error(String(cacheResult.error));
      if (cacheResult.cached) {
        reply = 'Saya menemukan alternatif kegiatan fase ini yang sudah tersimpan. Silakan tinjau tiap proposal dan setujui atau buang sesuai kebutuhan.';
      } else if (!isGeminiConfigured()) {
        throw new Error('GEMINI_API_KEY belum dikonfigurasi; saran fase tidak dibuat.');
      }
    }
    if (!reply && isGeminiConfigured()) {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';

      const contextHint = [
        input.farmId ? `farmId aktif: ${input.farmId}` : null,
        input.cropCycleId ? `cropCycleId aktif: ${input.cropCycleId}` : null,
      ]
        .filter(Boolean)
        .join(', ');

      const contents: Content[] = [
        {
          role: 'user',
          parts: [
            {
              text: contextHint
                ? `${input.prompt}\n\n[Konteks: ${contextHint}]`
                : input.prompt,
            },
          ],
        },
      ];

      for (let step = 0; step < MAX_ITERATIONS; step++) {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            tools: [{ functionDeclarations: AGROVANA_TOOL_DECLARATIONS }],
            temperature: 0.2,
          },
        });

        const modelContent = response.candidates?.[0]?.content;
        if (modelContent) {
          contents.push(modelContent);
        }

        const calls = response.functionCalls;
        if (!calls || calls.length === 0) {
          reply =
            response.text?.trim() ||
            'Evaluasi selesai dijalankan. Silakan periksa ringkasan eksekusi tool dan panel Proposal Comparison.';
          break;
        }

        const responseParts: Part[] = [];
        for (const call of calls) {
          const toolName = call.name || '';
          const args = (call.args as Record<string, unknown>) || {};
          const result = await executor.execute(toolName, args);
          responseParts.push({
            functionResponse: {
              name: toolName,
              response: result,
            },
          });
        }

        contents.push({
          role: 'user',
          parts: responseParts,
        });

        if (step === MAX_ITERATIONS - 1 && !reply) {
          reply =
            'Proses evaluasi mencapai batas iterasi maksimum. Silakan tinjau hasil eksekusi tool dan usulan jadwal yang tersedia.';
        }
      }
      if (isPhaseSuggestionPrompt && !(ctx.latestProposals || []).some((proposal) => proposal.proposalType === 'phase_suggestion')) {
        throw new Error('Gemini belum mengembalikan empat alternatif melalui tool generate_phase_suggestions. Coba lagi.');
      }
    } else if (!reply) {
      mode = 'deterministic_fallback';
      warning =
        'GEMINI_API_KEY belum dikonfigurasi; menjalankan orkestrasi deterministik berbasis aturan agronomi.';
      const fallback = await runDeterministicFallback(executor, input);
      reply = fallback.reply;
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Gemini API error';
    if (isPhaseSuggestionPrompt) {
      status = 'failed';
      warning = `Pembuatan saran Gemini gagal: ${errMsg}`;
      reply = warning;
    } else {
      // Preserve the deterministic fallback for the existing assistant workflow.
      mode = 'deterministic_fallback';
      warning = `Gemini API tidak merespons (${errMsg}); menggunakan alur evaluasi deterministik.`;
      try {
        const fallback = await runDeterministicFallback(executor, input);
        reply = fallback.reply;
      } catch (fallbackErr) {
        status = 'failed';
        reply = fallbackErr instanceof Error
          ? `Gagal menjalankan evaluasi: ${fallbackErr.message}`
          : 'Gagal menjalankan evaluasi AI Agent.';
      }
    }
  }

  if (!input.isDemo && input.adminClient) {
    await input.adminClient
      .from('agent_runs')
      .update({
        execution_status: status,
        execution_summary: {
          mode,
          reply,
          warning,
          toolLogs: ctx.toolLogs,
          proposalId: ctx.latestProposal?.id || null,
          proposalIds: (ctx.latestProposals || []).map((proposal) => proposal.id),
        },
        completed_at: new Date().toISOString(),
      })
      .eq('id', runId);
  }

  return {
    runId,
    status,
    mode,
    reply,
    toolLogs: ctx.toolLogs,
    proposal: ctx.latestProposal || null,
    proposals: ctx.latestProposals || [],
    warning,
  };
}
