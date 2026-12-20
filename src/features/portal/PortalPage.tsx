import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Download, Globe, ShieldCheck, Smartphone, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '@/features/auth/useAuth';
import { getDefaultLandingRoute, isAdminRole } from '@/lib/permissions';

const MOBILE_APK_LATEST_URL =
  'https://github.com/faldyardiansyah/Roadis/releases/latest/download/roadis-mobile.apk';
const MOBILE_RELEASE_API_URL =
  'https://api.github.com/repos/faldyardiansyah/Roadis/releases/latest';

export function PortalPage(): React.JSX.Element {
  const navigate = useNavigate();
  const { isAuthenticated, role } = useAuth();
  const [showQrModal, setShowQrModal] = useState(false);
  const [latestApkVersion, setLatestApkVersion] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated && isAdminRole(role)) {
      navigate(getDefaultLandingRoute(role), { replace: true });
    }
  }, [isAuthenticated, role, navigate]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(MOBILE_RELEASE_API_URL, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tag_name?: string } | null) => {
        if (data?.tag_name) {
          setLatestApkVersion(data.tag_name);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#061326] text-white flex flex-col items-center justify-center p-5 sm:p-8">
      {/* Ambient Background Glows */}
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-96 w-[38rem] rounded-full bg-[#0077B6]/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-amber-400/10 blur-[110px]" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center animate-page-enter">
        {/* Brand Avatar & Title */}
        <div className="relative mb-4 flex items-center justify-center">
          <div className="pointer-events-none absolute h-24 w-24 rounded-full bg-sky-400/25 blur-2xl animate-logo-aura" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white/10 border border-white/20 backdrop-blur-md shadow-2xl p-3">
            <img
              src="/logo-remove.png"
              alt="Logo ROADIS"
              className="h-full w-full object-contain drop-shadow-md"
            />
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-200 mb-3">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Kabupaten Indramayu
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-white">ROADIS</h1>
        <p className="mt-1.5 text-center text-xs sm:text-sm text-slate-300 max-w-xs leading-relaxed">
          Sistem Pelaporan &amp; Pemantauan Infrastruktur Jalan Berbasis AI &amp; GIS
        </p>

        {/* Portal Selection Cards */}
        <div className="mt-8 w-full space-y-3.5">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="group w-full rounded-2xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.11] hover:border-sky-400/50 backdrop-blur-md p-4 flex items-center justify-between gap-4 text-left transition-all duration-200 hover:-translate-y-0.5 shadow-lg cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-[#0077B6] to-[#023E8A] text-white shadow-md border border-white/15">
                <Globe className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-white group-hover:text-sky-200 transition-colors">
                  Portal Website
                </p>
                <p className="text-xs text-slate-400 truncate">
                  Dashboard Admin Pemdes, Dinas PU &amp; Superadmin
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-5 h-5 shrink-0 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="group w-full rounded-2xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.11] hover:border-amber-300/50 backdrop-blur-md p-4 flex items-center justify-between gap-4 text-left transition-all duration-200 hover:-translate-y-0.5 shadow-lg cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-amber-400 to-amber-600 text-slate-950 shadow-md">
                <Smartphone className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-white group-hover:text-amber-200 transition-colors">
                    Aplikasi Mobile (Android)
                  </p>
                  {latestApkVersion && (
                    <span className="rounded-full bg-emerald-400/20 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                      {latestApkVersion}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 truncate">
                  Scan QR Code untuk unduh APK warga terbaru
                </p>
              </div>
            </div>
            <ChevronRight
              className="w-5 h-5 shrink-0 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all"
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Footer */}
        <div className="mt-10 flex flex-col items-center gap-1 text-center">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            Terintegrasi &amp; Terenkripsi HTTPS
          </p>
          <p className="text-[11px] text-slate-500">
            &copy; {new Date().getFullYear()} ROADIS • Kabupaten Indramayu
          </p>
        </div>
      </div>

      {/* Modal QR Code Aplikasi Mobile */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-page-enter"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border border-white/20 bg-linear-to-b from-[#0D213F] to-[#07152B] p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              aria-label="Tutup modal QR Code"
              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 border border-emerald-400/30 px-3 py-1 text-[11px] font-bold text-emerald-200 mb-3">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Rilis Terbaru {latestApkVersion ?? 'Android APK'}
            </div>

            <h2 className="text-lg font-extrabold text-white">Unduh Aplikasi ROADIS</h2>
            <p className="mt-1 text-xs text-slate-300">
              Arahkan kamera HP Anda ke QR Code di bawah ini untuk mengunduh APK secara langsung.
            </p>

            {/* Scanner Frame QR Code */}
            <div className="relative mx-auto mt-5 inline-flex items-center justify-center p-3">
              <span className="pointer-events-none absolute top-0 left-0 h-5 w-5 rounded-tl-xl border-t-2 border-l-2 border-amber-300" />
              <span className="pointer-events-none absolute top-0 right-0 h-5 w-5 rounded-tr-xl border-t-2 border-r-2 border-sky-300" />
              <span className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 rounded-bl-xl border-b-2 border-l-2 border-sky-300" />
              <span className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 rounded-br-xl border-b-2 border-r-2 border-amber-300" />
              <div className="rounded-2xl bg-white p-3.5 shadow-xl">
                <QRCodeSVG
                  value={MOBILE_APK_LATEST_URL}
                  size={168}
                  level="H"
                  fgColor="#061326"
                  bgColor="#FFFFFF"
                  imageSettings={{
                    src: '/logo-remove.png',
                    height: 36,
                    width: 36,
                    excavate: true,
                  }}
                />
              </div>
            </div>

            <a
              href={MOBILE_APK_LATEST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#0077B6] to-[#005F8D] hover:from-[#0086CE] hover:to-[#0077B6] px-4 py-3 text-xs font-extrabold text-white shadow-lg transition-all hover:-translate-y-0.5"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Unduh APK Langsung
            </a>
          </div>
        </div>
      )}
    </main>
  );
}
