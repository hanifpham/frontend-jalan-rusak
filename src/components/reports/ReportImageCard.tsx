import React, { useState } from "react";
import { Camera, Maximize2, Image as ImageIcon, Loader2 } from "lucide-react";
import { ReportPhotoViewer } from "@/components/reports/ReportPhoto";
import { type Detection } from "@/types/domain";

export interface ReportImageCardProps {
  imageUrl?: string;
  title: string;
  detections?: Detection[];
}

export function ReportImageCard({
  imageUrl,
  title,
  detections,
}: ReportImageCardProps): React.JSX.Element {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const hasRealDetections = Boolean(detections && detections.length > 0);
  const canPreview = Boolean(imageUrl && !imageError);

  return (
    <>
      <section
        aria-label="Foto kerusakan jalan"
        className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20 p-4 sm:p-5 flex flex-col gap-3"
      >
        {/* Single-line Crisp Card Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <span className="grid size-7 place-items-center rounded-lg bg-navy-primary/8 dark:bg-blue-pale/12 text-navy-primary dark:text-blue-pale shrink-0">
              <Camera className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm sm:text-[15px] font-bold text-navy-deepest truncate">
              Foto Kerusakan Jalan
            </h2>
          </div>

          {canPreview && (
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-primary dark:text-blue-pale bg-canvas/85 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 px-3 py-1 rounded-full border border-slate-200/80 dark:border-white/10 transition-colors cursor-pointer select-none shrink-0"
              title="Perbesar Foto"
              aria-haspopup="dialog"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Perbesar Foto</span>
            </button>
          )}
        </div>

        {/* Aspect-Preserving Dark Photo Stage */}
        <div className="relative w-full h-72 sm:h-92 lg:h-100 rounded-xl overflow-hidden border border-slate-200/70 dark:border-white/10 bg-slate-950 flex items-center justify-center group">
          {canPreview ? (
            <>
              {imageLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 z-10 gap-2 text-slate-300">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-pale" />
                  <span className="text-xs font-medium">Memuat foto kerusakan…</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="relative flex h-full w-full items-center justify-center cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-pale"
                aria-label="Perbesar foto kerusakan jalan"
              >
                <img
                  src={imageUrl}
                  alt={`Foto kerusakan: ${title}`}
                  onLoad={() => setImageLoading(false)}
                  onError={() => {
                    setImageLoading(false);
                    setImageError(true);
                  }}
                  className={`h-full w-full object-contain transition-opacity duration-300 ${
                    imageLoading ? "opacity-0" : "opacity-100"
                  }`}
                  loading="eager"
                />
                {!imageLoading && (
                  <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity border border-white/15">
                    <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    <span>Perbesar &amp; Zoom</span>
                  </span>
                )}
              </button>

              {hasRealDetections && detections && (
                <div className="absolute inset-0 pointer-events-none p-4">
                  {detections.map((det, index) => {
                    if (!det.bbox) return null;
                    const { x, y, width, height } = det.bbox;
                    return (
                      <div
                        key={`bbox-${index}`}
                        className="absolute border-2 border-severity-berat rounded-lg bg-severity-berat/10 shadow-lg"
                        style={{
                          left: `${x}%`,
                          top: `${y}%`,
                          width: `${width}%`,
                          height: `${height}%`,
                        }}
                      >
                        <span className="absolute -top-3.5 left-2 bg-severity-berat text-white text-[11px] font-extrabold px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                          {det.className} • {Math.round(det.confidence * 100)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 p-8 text-center text-slate-400">
              <div className="w-11 h-11 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center text-slate-400">
                <ImageIcon className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-slate-200">
                Foto Tidak Tersedia
              </p>
              <p className="text-xs text-slate-400 max-w-xs">
                Dokumentasi foto belum tersedia atau tautan gambar gagal dimuat.
              </p>
            </div>
          )}
        </div>
      </section>

      {isLightboxOpen && imageUrl && (
        <ReportPhotoViewer
          src={imageUrl}
          title={title}
          subtitle="Foto resolusi asli laporan kerusakan jalan"
          alt={`Pratinjau besar: ${title}`}
          onClose={() => setIsLightboxOpen(false)}
        />
      )}
    </>
  );
}

export default ReportImageCard;
