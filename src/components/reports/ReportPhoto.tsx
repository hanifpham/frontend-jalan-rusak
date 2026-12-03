import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import { RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";

interface PhotoViewerProps {
  src: string;
  title: string;
  subtitle: string;
  alt: string;
  className?: string;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

function isBackdrop(event: MouseEvent<HTMLDialogElement>) {
  const dialog = event.currentTarget;
  if (event.target !== dialog) return false;
  const { left, top, right, bottom } = dialog.getBoundingClientRect();
  return (
    event.clientX < left ||
    event.clientX >= right ||
    event.clientY < top ||
    event.clientY >= bottom
  );
}

export function ReportPhotoViewer({
  src,
  title,
  subtitle,
  alt,
  className = "",
  onClose,
}: PhotoViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const headingId = useId();
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (failed) return;
      if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
      } else if (event.key === "-") {
        event.preventDefault();
        setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))));
      } else if (event.key === "0") {
        event.preventDefault();
        setZoom(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [failed]);

  const handleZoomIn = () =>
    setZoom((prev) => Math.min(MAX_ZOOM, Number((prev + ZOOM_STEP).toFixed(2))));
  const handleZoomOut = () =>
    setZoom((prev) => Math.max(MIN_ZOOM, Number((prev - ZOOM_STEP).toFixed(2))));
  const handleResetZoom = () => setZoom(1);
  const handleToggleZoom = () => setZoom((prev) => (prev > 1 ? 1 : 2));

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      className={`report-photo-dialog fixed inset-0 m-auto h-[calc(100dvh-1rem)] max-h-[94dvh] w-[calc(100%-1rem)] max-w-6xl grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-2xl sm:rounded-3xl border border-white/15 bg-slate-950 text-white shadow-2xl backdrop:bg-black/85 backdrop:backdrop-blur-sm open:grid sm:h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)] ${className}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = isBackdrop(event);
      }}
      onClick={(event) => {
        if (pressedBackdrop.current && isBackdrop(event)) onClose();
        pressedBackdrop.current = false;
      }}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-900/95 px-4 py-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <h2
            id={headingId}
            className="truncate text-sm sm:text-base font-bold text-white"
          >
            {title}
          </h2>
          <p className="mt-0.5 truncate text-[11px] sm:text-xs text-slate-400">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {!failed && (
            <div
              className="inline-flex items-center rounded-full border border-white/15 bg-slate-800/90 p-0.5"
              role="group"
              aria-label="Kontrol perbesaran foto"
            >
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Perkecil foto"
                title="Perkecil (-)"
                className="grid size-8 cursor-pointer place-items-center rounded-full text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ZoomOut className="size-4" aria-hidden="true" />
              </button>
              <span className="min-w-11 text-center text-xs font-semibold tabular-nums text-slate-200 select-none">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Perbesar foto"
                title="Perbesar (+)"
                className="grid size-8 cursor-pointer place-items-center rounded-full text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ZoomIn className="size-4" aria-hidden="true" />
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  onClick={handleResetZoom}
                  aria-label="Atur ulang perbesaran"
                  title="Reset 100% (0)"
                  className="grid size-8 cursor-pointer place-items-center rounded-full text-slate-200 transition-colors hover:bg-white/10"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau foto"
            title="Tutup (Esc)"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-blue-pale"
          >
            <X className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Tutup</span>
          </button>
        </div>
      </header>

      <div
        role="region"
        aria-label="Pratinjau gambar"
        tabIndex={0}
        className="flex min-h-0 min-w-0 overflow-auto overscroll-contain bg-slate-950 p-3 sm:p-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-pale"
      >
        {failed ? (
          <p role="status" className="m-auto text-center text-sm text-slate-300">
            Foto gagal dimuat.
          </p>
        ) : (
          <div className="m-auto flex items-center justify-center">
            <img
              src={src}
              alt={alt}
              onError={() => setFailed(true)}
              onClick={handleToggleZoom}
              title={
                zoom > 1
                  ? "Klik untuk kembalikan ke 100%"
                  : "Klik untuk perbesar 200%"
              }
              style={
                zoom > 1
                  ? { width: `${zoom * 100}%`, maxWidth: "none" }
                  : undefined
              }
              className={`rounded-xl object-contain transition-all duration-200 select-none ${
                zoom > 1
                  ? "h-auto cursor-zoom-out"
                  : "max-h-[74dvh] w-auto max-w-full cursor-zoom-in"
              }`}
            />
          </div>
        )}
      </div>

      <footer className="hidden sm:flex items-center justify-between border-t border-white/10 bg-slate-900/90 px-6 py-2 text-[11px] text-slate-400">
        <span>Klik gambar untuk zoom cepat 200% · Gunakan tombol + / - atau 0 untuk reset</span>
        <span>Tekan Esc untuk menutup</span>
      </footer>
    </dialog>,
    document.body,
  );
}
