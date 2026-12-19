import React from 'react';
import appLogoImg from '../assets/app-logo.png';

interface BrandLogoProps {
  size?: number;
  withTile?: boolean;
  className?: string;
}

/**
 * StudentSpend brand icon using the bundled, seamless pure-white glossy golden wallet app icon.
 * Content-hashed via Vite bundling so mobile browsers never serve stale or black-edged assets.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 36,
  withTile = false,
  className = '',
}) => {
  const frameSize = withTile ? size + 12 : size;

  return (
    <div
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-[24%] bg-white border border-white/90 shadow-[0_8px_22px_-6px_rgba(217,119,6,0.28),inset_0_1px_1px_rgba(255,255,255,0.95)] shrink-0 ${className}`}
      style={{ width: frameSize, height: frameSize }}
    >
      <img
        src={appLogoImg}
        alt="StudentSpend logo"
        draggable={false}
        className="w-full h-full object-cover pointer-events-none select-none block"
      />
    </div>
  );
};
