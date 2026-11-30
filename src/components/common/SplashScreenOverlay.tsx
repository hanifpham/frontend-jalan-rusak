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
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-br from-[#0077B6] via-[#005F8D] to-[#023E8A] text-white transition-opacity duration-350 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden="true"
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
        Panel Kendali Infrastruktur Jalan • Indramayu
      </p>

      <div className="mt-5 h-1 w-36 overflow-hidden rounded-full bg-white/20">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-white" />
      </div>
    </div>
  );
}
