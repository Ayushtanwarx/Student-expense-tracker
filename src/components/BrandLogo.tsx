import React from 'react';

interface BrandLogoProps {
  size?: number;
  withTile?: boolean;
  className?: string;
}

const APP_ICON_SRC = '/assets/aistudio/Glossy_Golden_Wallet_App_Icon_7e254cf4.png';

/**
 * StudentSpend brand icon using the user's glossy golden wallet app icon asset.
 * Crops cleanly inside the glossy white squircle so no outer dark border shows on light glass surfaces.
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
        src={APP_ICON_SRC}
        alt="StudentSpend logo"
        draggable={false}
        className="w-full h-full object-cover scale-[1.64] translate-y-[4.4%] pointer-events-none select-none"
      />
    </div>
  );
};
