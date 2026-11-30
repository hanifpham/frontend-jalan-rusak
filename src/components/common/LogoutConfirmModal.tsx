import React, { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";

interface LogoutConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
}

export function LogoutConfirmModal({
  open,
  onClose,
  onConfirm,
}: LogoutConfirmModalProps): React.JSX.Element | null {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (!open) return null;

  if (isLoggingOut) {
    return (
      <div
        className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-[#0077B6] via-[#005F8D] to-[#023E8A] text-white"
        aria-live="polite"
      >
        <div className="relative flex items-center justify-center">
          <div className="absolute h-28 w-28 rounded-3xl bg-white/15 blur-xl animate-pulse" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-white p-2.5 shadow-2xl ring-4 ring-white/25">
            <img
              src="/logo-roadis.jpg"
              alt="Logo ROADIS"
              className="h-full w-full rounded-2xl object-contain"
            />
          </div>
        </div>
        <h2 className="mt-6 text-xl font-extrabold tracking-wider">ROADIS</h2>
        <p className="mt-1 text-xs font-medium text-white/80">
          Mengakhiri Sesi...
        </p>
        <div className="mt-5 h-1 w-36 overflow-hidden rounded-full bg-white/20">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-white" />
        </div>
      </div>
    );
  }

  const handleConfirm = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    await onConfirm();
    setIsLoggingOut(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-dialog-title"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0B172A] p-6 shadow-2xl border border-slate-200/80 dark:border-white/10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400">
          {isLoggingOut ? (
            <Loader2 className="h-7 w-7 animate-spin" />
          ) : (
            <LogOut className="h-7 w-7" />
          )}
        </div>

        <h3
          id="logout-dialog-title"
          className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white"
        >
          {isLoggingOut ? "Mengakhiri Sesi..." : "Keluar dari Akun?"}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {isLoggingOut
            ? "Mohon tunggu sebentar, sedang membersihkan sesi Anda."
            : "Anda perlu masuk kembali untuk mengakses panel kendali ROADIS."}
        </p>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={onClose}
            className="flex-1 rounded-2xl border border-slate-200 dark:border-white/10 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleConfirm}
            className="flex-1 rounded-2xl bg-red-600 hover:bg-red-700 py-2.5 text-xs font-bold text-white shadow-md shadow-red-600/20 transition-all disabled:opacity-70 cursor-pointer"
          >
            {isLoggingOut ? "Keluar..." : "Ya, Keluar"}
          </button>
        </div>
      </div>
    </div>
  );
}
