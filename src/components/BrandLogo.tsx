import React, { useId } from 'react';

interface BrandLogoProps {
  size?: number;
  withTile?: boolean;
  className?: string;
}

/**
 * StudentSpend brand mark matching the frosted cream-to-gold wallet & coin logo.
 * Uses unique SVG gradient IDs per instance so multiple logos on one page never collide.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 36,
  withTile = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const coinId = `ss-coin-${uid}`;
  const flapId = `ss-flap-${uid}`;
  const bodyId = `ss-body-${uid}`;
  const shadowId = `ss-clasp-${uid}`;

  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={withTile ? 'drop-shadow-[0_4px_10px_rgba(217,119,6,0.22)]' : className}
    >
      <defs>
        <radialGradient id={coinId} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#FFE84D" />
          <stop offset="55%" stopColor="#FFD000" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
        <linearGradient id={flapId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF5" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#FFEC9E" stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={bodyId} x1="8%" y1="92%" x2="92%" y2="8%">
          <stop offset="0%" stopColor="#FFFDF2" />
          <stop offset="46%" stopColor="#FFF5C0" />
          <stop offset="76%" stopColor="#FFD814" />
          <stop offset="100%" stopColor="#FFB800" />
        </linearGradient>
        <filter id={shadowId} x="-45%" y="-35%" width="190%" height="190%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#D97706" floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Peeking Golden Coin */}
      <circle cx="74" cy="43" r="28" fill={`url(#${coinId})`} />
      <circle cx="74" cy="43" r="27" stroke="#FFFBEB" strokeWidth="1.2" strokeOpacity="0.55" />

      {/* Back Wallet Flap */}
      <path
        d="M17 42C17 34.5 22.8 29 30.2 29L55.5 27.5C61 27.2 65.2 31 66 36.8L17 44V42Z"
        fill={`url(#${flapId})`}
      />

      {/* Frosted Cream-to-Gold Wallet Body */}
      <rect
        x="16"
        y="35"
        width="79"
        height="61"
        rx="11"
        fill={`url(#${bodyId})`}
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeOpacity="0.78"
      />

      {/* Specular Top Edge Reflection */}
      <path
        d="M27 36.2H84"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />

      {/* White Circular Clasp */}
      <circle cx="80.5" cy="65.5" r="7" fill="#FFFFFF" filter={`url(#${shadowId})`} />
    </svg>
  );

  if (!withTile) {
    return svg;
  }

  return (
    <div
      className={`inline-flex items-center justify-center rounded-2xl bg-white/75 backdrop-blur-xl border border-white/85 shadow-[0_8px_22px_-6px_rgba(124,58,237,0.18),inset_0_1px_1px_rgba(255,255,255,0.95)] shrink-0 ${className}`}
      style={{ width: size + 14, height: size + 14 }}
    >
      {svg}
    </div>
  );
};
