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
2. Selalu mulai dengan memeriksa data lahan (get_farm_data), siklus budidaya (get_crop_cycle), jadwal kegiatan (get_farm_schedule), dan prakiraan cuaca (get_weather_forecast).
3. Jalankan evaluate_schedule dan check_budget untuk menilai dampak cuaca serta anggaran secara akurat.
4. Jika ada kegiatan yang terdampak dan perlu dijadwalkan ulang atau disesuaikan biayanya, jalankan validate_plan lalu generate_plan_proposal.
5. JANGAN PERNAH mengarang data cuaca, dosis pupuk/pestisida, atau mengklaim jadwal sudah disimpan permanen.
6. Jelaskan rekomendasi dalam Bahasa Indonesia yang jelas, ringkas, dan mudah dipahami petani, serta minta petani meninjau dan menyetujui usulan pada panel Proposal Comparison.`;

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
  warning?: string;
}

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY || '';
  return Boolean(key && !key.includes('your-gemini-api-key'));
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
        'Belum ada data lahan yang terdaftar. Silakan tambahkan lahan terlebih dahulu pada menu Lahan.',
      proposalCreated: false,
    };
  }

  const cyclesRes = await executor.execute('get_crop_cycle', {
    farmId: targetFarm.id,
    ...(input.cropCycleId ? { cropCycleId: input.cropCycleId } : {}),
  });
  const cycles = (cyclesRes.cropCycles as CropCycle[]) || [];
  const targetCycle = cycles[0];
  if (!targetCycle) {
    return {
      reply: `Lahan ${targetFarm.name} belum memiliki siklus budidaya aktif. Silakan buat siklus budidaya terlebih dahulu.`,
      proposalCreated: false,
    };
  }

  await executor.execute('get_farm_schedule', { cropCycleId: targetCycle.id });
  await executor.execute('get_weather_forecast', { farmId: targetFarm.id });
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

  try {
    if (isGeminiConfigured()) {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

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
    } else {
      mode = 'deterministic_fallback';
      warning =
        'GEMINI_API_KEY belum dikonfigurasi; menjalankan orkestrasi deterministik berbasis aturan agronomi.';
      const fallback = await runDeterministicFallback(executor, input);
      reply = fallback.reply;
    }
  } catch (err) {
    // Graceful fallback if Gemini API errors or times out
    mode = 'deterministic_fallback';
    const errMsg = err instanceof Error ? err.message : 'Gemini API error';
    warning = `Gemini API tidak merespons (${errMsg}); menggunakan alur evaluasi deterministik.`;
    try {
      const fallback = await runDeterministicFallback(executor, input);
      reply = fallback.reply;
    } catch (fallbackErr) {
      status = 'failed';
      reply =
        fallbackErr instanceof Error
          ? `Gagal menjalankan evaluasi: ${fallbackErr.message}`
          : 'Gagal menjalankan evaluasi AI Agent.';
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
    warning,
  };
}
