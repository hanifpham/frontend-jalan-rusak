import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Check, Copy, ExternalLink, MapPin } from "lucide-react";

export interface ReportLocationCardProps {
  latitude?: number;
  longitude?: number;
  roadName?: string;
  villageName?: string;
  roadAuthority?: string;
  status?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function ReportLocationCard({
  latitude,
  longitude,
  roadName,
  villageName,
  roadAuthority = "Jalan Desa",
  status,
}: ReportLocationCardProps): React.JSX.Element {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [copied, setCopied] = useState(false);

  const displayVillage = villageName
    ? villageName.toLowerCase().startsWith("kabupaten") ||
      villageName.toLowerCase().startsWith("desa")
      ? villageName
      : `Desa ${villageName.replace(/^Desa\s+/i, "")}`
    : "Belum tersedia";
  const managingEntity = (roadAuthority || "").toLowerCase().includes("kabupaten")
    ? "Dinas PUPR"
    : "Pemdes";
  const hasCoordinates =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude !== 0 &&
    longitude !== 0;

  const coordString = hasCoordinates
    ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
    : "Belum tersedia";

  const osmUrl = hasCoordinates
    ? `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`
    : undefined;

  const handleCopyCoords = async () => {
    if (!hasCoordinates) return;
    try {
      await navigator.clipboard.writeText(`${latitude}, ${longitude}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in non-secure context
    }
  };

  useEffect(() => {
    if (!hasCoordinates || !mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([latitude, longitude], 16);
      return;
    }

    const map = L.map(mapContainerRef.current, {
      center: [latitude, longitude],
      zoom: 16,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    L.control
      .attribution({
        position: "topright",
        prefix: false,
      })
      .addTo(map);

    const normalizedStatus = status?.toLowerCase();
    const statusColor =
      normalizedStatus === "selesai"
        ? "#2E9E5B"
        : normalizedStatus === "proses"
          ? "#5483B3"
          : "#F59E0B";

    const markerIconSvg =
      normalizedStatus === "selesai"
        ? `<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`
        : `<svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;

    const customIcon = L.divIcon({
      className: "custom-roadis-marker",
      iconSize: [120, 56],
      iconAnchor: [60, 24],
      html: `
        <div class="relative flex flex-col items-center group select-none cursor-pointer">
          <div class="relative flex items-center justify-center">
            <div class="w-8 h-8 rounded-full border-2 border-white shadow-md flex items-center justify-center transition-transform hover:scale-110" style="background-color: ${statusColor}">
              ${markerIconSvg}
            </div>
          </div>
          <div class="mt-1 bg-navy-deepest text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm whitespace-nowrap opacity-90 max-w-30 truncate text-center">
            ${escapeHtml(displayVillage)}
          </div>
        </div>
      `,
    });

    const marker = L.marker([latitude, longitude], {
      icon: customIcon,
      title: `Titik Lokasi: ${displayVillage}`,
    }).addTo(map);

    marker.bindTooltip(`Lokasi Laporan: ${displayVillage}`, {
      direction: "top",
      offset: [0, -18],
    });

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    mapInstanceRef.current = map;

    return () => {
      clearTimeout(timer);
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [latitude, longitude, hasCoordinates, displayVillage, status]);

  return (
    <section
      aria-label="Detail lokasi laporan"
      className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20 p-4 sm:p-5 flex flex-col gap-3.5"
    >
      {/* Single-line Crisp Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid size-7 place-items-center rounded-lg bg-navy-primary/8 dark:bg-blue-pale/12 text-navy-primary dark:text-blue-pale shrink-0">
            <MapPin className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm sm:text-[15px] font-bold text-navy-deepest truncate">
            Lokasi Laporan
          </h2>
        </div>

        {osmUrl && (
          <a
            href={osmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-primary dark:text-blue-pale bg-canvas/85 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 px-3 py-1 rounded-full border border-slate-200/80 dark:border-white/10 transition-colors"
            title="Buka titik koordinat di OpenStreetMap"
          >
            <span>OpenStreetMap</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      {/* Spatial Map Canvas */}
      <div className="relative z-0 isolate w-full h-52 sm:h-60 rounded-xl overflow-hidden border border-slate-200/70 dark:border-white/10 flex items-center justify-center select-none bg-canvas dark:bg-[#12233A]">
        {hasCoordinates ? (
          <>
            <div
              ref={mapContainerRef}
              className="w-full h-full z-0 outline-none"
              style={{ minHeight: "208px" }}
            />

            <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-white/95 dark:bg-[#0D1A2D]/95 backdrop-blur-xs text-navy-deepest text-[11px] font-mono font-semibold pl-2.5 pr-1.5 py-1 rounded-lg border border-slate-200/80 dark:border-white/10 shadow-xs z-20 pointer-events-auto">
              <span>{coordString}</span>
              <button
                type="button"
                onClick={handleCopyCoords}
                className="grid size-5 place-items-center rounded hover:bg-canvas dark:hover:bg-white/10 text-muted hover:text-navy-primary cursor-pointer"
                title={copied ? "Koordinat disalin" : "Salin koordinat GPS"}
                aria-label="Salin koordinat GPS"
              >
                {copied ? (
                  <Check className="w-3 h-3 text-status-selesai" aria-hidden="true" />
                ) : (
                  <Copy className="w-3 h-3" aria-hidden="true" />
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 p-6 text-center">
            <MapPin
              className="w-7 h-7 text-muted/60 dark:text-[#8FA4BA]"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold text-navy-deepest">
              Koordinat lokasi belum tersedia
            </span>
            <span className="text-[11px] text-muted dark:text-[#AFC0D4]">
              Data GPS belum tercatat pada laporan ini.
            </span>
          </div>
        )}
      </div>

      {/* Compact 3-Column Spatial Footer */}
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-0 sm:divide-x sm:divide-slate-200/80 dark:sm:divide-white/10 rounded-xl bg-canvas/70 dark:bg-white/4 px-3.5 py-2.5">
        <div className="min-w-0 sm:pr-3">
          <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
            Nama Jalan / Area
          </dt>
          <dd className="text-xs font-bold text-navy-deepest mt-0.5 truncate">
            {roadName || "Belum tersedia"}
          </dd>
        </div>

        <div className="min-w-0 sm:px-3">
          <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
            Wilayah Administrasi
          </dt>
          <dd className="text-xs font-bold text-navy-deepest mt-0.5 truncate">
            {displayVillage}
          </dd>
        </div>

        <div className="min-w-0 sm:pl-3">
          <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
            Kewenangan Ruas
          </dt>
          <dd className="text-xs font-bold text-navy-deepest mt-0.5 truncate">
            {roadAuthority} ({managingEntity})
          </dd>
        </div>
      </dl>
    </section>
  );
}

export default ReportLocationCard;
