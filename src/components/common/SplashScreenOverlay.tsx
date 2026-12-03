import React, { useEffect, useState } from 'react';

export function SplashScreenOverlay(): React.JSX.Element | null {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 1400);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, 1750);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-9999 flex flex-col items-center justify-center bg-linear-to-br from-[#0077B6] via-[#005F8D] to-[#023E8A] text-white transition-opacity duration-350 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden="true"
    >
      <div className="relative flex items-center justify-center">
        <div className="pointer-events-none absolute h-28 w-64 rounded-full bg-sky-200/25 blur-3xl animate-logo-aura" />
        <img
          src="/Logo-ROADIS.png"
          alt="Logo ROADIS"
          className="relative h-28 sm:h-32 w-auto object-contain animate-logo-splash logo-brand-shadow"
        />
      </div>

      <p className="mt-3 text-xs sm:text-sm font-medium tracking-wide text-white/85">
        Panel Kendali Infrastruktur Jalan • Indramayu
      </p>

      <div className="mt-5 h-1.5 w-40 overflow-hidden rounded-full bg-white/20">
        <div className="h-full w-2/5 rounded-full bg-linear-to-r from-sky-200 via-white to-sky-200 animate-loading-sweep" />
      </div>
    </div>
  );
}
