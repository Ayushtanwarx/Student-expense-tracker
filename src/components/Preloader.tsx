import { Wallet } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

interface PreloaderProps {
  onDone: () => void;
}

/**
 * Branded splash preloader shown before profile login / dashboard.
 * Displays the StudentSpend logo mark, name, and smooth loading bar.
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
      className={`fixed inset-0 z-[100] bg-[#F6F5FA] flex flex-col items-center justify-center px-6 transition-all duration-350 ease-out ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle purple ambient glow behind logo */}
      <div
        aria-hidden="true"
        className="absolute w-72 h-72 rounded-full bg-gradient-to-br from-violet-300/35 via-purple-200/30 to-transparent blur-3xl pointer-events-none"
      />

      <div
        className={`relative flex flex-col items-center text-center transition-all duration-500 ease-out ${
          entered ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-3 scale-95'
        }`}
      >
        {/* App Logo Mark */}
        <div className="relative mb-5">
          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-[30px] bg-gradient-to-br from-[#6D28D9] to-[#A78BFA] opacity-20 blur-md"
          />
          <div className="relative w-22 h-22 rounded-[26px] bg-gradient-to-br from-[#6D28D9] via-[#8B5CF6] to-[#A78BFA] text-white flex items-center justify-center shadow-2xl shadow-violet-500/35 border border-white/40">
            <Wallet className="w-10 h-10 drop-shadow-sm" />
          </div>
        </div>

        {/* App Name & Subtitle */}
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          StudentSpend
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm font-medium text-slate-500">
          Smart Student Wallet &amp; Budget Tracker
        </p>

        {/* Smooth Progress Indicator */}
        <div className="mt-7 w-44 h-1.5 rounded-full bg-purple-100 overflow-hidden">
          <div
            className="h-full w-full rounded-full bg-gradient-to-r from-[#6D28D9] via-[#8B5CF6] to-[#A855F7] origin-left transition-transform duration-[1250ms] ease-out"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>
    </div>
  );
};
