import type { BackendChatItem } from '@/features/admin-pemdes/api/useAdminPemdesData';

export interface CitizenChatAttachment {
  path: string;
  nama: string;
  mime_type: string;
  size_bytes: number;
}

export function citizenAttachmentPath(chatId: number, path: string): string | undefined {
  const expected = `/chat/attachments/${chatId}`;
  return Number.isSafeInteger(chatId) && chatId > 0 && path === expected ? expected : undefined;
}

export interface ChatMessageEvent {
  id: string;
  chat_id: number;
  laporan_id: number;
  sender_type: 'warga' | 'admin';
  sender_id: number | null;
  sender_name: string;
  recipient_id: number | null;
  text: string;
  sent_at: string;
  attachment?: NonNullable<BackendChatItem['lampiran_balasan']>;
  citizen_attachment?: CitizenChatAttachment;
  needs_reply?: boolean;
}

export function toChatItems(events: ChatMessageEvent[]): BackendChatItem[] {
  const answered = new Set(events.filter((event) => event.sender_type === 'admin').map((event) => event.chat_id));
  return events.map((event) => {
    const isAdminMessage = event.sender_type === 'admin';
    const sender = { id: event.sender_id ?? 0, name: event.sender_name };
    return {
      id: event.chat_id,
      eventId: event.id,
      isAdminMessage,
      laporan_kerusakan_id: event.laporan_id,
      user_id: isAdminMessage ? event.recipient_id ?? 0 : sender.id,
      user: isAdminMessage ? { id: event.recipient_id ?? 0, name: '' } : sender,
      pesan: isAdminMessage ? '' : event.text,
      waktu_kirim: event.sent_at,
      admin: isAdminMessage ? sender : null,
      admin_id: isAdminMessage ? event.sender_id : null,
      balasan: isAdminMessage ? event.text : null,
      waktu_balas: isAdminMessage ? event.sent_at : undefined,
      lampiran_balasan: isAdminMessage ? event.attachment : undefined,
      menunggu_balasan_admin: isAdminMessage ? undefined : event.needs_reply ?? !answered.has(event.chat_id),
      lampiran_warga: !isAdminMessage && event.citizen_attachment &&
        citizenAttachmentPath(event.chat_id, event.citizen_attachment.path)
        ? event.citizen_attachment : undefined,
    };
  });
}

export function citizenMessageNeedsReply(message: BackendChatItem): boolean {
  return !message.isAdminMessage && (
    message.menunggu_balasan_admin ??
    !Boolean(message.balasan || message.lampiran_balasan?.url || message.lampiran_balasan_url)
  );
}

export function citizenMessagePreview(message: BackendChatItem): string {
  return message.pesan.trim() || (message.lampiran_warga ? 'Lampiran gambar' : 'Pesan warga');
}

export function selectReplyTarget(messages: BackendChatItem[]): BackendChatItem | undefined {
  const citizens = messages.filter((message) => !message.isAdminMessage).reverse();
  return citizens.find(citizenMessageNeedsReply) ?? citizens[0];
}
