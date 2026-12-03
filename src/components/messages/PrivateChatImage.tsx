import { useEffect, useState } from "react";
import { apiClient } from "@/services/api/client";
import { isApiError } from "@/services/api/errors";
import { citizenAttachmentPath, type CitizenChatAttachment } from "./chatMessages";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const maxImageBytes = 5 * 1024 * 1024;

interface PrivateChatImageProps {
  chatId: number;
  attachment: CitizenChatAttachment;
  onOpen: (image: { url: string; title: string }) => void;
}

export function PrivateChatImage({ chatId, attachment, onOpen }: PrivateChatImageProps) {
  const path = citizenAttachmentPath(chatId, attachment.path);
  const mimeType = attachment.mime_type;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<
    { key: string } & ({ url: string } | { message: string; retry: boolean })
  >();
  const requestKey = `${path}:${mimeType}:${attempt}`;

  useEffect(() => {
    if (!path || !imageTypes.includes(mimeType)) return;
    const controller = new AbortController();
    let objectURL: string | undefined;
    const fail = (message = "Gambar gagal dimuat.", retry = true) => {
      setResult({ key: requestKey, message, retry });
    };
    const timeout = window.setTimeout(() => {
      controller.abort();
      fail("Waktu mengambil gambar habis.");
    }, 25_000);
    void apiClient.get<Blob>(path, {
      responseType: "blob",
      redirect: "error",
      cache: "no-store",
      signal: controller.signal,
      headers: { Accept: mimeType },
    }).then((blob) => {
      if (controller.signal.aborted) return;
      if (!(blob instanceof Blob) || blob.type !== mimeType || blob.size === 0 || blob.size > maxImageBytes) {
        fail();
        return;
      }
      objectURL = URL.createObjectURL(blob);
      setResult({ key: requestKey, url: objectURL });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      switch (isApiError(error) ? error.status : 0) {
        case 401: fail("Sesi berakhir. Silakan masuk kembali.", false); break;
        case 403: fail("Anda tidak memiliki akses ke gambar ini.", false); break;
        case 404: fail("Lampiran chat tidak ditemukan.", false); break;
        case 504: fail("Waktu mengambil gambar habis."); break;
        default: fail();
      }
    }).finally(() => window.clearTimeout(timeout));
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
      if (objectURL) URL.revokeObjectURL(objectURL);
    };
  }, [path, mimeType, requestKey]);

  if (!path || !imageTypes.includes(mimeType)) {
    return <p className="text-xs">Gambar gagal dimuat.</p>;
  }
  if (result?.key !== requestKey) return <p className="text-xs" role="status">Memuat gambar…</p>;
  if ("message" in result) {
    return (
      <div className="space-y-1 text-xs">
        <p role="status">{result.message}</p>
        {result.retry && (
          <button type="button" className="underline" onClick={() => setAttempt((value) => value + 1)}>
            Muat ulang gambar
          </button>
        )}
      </div>
    );
  }
  const { url } = result;

  return (
    <button
      type="button"
      className="block overflow-hidden rounded-xl"
      onClick={() => onOpen({ url, title: attachment.nama })}
      aria-label="Buka gambar chat"
    >
      <img
        src={url}
        alt={attachment.nama}
        className="max-h-60 max-w-full w-auto object-contain"
        onError={() => setResult({ key: requestKey, message: "Gambar gagal ditampilkan.", retry: true })}
      />
    </button>
  );
}
