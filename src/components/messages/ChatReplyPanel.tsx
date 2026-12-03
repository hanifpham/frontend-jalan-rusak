import { useState } from "react";
import { useReplyChat } from "@/features/admin-pemdes/api/useAdminPemdesData";
import { ChatThread, type ChatThreadProps } from "./ChatThread";
import { MessageComposer } from "./MessageComposer";
import { citizenMessagePreview } from "./chatMessages";

interface ChatReplyPanelProps extends Omit<ChatThreadProps, "reportId" | "replyTargetId" | "onSelectReply"> {
  reportId: number;
  disabledReason?: string;
  quickReplies?: string[];
}

export function ChatReplyPanel({ disabledReason, quickReplies, ...thread }: ChatReplyPanelProps) {
  const [targetId, setTargetId] = useState<number | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const reply = useReplyChat(thread.reportId);
  const target = thread.messages.find((message) => !message.isAdminMessage && message.id === targetId);
  const canReply = !disabledReason && !thread.isLoading && !thread.error;

  const selectReply = (id: number | null) => {
    setSendError(null);
    setTargetId(id);
  };

  return (
    <>
      <ChatThread
        {...thread}
        replyTargetId={targetId}
        onSelectReply={canReply && !reply.isPending ? selectReply : undefined}
      />
      {target && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-l-2 border-blue-medium px-3 py-2 text-xs">
          <div className="min-w-0">
            <p className="font-semibold text-navy-deepest">Membalas pesan</p>
            <p className="truncate text-muted">{citizenMessagePreview(target)}</p>
          </div>
          <button
            type="button"
            onClick={() => selectReply(null)}
            disabled={reply.isPending}
            className="shrink-0 font-semibold text-navy-primary underline disabled:opacity-50 dark:text-blue-pale"
          >
            Batal
          </button>
        </div>
      )}
      <MessageComposer
        citizenName={thread.citizenName}
        quickReplies={quickReplies}
        disabled={!canReply || !target}
        disabledReason={disabledReason ?? (thread.error
          ? "Muat kembali riwayat sebelum membalas."
          : "Pilih pesan Warga yang ingin dibalas.")}
        isSending={reply.isPending}
        error={sendError}
        onSend={async (balasan, lampiran) => {
          if (!canReply || !target) throw new Error("Pilih pesan Warga yang ingin dibalas.");
          setSendError(null);
          try {
            await reply.mutateAsync({ chatId: target.id, balasan, lampiran });
            setTargetId(null);
          } catch (error) {
            setSendError(error instanceof Error ? error.message : "Gagal mengirim balasan chat.");
            throw error;
          }
        }}
      />
    </>
  );
}
