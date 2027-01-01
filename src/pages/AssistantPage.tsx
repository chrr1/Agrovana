import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Bot,
  Send,
  CheckCircle2,
  XCircle,
  Wrench,
  ArrowRight,
  ShieldAlert,
  Loader2,
} from 'lucide-react';
import type { PlanProposal, ToolCallLog } from '../types/agrovana';
import type { EditedProposalChange } from '../lib/api';
import { formatRupiah } from '../data/mockData';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

interface AssistantPageProps {
  isDemo: boolean;
  activeFarmName?: string;
  toolLogs: ToolCallLog[];
  proposal: PlanProposal | null;
  onRunAgentPrompt: (prompt: string) => Promise<string>;
  onApproveProposal: (
    notes: string,
    editedChanges?: EditedProposalChange[]
  ) => Promise<void> | void;
  onRejectProposal: (notes: string) => Promise<void> | void;
}

export function AssistantPage({
  isDemo,
  activeFarmName,
  toolLogs,
  proposal,
  onRunAgentPrompt,
  onApproveProposal,
  onRejectProposal,
}: AssistantPageProps) {
  const [prompt, setPrompt] = useState('');
  const [approvalNotes, setApprovalNotes] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [decisionLoading, setDecisionLoading] = useState<'approve' | 'reject' | null>(null);
  const [editedMap, setEditedMap] = useState<
    Record<string, { newDate: string; newCost: number }>
  >({});
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!proposal) {
      setEditedMap({});
      return;
    }
    const initial: Record<string, { newDate: string; newCost: number }> = {};
    for (const item of proposal.changes) {
      initial[item.taskId] = { newDate: item.newDate, newCost: item.newCost };
    }
    setEditedMap(initial);
  }, [proposal?.id]);
  const storageKey = `agrovana_chat_${isDemo ? 'demo' : activeFarmName || 'user'}`;
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }

    return isDemo
      ? [
          {
            id: 'm-1',
            role: 'user',
            text: 'Periksa jadwal kegiatan sawah saya. Kondisi cuaca beberapa hari ini berubah hujan. Evaluasi kegiatan berikutnya dan sesuaikan dengan anggaran yang tersedia.',
            timestamp: '11:44 WIB',
          },
          {
            id: 'm-2',
            role: 'assistant',
            text: 'Saya telah memeriksa data lahan Sawah Blok A, jadwal budidaya Inpari 32 HDB, prakiraan BMKG, serta sisa anggaran Anda. Ditemukan risiko pencucian pupuk pada Pemupukan Susulan I (29 Des). Silakan tinjau usulan penyesuaian jadwal di panel sebelah kanan sebelum saya menyimpannya.',
            timestamp: '11:45 WIB',
          },
        ]
      : [
          {
            id: 'm-welcome',
            role: 'assistant',
            text: `Halo! Saya Agrovana AI Assistant.${
              activeFarmName ? ` Lahan aktif saat ini: ${activeFarmName}.` : ''
            } Kirim instruksi untuk mengevaluasi jadwal budidaya terhadap prakiraan cuaca dan batas anggaran Anda.`,
            timestamp: 'Sekarang',
          },
        ];
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(messages));
    } catch {
      // Ignore storage errors
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, storageKey, isSending]);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    const now = new Date().toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ChatMessage = {
      id: `m-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: `${now} WIB`,
    };

    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setIsSending(true);

    try {
      const replyText = await onRunAgentPrompt(trimmed);
      const replyTime = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const replyMsg: ChatMessage = {
        id: `m-${Date.now() + 1}`,
        role: 'assistant',
        text: replyText,
        timestamp: `${replyTime} WIB`,
      };
      setMessages((prev) => [...prev, replyMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await sendPrompt(prompt);
  };

  const handleDecision = async (action: 'approve' | 'reject') => {
    if (decisionLoading) return;
    setDecisionLoading(action);
    try {
      if (action === 'approve') {
        const editedChanges: EditedProposalChange[] = (proposal?.changes || []).map(
          (item) => ({
            taskId: item.taskId,
            newDate: editedMap[item.taskId]?.newDate ?? item.newDate,
            newCost: editedMap[item.taskId]?.newCost ?? item.newCost,
          })
        );
        await onApproveProposal(
          approvalNotes,
          editedChanges.length > 0 ? editedChanges : undefined
        );
      } else {
        await onRejectProposal(approvalNotes);
      }
    } finally {
      setDecisionLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-[#101318]">Agrovana AI Assistant</h1>
        <p className="text-sm text-[#64758c] mt-0.5">
          Agen otonom berbasis Gemini Function Calling dengan gerbang persetujuan manusia
          (Human-in-the-Loop)
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Chat + Tool Execution Transparency */}
        <div className="xl:col-span-6 space-y-5">
          {/* Chat Window */}
          <div className="bg-white rounded-xl border border-[#e0e8f0] flex flex-col h-[400px]">
            <div className="px-4 py-3 border-b border-[#e0e8f0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#f1f5f9] text-[#16a34a] flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#101318]">Agrovana Orchestrator</p>
                  <p className="text-[11px] text-[#64758c]">Gemini Function Calling</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#f1f5f9] text-[#334155]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
                Aktif
              </span>
            </div>

            <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-[#f8fafc]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col animate-fade-in-up ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#16a34a] text-white'
                        : 'bg-white border border-[#e0e8f0] text-[#101318]'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-[#8395ac] mt-1">{msg.timestamp}</span>
                </div>
              ))}

              {isSending && (
                <div className="flex flex-col items-start animate-fade-in">
                  <div className="rounded-xl px-3.5 py-2.5 bg-white border border-[#e2e8f0] text-xs text-[#334155] inline-flex items-center gap-2 shadow-xs">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#16a34a]" />
                    <span>Agrovana sedang menganalisis lahan, cuaca &amp; anggaran...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="px-3 pt-2 pb-1.5 border-t border-[#e0e8f0] bg-white flex flex-wrap gap-1.5">
              {[
                'Buatkan jadwal lengkap dengan anggaran 5 juta dari awal sampai panen',
                'Evaluasi jadwal terhadap prakiraan hujan minggu ini',
              ].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendPrompt(quick)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-[#f8fafc] border border-[#cfdbe7] text-[#586c85] hover:border-[#16a34a] hover:text-[#16a34a] transition-colors disabled:opacity-50"
                >
                  {quick}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-3 pt-1.5 flex items-center gap-2 bg-white rounded-b-xl"
            >
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Tulis instruksi evaluasi jadwal atau anggaran..."
                className="flex-1 h-9 px-3 text-xs border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
              <button
                type="submit"
                disabled={isSending}
                className="h-9 px-3.5 bg-[#16a34a] text-white rounded-lg text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#15803d] disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSending ? 'Memproses...' : 'Kirim'}</span>
              </button>
            </form>
          </div>

          {/* Tool Calling Log */}
          <div className="bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#16a34a]" />
                <h2 className="text-sm font-semibold text-[#101318]">
                  Riwayat Eksekusi Tools ({toolLogs.length} Tools)
                </h2>
              </div>
              <span className="text-[11px] text-[#64758c]">Tervalidasi Backend</span>
            </div>

            <div className="space-y-2">
              {toolLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-lg bg-[#f8fafc] border border-[#e0e8f0] flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <code className="font-semibold text-[#16a34a]">{log.toolName}()</code>
                    <p className="text-[#586c85] mt-0.5">{log.summary}</p>
                  </div>
                  <span className="text-[11px] text-[#64758c] shrink-0">{log.durationMs} ms</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Proposal Comparison & Human-in-the-Loop Approval Gate */}
        <div className="xl:col-span-6 bg-white rounded-xl border border-[#e0e8f0] p-5 space-y-5 h-fit">
          {!proposal ? (
            <div className="py-12 text-center space-y-2">
              <Bot className="w-8 h-8 text-[#16a34a] mx-auto" />
              <h2 className="text-base font-semibold text-[#101318]">
                Belum Ada Usulan Perubahan Jadwal
              </h2>
              <p className="text-xs text-[#64758c] max-w-sm mx-auto">
                Tambahkan lahan dan jadwal kegiatan terlebih dahulu, lalu kirim instruksi di panel
                chat untuk meminta AI Agent mengevaluasi jadwal dan cuaca.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between border-b border-[#e0e8f0] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#101318]">
                Proposal Comparison (Human-in-the-Loop)
              </h2>
              <p className="text-xs text-[#64758c] mt-0.5">
                Perubahan jadwal tidak disimpan sebelum Anda menyetujuinya
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                proposal.status === 'approved'
                  ? 'bg-[#16a34a] text-white'
                  : proposal.status === 'rejected'
                  ? 'bg-red-50 text-red-600 border border-red-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}
            >
              {proposal.status === 'approved'
                ? 'Disetujui & Tersimpan'
                : proposal.status === 'rejected'
                ? 'Ditolak'
                : 'Menunggu Persetujuan'}
            </span>
          </div>

          {/* Alasan Agronomi */}
          <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] border-l-4 border-l-[#16a34a] text-xs text-[#1e293b] leading-relaxed">
            <p className="font-semibold text-[#111827] mb-1">Alasan Rekomendasi AI:</p>
            {proposal.explanation}
          </div>

          {/* Side-by-Side Comparison or Full Initial Plan Preview */}
          {proposal.proposalType === 'initial_plan' && proposal.newTasks ? (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#f8fafc] border border-[#e0e8f0] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#101318]">
                  Rencana Jadwal Lengkap ({proposal.newTasks.length} Kegiatan)
                </span>
                {proposal.newBudget !== undefined && (
                  <span className="font-semibold text-[#16a34a]">
                    Anggaran: {formatRupiah(proposal.newBudget)}
                  </span>
                )}
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {proposal.newTasks.map((task, idx) => (
                  <div
                    key={`${task.title}-${idx}`}
                    className="p-3 rounded-xl bg-[#f8fafc] border border-[#e0e8f0] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#101318] truncate">
                        {idx + 1}. {task.title}
                      </p>
                      <p className="text-[11px] text-[#64758c] mt-0.5">
                        {task.scheduled_date} · {task.description}
                      </p>
                    </div>
                    <span className="font-semibold text-[#16a34a] shrink-0">
                      {formatRupiah(task.estimated_cost)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {proposal.changes.map((item) => (
                <div
                  key={item.taskId}
                  className="p-4 rounded-xl bg-[#f8fafc] border border-[#e0e8f0] space-y-2.5"
                >
                  <p className="text-xs font-semibold text-[#101318]">{item.taskTitle}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center text-xs">
                    <div className="sm:col-span-5 p-2.5 rounded-lg bg-white border border-[#e0e8f0]">
                      <p className="text-[10px] uppercase tracking-wide text-[#64758c]">
                        Jadwal Sebelumnya
                      </p>
                      <p className="font-semibold text-[#101318] mt-0.5">{item.oldDate}</p>
                      <p className="text-[#64758c]">{formatRupiah(item.oldCost)}</p>
                    </div>

                    <div className="hidden sm:flex sm:col-span-1 justify-center text-[#16a34a]">
                      <ArrowRight className="w-4 h-4" />
                    </div>

                    <div className="sm:col-span-5 p-2.5 rounded-lg bg-white border border-[#16a34a]">
                      <p className="text-[10px] uppercase tracking-wide text-[#16a34a] font-semibold">
                        Usulan Jadwal Baru
                      </p>
                      {proposal.status === 'pending' ? (
                        <div className="mt-1 space-y-1.5">
                          <input
                            type="date"
                            value={editedMap[item.taskId]?.newDate ?? item.newDate}
                            onChange={(e) =>
                              setEditedMap((prev) => ({
                                ...prev,
                                [item.taskId]: {
                                  newDate: e.target.value,
                                  newCost: prev[item.taskId]?.newCost ?? item.newCost,
                                },
                              }))
                            }
                            className="w-full h-7 px-2 text-xs font-semibold text-[#101318] border border-[#cfdbe7] rounded focus:outline-none focus:border-[#16a34a]"
                          />
                          <input
                            type="number"
                            min="0"
                            step="10000"
                            value={editedMap[item.taskId]?.newCost ?? item.newCost}
                            onChange={(e) =>
                              setEditedMap((prev) => ({
                                ...prev,
                                [item.taskId]: {
                                  newDate: prev[item.taskId]?.newDate ?? item.newDate,
                                  newCost: Math.max(0, Number(e.target.value) || 0),
                                },
                              }))
                            }
                            className="w-full h-7 px-2 text-xs font-medium text-[#16a34a] border border-[#cfdbe7] rounded focus:outline-none focus:border-[#16a34a]"
                          />
                        </div>
                      ) : (
                        <>
                          <p className="font-semibold text-[#101318] mt-0.5">
                            {editedMap[item.taskId]?.newDate ?? item.newDate}
                          </p>
                          <p className="text-[#16a34a] font-medium">
                            {formatRupiah(editedMap[item.taskId]?.newCost ?? item.newCost)}
                          </p>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-[#586c85]">{item.reason}</p>
                </div>
              ))}
            </div>
          )}

          {/* Budget Impact Summary */}
          <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e0e8f0] flex items-center justify-between text-xs">
            <span className="text-[#64758c]">
              {proposal.proposalType === 'initial_plan'
                ? 'Total Estimasi & Cadangan:'
                : 'Dampak Terhadap Anggaran:'}
            </span>
            <span className="font-semibold text-[#101318]">
              {proposal.proposalType === 'initial_plan'
                ? `${formatRupiah(proposal.budgetImpact)} (Sisa cadangan: ${formatRupiah(
                    proposal.remainingBudgetAfter
                  )})`
                : proposal.budgetImpact === 0
                ? 'Tidak ada tambahan biaya (Sisa: ' +
                  formatRupiah(proposal.remainingBudgetAfter) +
                  ')'
                : formatRupiah(proposal.budgetImpact)}
            </span>
          </div>

          {/* Approval Controls */}
          {proposal.status === 'pending' ? (
            <div className="space-y-3 pt-2 border-t border-[#e0e8f0]">
              <input
                type="text"
                value={approvalNotes}
                onChange={(e) => setApprovalNotes(e.target.value)}
                placeholder="Catatan keputusan (opsional)..."
                className="w-full h-9 px-3 text-xs border border-[#cfdbe7] rounded-lg focus:outline-none focus:border-[#16a34a]"
              />
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={decisionLoading !== null}
                  onClick={() => void handleDecision('reject')}
                  className="h-10 inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 transition-colors disabled:opacity-60"
                >
                  {decisionLoading === 'reject' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  <span>{decisionLoading === 'reject' ? 'Menolak...' : 'Tolak Usulan'}</span>
                </button>
                <button
                  type="button"
                  disabled={decisionLoading !== null}
                  onClick={() => void handleDecision('approve')}
                  className="h-10 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#16a34a] text-white text-xs font-semibold hover:bg-[#15803d] transition-colors shadow-xs disabled:opacity-60"
                >
                  {decisionLoading === 'approve' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>
                    {decisionLoading === 'approve'
                      ? 'Menyimpan...'
                      : 'Setujui & Simpan Jadwal'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-[#f8fafc] border border-[#e0e8f0] flex items-center gap-2 text-xs text-[#586c85]">
              <ShieldAlert className="w-4 h-4 text-[#16a34a] shrink-0" />
              <span>
                Keputusan Anda telah dicatat pada riwayat aktivitas. Anda dapat mengirim instruksi
                baru di chat untuk membuat evaluasi lanjutan.
              </span>
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
