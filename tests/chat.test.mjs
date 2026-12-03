import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  root: fileURLToPath(new URL('..', import.meta.url)),
  server: { middlewareMode: true, hmr: false, watch: null },
});
after(() => vite.close());
const { citizenAttachmentPath, selectReplyTarget, toChatItems } = await vite.ssrLoadModule('/src/components/messages/chatMessages.ts');

function event(id, chatId, sender, text, extra = {}) {
  return {
    id,
    chat_id: chatId,
    laporan_id: 41,
    sender_type: sender,
    sender_id: sender === 'warga' ? 7 : 4,
    sender_name: sender === 'warga' ? 'Warga uji' : 'Admin uji',
    recipient_id: sender === 'warga' ? null : 7,
    text,
    sent_at: '2026-12-03T10:00:00Z',
    ...extra,
  };
}

test('preserves separate replies and targets the original citizen message', () => {
  const timeline = toChatItems([
    event('citizen-9', 9, 'warga', 'Pesan warga'),
    event('legacy-9', 9, 'admin', '', { attachment: { url: 'https://example.invalid/old.png' } }),
    event('reply-20', 9, 'admin', 'Balasan A'),
    event('reply-21', 9, 'admin', 'Balasan B'),
  ]);
  assert.deepEqual(timeline.map((item) => item.eventId), ['citizen-9', 'legacy-9', 'reply-20', 'reply-21']);
  assert.equal(timeline[1].lampiran_balasan.url, 'https://example.invalid/old.png');
  assert.deepEqual(timeline.slice(2).map((item) => item.balasan), ['Balasan A', 'Balasan B']);
  assert.equal(selectReplyTarget(timeline).eventId, 'citizen-9');
  assert.equal(selectReplyTarget(timeline.slice(1)), undefined);
});

test('prefers the newest unanswered citizen message', () => {
  const timeline = toChatItems([
    event('citizen-7', 7, 'warga', 'Older question'),
    event('citizen-9', 9, 'warga', 'Another question'),
    event('citizen-10', 10, 'warga', 'Latest question'),
    event('reply-21', 10, 'admin', 'Answer to latest question'),
  ]);
  assert.equal(selectReplyTarget(timeline).id, 9);
});

test('normalizes a private image only on the matching citizen message', () => {
  const attachment = { path: '/chat/attachments/9', nama: 'Gambar chat', mime_type: 'image/png', size_bytes: 64 };
  const timeline = toChatItems([
    event('citizen-9', 9, 'warga', '', { citizen_attachment: attachment }),
    event('citizen-10', 10, 'warga', 'Teks lama'),
    event('reply-21', 9, 'admin', 'Balasan', { citizen_attachment: attachment }),
    event('citizen-11', 11, 'warga', '', { citizen_attachment: attachment }),
  ]);
  assert.deepEqual(timeline[0].lampiran_warga, attachment);
  assert.equal(timeline[0].pesan, '');
  assert.equal(timeline[1].pesan, 'Teks lama');
  assert.deepEqual(timeline.slice(1).map((item) => item.lampiran_warga), [undefined, undefined, undefined]);
  assert.equal(citizenAttachmentPath(9, '//example.invalid/chat/attachments/9'), undefined);
  assert.equal(citizenAttachmentPath(9, '/chat/attachments/9?token=x'), undefined);
  assert.equal(citizenAttachmentPath(9, '/chat/attachments/9'), attachment.path);
});
