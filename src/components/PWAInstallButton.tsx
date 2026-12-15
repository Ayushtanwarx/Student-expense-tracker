import { Download, Smartphone, WifiOff } from 'lucide-react';
import React, { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

/**
 * In-app PWA Install Button handling Chromium beforeinstallprompt and iOS Safari instructions.
 * Automatically hides itself when already running in standalone installed mode.
 */
export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'card' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <p className="text-xs font-medium text-violet-700">
          StudentSpend is installed on this device.
        </p>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[42px] inline-flex items-center gap-2 rounded-2xl bg-violet-600 hover:bg-violet-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors whitespace-nowrap"
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[42px] inline-flex items-center gap-2 rounded-xl liquid-glass-pill px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-white/80 transition-colors whitespace-nowrap"
        >
          <Smartphone className="w-4 h-4" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 backdrop-blur-md p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-sm rounded-3xl liquid-glass-modal p-6">
              <h3 className="text-base font-bold text-slate-900">
                Install StudentSpend on iPhone / iPad
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-slate-700 list-decimal list-inside">
                <li>
                  Tap the <strong>Share</strong> button in your Safari toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to launch StudentSpend like a native app.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl liquid-glass-pill text-sm font-semibold text-slate-800 hover:bg-white/80"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (variant === 'card') {
    return (
      <p className="text-xs text-slate-600">
        Open in Chrome, Edge, or Safari on mobile and choose &ldquo;Install app&rdquo; or &ldquo;Add to Home Screen&rdquo; to use offline.
      </p>
    );
  }

  return null;
};

/**
 * Non-intrusive indicator when the browser goes offline.
 */
export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-24 md:bottom-4 left-4 z-40 flex items-center gap-2 rounded-2xl bg-amber-600/90 backdrop-blur-xl border border-amber-300/60 px-3 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>Offline — Saved locally in browser</span>
    </div>
  );
};
