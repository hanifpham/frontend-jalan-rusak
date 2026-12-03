import { useAuth } from "@/features/auth/useAuth";
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  MessageSquare,
  Send,
  Loader2,
  CheckCircle2,
  AlertCircle,
  X,
  CornerDownRight,
} from "lucide-react";
import { ChatReplyPanel } from "@/components/messages/ChatReplyPanel";
import { citizenMessageNeedsReply, citizenMessagePreview, selectReplyTarget } from "@/components/messages/chatMessages";
import {
  useReportChat,
  useReplyChat,
  type BackendChatItem,
} from "@/features/admin-pemdes/api/useAdminPemdesData";

export interface ReportChatCardProps {
  reportId: number;
  reporterName?: string;
}

function getInitials(name?: string): string {
  if (!name) return "W";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  const second = parts[1];
  if (!first) return "W";
  if (parts.length === 1 || !second) {
    return first.slice(0, 2).toUpperCase();
  }
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}

export function ReportChatCard({
  reportId,
  reporterName,
}: ReportChatCardProps): React.JSX.Element {
  const { role } = useAuth();
  const authorityName = role === "admin_pu" ? "Dinas PU" : "Pemdes";

  const { data: messages = [], isLoading, error } = useReportChat(reportId);
  const replyMutation = useReplyChat(reportId);

  const [activeReplyChatId, setActiveReplyChatId] = useState<number | null>(
    null,
  );
  const [replyText, setReplyText] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const latestMessage: BackendChatItem | undefined =
    messages.find((message) => !message.isAdminMessage && message.id === activeReplyChatId) ??
    selectReplyTarget(messages);
  const needsReply = latestMessage ? citizenMessageNeedsReply(latestMessage) : false;
  const latestReply = latestMessage
    ? messages.filter((message) => message.isAdminMessage && message.id === latestMessage.id).at(-1)
    : undefined;

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const handleCloseModal = (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const stopGhostClick = (evt: MouseEvent) => {
      evt.preventDefault();
      evt.stopPropagation();
    };
    window.addEventListener("click", stopGhostClick, {
      capture: true,
      once: true,
    });
    setTimeout(() => {
      window.removeEventListener("click", stopGhostClick, { capture: true });
    }, 400);

    setIsModalOpen(false);
  };

  const handleSendReply = async (chatId: number) => {
    if (!replyText.trim()) return;
    setActionError(null);

    try {
      await replyMutation.mutateAsync({
        chatId,
        balasan: replyText.trim(),
      });
      setReplyText("");
      setActiveReplyChatId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Gagal mengirim balasan chat.",
      );
    }
  };

  return (
    <>
      <section
        aria-label="Chat dengan pelapor"
        className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20 p-4 flex flex-col gap-2.5"
      >
        {/* Ultra-Compact Single-line Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="grid size-7 place-items-center rounded-lg bg-navy-primary/8 dark:bg-blue-pale/12 text-navy-primary dark:text-blue-pale shrink-0">
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm sm:text-[15px] font-bold text-navy-deepest truncate">
              Chat Pelapor
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-navy-primary hover:bg-navy-deepest text-white px-3 py-1.5 text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer select-none"
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {messages.length > 0 ? `Buka Chat (${messages.length})` : "Buka Chat"}
            </span>
          </button>
        </div>

        {isLoading && (
          <div className="flex items-center gap-2 rounded-xl bg-canvas/65 dark:bg-white/4 px-3 py-2 text-xs text-muted dark:text-[#AFC0D4]">
            <Loader2
              className="w-3.5 h-3.5 animate-spin text-navy-primary dark:text-blue-pale"
              aria-hidden="true"
            />
            <span>Memuat percakapan…</span>
          </div>
        )}

        {!isLoading && error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200/70 dark:border-red-900/40 px-3 py-2 text-xs text-severity-berat flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Gagal memuat riwayat percakapan.</span>
          </div>
        )}

        {!isLoading && !error && (
          <>
            {latestMessage ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-start gap-2.5 rounded-xl bg-canvas/70 dark:bg-white/4 px-3 py-2.5">
                  <div className="w-7 h-7 rounded-full bg-navy-primary text-white font-bold flex items-center justify-center shrink-0 text-[10px] select-none mt-0.5">
                    {getInitials(latestMessage.user?.name || reporterName)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-navy-deepest truncate">
                        {latestMessage.user?.name || reporterName || "Pelapor"}
                      </span>
                      <span className="text-[11px] text-muted dark:text-[#8FA4BA] shrink-0">
                        {latestMessage.waktu_kirim}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-[#AFC0D4] line-clamp-2 leading-relaxed">
                      &ldquo;{citizenMessagePreview(latestMessage)}&rdquo;
                    </p>

                    {!needsReply ? (
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-navy-primary dark:text-blue-pale font-medium truncate">
                        <CheckCircle2
                          className="w-3 h-3 text-status-selesai shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          Terjawab{(latestReply?.balasan ?? latestMessage.balasan)
                            ? ` · ${latestReply?.balasan ?? latestMessage.balasan}`
                            : ""}
                        </span>
                      </p>
                    ) : (
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-status-menunggu" />
                          Perlu balasan
                        </span>

                        {activeReplyChatId !== latestMessage.id && (
                          <button
                            type="button"
                            onClick={() => setActiveReplyChatId(latestMessage.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy-primary dark:text-blue-pale hover:underline cursor-pointer"
                          >
                            <CornerDownRight className="w-3 h-3" aria-hidden="true" />
                            <span>Balas cepat</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {activeReplyChatId === latestMessage.id && (
                    <div className="flex flex-col gap-2">
                      <textarea
                        rows={2}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Tulis balasan untuk pelapor..."
                        className="w-full bg-white dark:bg-[#12233A] border border-slate-200/85 dark:border-white/10 rounded-xl p-2.5 text-xs text-navy-deepest placeholder:text-muted/60 focus:outline-none focus:border-navy-primary"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveReplyChatId(null);
                            setReplyText("");
                          }}
                          className="px-3 py-1 rounded-full text-xs text-muted hover:bg-canvas dark:hover:bg-white/5 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={replyMutation.isPending || !replyText.trim()}
                          onClick={() => handleSendReply(latestMessage.id)}
                          className="inline-flex items-center gap-1.5 bg-navy-primary hover:bg-navy-deepest text-white px-3.5 py-1.5 rounded-full text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          {replyMutation.isPending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>Kirim</span>
                        </button>
                      </div>
                    </div>
                  )}
              </div>
            ) : (
              <p className="rounded-xl bg-canvas/65 dark:bg-white/4 px-3 py-2 text-xs text-muted dark:text-[#8FA4BA]">
                Belum ada percakapan dengan {reporterName || "pelapor"}.
              </p>
            )}

            {actionError && (
              <p className="text-xs text-severity-berat">{actionError}</p>
            )}
          </>
        )}
      </section>

      {/* Full Conversation Thread Modal */}
      {isModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-deepest/60 backdrop-blur-xs animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-label="Percakapan dengan Pelapor"
          >
            <div
              className="fixed inset-0"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={handleCloseModal}
              aria-hidden="true"
            />

            <div className="relative max-w-lg w-full bg-white dark:bg-[#0D1A2D] rounded-3xl overflow-hidden shadow-2xl z-10 flex flex-col max-h-[85vh] border border-slate-200/80 dark:border-white/10">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-white/10 bg-white dark:bg-[#0D1A2D]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-navy-primary text-white font-bold flex items-center justify-center text-xs shadow-xs select-none shrink-0">
                    {getInitials(reporterName)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-navy-deepest truncate">
                      {reporterName || "Warga Pelapor"}
                    </h3>
                    <p className="text-[11px] text-muted dark:text-[#8FA4BA] truncate">
                      Laporan #{reportId} • Jalur Privat {authorityName}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onClick={handleCloseModal}
                  className="w-8 h-8 rounded-full bg-canvas dark:bg-[#12233A] hover:bg-slate-200 dark:hover:bg-white/10 text-navy-deepest dark:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  aria-label="Tutup Percakapan"
                  title="Tutup Percakapan (Esc)"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <ChatReplyPanel
                key={reportId}
                messages={messages}
                isLoading={isLoading}
                error={error ? "Gagal memuat riwayat chat." : null}
                citizenName={reporterName}
                reportId={reportId}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default ReportChatCard;
