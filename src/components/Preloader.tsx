import React, { useEffect, useRef, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface PreloaderProps {
  onDone: () => void;
}

/**
 * Branded iOS Liquid Glass splash preloader shown before profile login / dashboard.
 * Displays the golden frosted-wallet StudentSpend logo, name, and specular progress bar.
 */
export const Preloader: React.FC<PreloaderProps> = ({ onDone }) => {
  const [entered, setEntered] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const enterRaf = requestAnimationFrame(() => {
      setEntered(true);
      setProgress(100);
    });

    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 1350);

    const doneTimer = setTimeout(() => {
      onDoneRef.current();
    }, 1720);

    return () => {
      cancelAnimationFrame(enterRaf);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  return (
    <div
      role="status"
      aria-label="Loading StudentSpend"
      className={`fixed inset-0 z-[100] liquid-bg-mesh flex flex-col items-center justify-center px-6 transition-all duration-350 ease-out ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle golden & violet ambient aura behind the glass logo */}
      <div
        aria-hidden="true"
        className="absolute w-80 h-80 rounded-full bg-gradient-to-br from-amber-300/35 via-violet-300/30 to-sky-200/30 blur-3xl pointer-events-none"
      />

      <div
        className={`relative flex flex-col items-center text-center transition-all duration-500 ease-out ${
          entered ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-3 scale-95'
        }`}
      >
        {/* Refractive iOS Liquid Glass Logo Tile */}
        <div className="relative mb-5">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-[34px] bg-gradient-to-br from-amber-300/35 via-white/40 to-violet-400/25 blur-xl"
          />
          <div className="relative w-24 h-24 rounded-[28px] liquid-glass-strong p-1.5 flex items-center justify-center">
            <BrandLogo size={82} className="rounded-[22px]" />
          </div>
        </div>

        {/* App Name & Subtitle */}
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          StudentSpend
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm font-medium text-slate-600">
          Smart Student Wallet &amp; Budget Tracker
        </p>

        {/* Liquid Glass Progress Track */}
        <div className="mt-7 w-48 h-2 rounded-full liquid-glass-pill p-0.5 overflow-hidden">
          <div
            className="h-full w-full rounded-full bg-gradient-to-r from-[#F59E0B] via-[#8B5CF6] to-[#6D28D9] origin-left transition-transform duration-[1250ms] ease-out"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>
    </div>
  );
};
