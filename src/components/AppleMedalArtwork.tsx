import React, { useId } from 'react';
import { BadgeId } from '../types/expense';

export type MedalShape = 'hexagon' | 'circle' | 'banner';

export function getMedalShape(badgeId: BadgeId): MedalShape {
  switch (badgeId) {
    case 'welcome_join':
    case 'streak_3':
    case 'streak_7':
      return 'hexagon';
    case 'goal_getter':
    case 'budget_guardian':
      return 'banner';
    case 'first_step':
    case 'monthly_goal':
    case 'bill_splitter':
    default:
      return 'circle';
  }
}

interface AppleMedalFrontProps {
  badgeId: BadgeId;
  unlocked: boolean;
  className?: string;
}

const HEX_PATH =
  'M 100 12 C 110 12 162 40 172 52 C 180 61 180 139 172 148 C 162 160 110 188 100 188 C 90 188 38 160 28 148 C 20 139 20 61 28 52 C 38 40 90 12 100 12 Z';

const BANNER_PATH =
  'M 42 20 Q 100 13 158 20 Q 170 22 170 35 L 170 158 Q 170 171 157 165 L 105 141 Q 100 138 95 141 L 43 165 Q 30 171 30 158 L 30 35 Q 30 22 42 20 Z';

/**
 * High-craft sculpted 3D cloisonné enamel + brushed-chrome SVG medals
 * modeled directly on Apple Fitness achievement awards.
 * Locked medals render as recessed brushed-gunmetal / wireframe outlines.
 */
export const AppleMedalFrontArtwork: React.FC<AppleMedalFrontProps> = ({
  badgeId,
  unlocked,
  className = 'w-full h-full',
}) => {
  const uid = useId().replace(/:/g, '');
  const shape = getMedalShape(badgeId);

  const rimId = `rim-${uid}`;
  const goldRimId = `grim-${uid}`;
  const glossId = `gloss-${uid}`;
  const clipId = `clip-${uid}`;
  const wireId = `wire-${uid}`;
  const darkDiscId = `dark-${uid}`;

  // Palette per badge (bright Apple enamel tones)
  const renderEnamelContent = () => {
    switch (badgeId) {
      // 1. Welcome Member — Rounded Hexagon with Mint/Teal & Coral Interlocking Ribbon (Free Join Gift)
      case 'welcome_join':
        if (!unlocked) {
          return (
            <g stroke={`url(#${wireId})`} strokeWidth="2.8" fill="none" strokeLinecap="round">
              <path d={HEX_PATH} />
              <circle cx="76" cy="100" r="30" />
              <circle cx="124" cy="100" r="30" />
              <circle cx="76" cy="100" r="14" />
              <circle cx="124" cy="100" r="14" />
            </g>
          );
        }
        return (
          <g>
            <g clipPath={`url(#${clipId})`}>
              {/* Vibrant Mint-Teal & Cream Enamel Base */}
              <rect x="0" y="0" width="200" height="200" fill={`url(#enamel-teal-${uid})`} />
              <path d="M 0 0 L 200 140 L 200 0 Z" fill={`url(#enamel-cream-${uid})`} opacity="0.92" />
              {/* Cloisonné Divider */}
              <path
                d="M 18 14 L 188 134"
                stroke={`url(#${rimId})`}
                strokeWidth="4.5"
                fill="none"
              />
              {/* Twin Interlocking Welcome Rings */}
              <circle
                cx="78"
                cy="104"
                r="28"
                fill="none"
                stroke={`url(#${rimId})`}
                strokeWidth="17"
              />
              <circle
                cx="78"
                cy="104"
                r="28"
                fill="none"
                stroke={`url(#enamel-pink-${uid})`}
                strokeWidth="11.5"
              />
              <circle
                cx="122"
                cy="96"
                r="28"
                fill="none"
                stroke={`url(#${rimId})`}
                strokeWidth="17"
              />
              <circle
                cx="122"
                cy="96"
                r="28"
                fill="none"
                stroke={`url(#enamel-cyan-${uid})`}
                strokeWidth="11.5"
              />
            </g>
            <path d={HEX_PATH} fill="none" stroke={`url(#${rimId})`} strokeWidth="9" />
          </g>
        );

      // 2. First Expense — Concentric Rings Disc (like "New Move Record" Apple medal)
      case 'first_step':
        if (!unlocked) {
          return (
            <g stroke={`url(#${wireId})`} strokeWidth="2.8" fill="none">
              <circle cx="100" cy="100" r="82" />
              <circle cx="100" cy="100" r="61" />
              <circle cx="100" cy="100" r="41" />
              <circle cx="100" cy="100" r="22" />
              <circle cx="100" cy="100" r="8" fill="#1E293B" />
            </g>
          );
        }
        return (
          <g>
            {/* Outer Hot-Pink/Violet Ring */}
            <circle cx="100" cy="100" r="82" fill={`url(#enamel-pink-${uid})`} />
            <circle cx="100" cy="100" r="82" fill="none" stroke={`url(#${rimId})`} strokeWidth="8.5" />
            {/* Stepped Brushed Silver Ring */}
            <circle cx="100" cy="100" r="61" fill={`url(#enamel-silver-${uid})`} stroke={`url(#${rimId})`} strokeWidth="4.5" />
            {/* Inner Violet/Cream Ring */}
            <circle cx="100" cy="100" r="42" fill={`url(#enamel-violet-${uid})`} stroke={`url(#${rimId})`} strokeWidth="4.5" />
            {/* Inner Steel Hub */}
            <circle cx="100" cy="100" r="24" fill={`url(#enamel-silver-${uid})`} stroke={`url(#${rimId})`} strokeWidth="3.5" />
            {/* Deep Center Pin */}
            <circle cx="100" cy="100" r="9" fill="#0F172A" stroke={`url(#${rimId})`} strokeWidth="2.5" />
          </g>
        );

      // 3. Monthly Goal Master — Overlapping Cyan & Cream Disc with Champagne Gold Rim (like "100 Move Goals")
      case 'monthly_goal':
        if (!unlocked) {
          return (
            <g stroke={`url(#${wireId})`} strokeWidth="2.8" fill="none">
              <circle cx="100" cy="100" r="82" />
              <line x1="64" y1="30" x2="64" y2="170" />
              <circle cx="96" cy="100" r="38" />
              <circle cx="128" cy="100" r="34" />
            </g>
          );
        }
        return (
          <g>
            <g clipPath={`url(#${clipId})`}>
              <rect x="0" y="0" width="200" height="200" fill={`url(#enamel-cream-${uid})`} />
              <circle
                cx="102"
                cy="100"
                r="45"
                fill={`url(#enamel-cyan-${uid})`}
                stroke={`url(#${goldRimId})`}
                strokeWidth="4.5"
              />
              <circle
                cx="132"
                cy="100"
                r="38"
                fill={`url(#enamel-sky-${uid})`}
                stroke={`url(#${goldRimId})`}
                strokeWidth="4.5"
              />
              <line
                x1="62"
                y1="16"
                x2="62"
                y2="184"
                stroke={`url(#${goldRimId})`}
                strokeWidth="5"
              />
              <circle
                cx="96"
                cy="100"
                r="26"
                fill="none"
                stroke={`url(#${goldRimId})`}
                strokeWidth="4"
              />
            </g>
            <circle cx="100" cy="100" r="82" fill="none" stroke={`url(#${goldRimId})`} strokeWidth="9.5" />
          </g>
        );

      // 4. Goal Achiever — Ribbon Banner with Coral-Orange Overlapping Circles (like "Move Goal 200%")
      case 'goal_getter':
        if (!unlocked) {
          return (
            <g stroke={`url(#${wireId})`} strokeWidth="2.8" fill="none">
              <path d={BANNER_PATH} />
              <circle cx="90" cy="78" r="32" />
              <circle cx="118" cy="96" r="30" />
              <path d="M 30 120 Q 82 95 148 158" />
            </g>
          );
        }
        return (
          <g>
            <g clipPath={`url(#${clipId})`}>
              <rect x="0" y="0" width="200" height="200" fill={`url(#enamel-cream-${uid})`} />
              <circle
                cx="116"
                cy="92"
                r="36"
                fill={`url(#enamel-orange-${uid})`}
                stroke={`url(#${rimId})`}
                strokeWidth="4.5"
              />
              <circle
                cx="84"
                cy="74"
                r="31"
                fill={`url(#enamel-amber-${uid})`}
                fillOpacity="0.88"
                stroke={`url(#${rimId})`}
                strokeWidth="4.5"
              />
              <path
                d="M 26 122 Q 82 96 156 164"
                fill="none"
                stroke={`url(#${rimId})`}
                strokeWidth="4.5"
              />
              <circle
                cx="64"
                cy="78"
                r="26"
                fill="none"
                stroke={`url(#${rimId})`}
                strokeWidth="4"
              />
            </g>
            <path d={BANNER_PATH} fill="none" stroke={`url(#${rimId})`} strokeWidth="8.5" strokeLinejoin="round" />
          </g>
        );

      // 5. 3-Day Flame — Faceted Hexagon (like "Perfect Week")
      case 'streak_3':
        if (!unlocked) {
          return (
            <g stroke={`url(#${wireId})`} strokeWidth="2.8" fill="none">
              <path d={HEX_PATH} />
              <path d="M 24 72 L 108 112 L 174 52" />
              <path d="M 108 112 L 66 172" />
              <path d="M 108 112 L 146 164" />
            </g>
          );
        }
        return (
          <g>
            <g clipPath={`url(#${clipId})`}>
              <rect x="0" y="0" width="200" height="200" fill={`url(#enamel-cream-${uid})`} />
              <path d="M 10 10 L 185 10 L 178 62 L 106 112 L 18 76 Z" fill={`url(#enamel-pink-${uid})`} />
              <path d="M 106 112 L 178 62 L 185 185 L 144 176 Z" fill={`url(#enamel-orange-${uid})`} opacity="0.22" />
              <path
                d="M 18 76 L 106 112 L 178 62 M 106 112 L 64 176 M 106 112 L 144 176"
                fill="none"
                stroke={`url(#${rimId})`}
                strokeWidth="4.8"
                strokeLinejoin="round"
              />
            </g>
            <path d={HEX_PATH} fill="none" stroke={`url(#${rimId})`} strokeWidth="9" />
          </g>
        );

      // 6. Week Warrior — Iconic Lime & Pink Infinity Hexagon (directly matching Screenshot 4!)
      case 'streak_7':
        if (!unlocked) {
          return (
            <g stroke={`url(#${wireId})`} strokeWidth="2.8" fill="none">
              <path d={HEX_PATH} />
              <path d="M 46 114 C 46 92 78 90 98 102 C 118 114 154 112 154 88 C 154 66 122 64 102 86 C 82 108 46 136 46 114 Z" />
              <circle cx="72" cy="112" r="14" />
              <circle cx="128" cy="88" r="14" />
            </g>
          );
        }
        return (
          <g>
            <g clipPath={`url(#${clipId})`}>
              <rect x="0" y="0" width="200" height="200" fill={`url(#enamel-lime-${uid})`} />
              {/* Diagonal Infinity Loop Track */}
              <g transform="rotate(-19 100 100)">
                {/* Outer Silver Cloisonné Rim */}
                <path
                  d="M 62 72 A 28 28 0 1 0 62 128 C 82 128 92 100 100 100 C 108 100 118 72 138 72 A 28 28 0 1 1 138 128 C 118 128 108 100 100 100 C 92 100 82 72 62 72 Z"
                  fill="none"
                  stroke={`url(#${rimId})`}
                  strokeWidth="23"
                  strokeLinejoin="round"
                />
                {/* Hot-Pink Glossy Enamel Ribbon */}
                <path
                  d="M 62 72 A 28 28 0 1 0 62 128 C 82 128 92 100 100 100 C 108 100 118 72 138 72 A 28 28 0 1 1 138 128 C 118 128 108 100 100 100 C 92 100 82 72 62 72 Z"
                  fill="none"
                  stroke={`url(#enamel-pink-${uid})`}
                  strokeWidth="15"
                  strokeLinejoin="round"
                />
              </g>
            </g>
            <path d={HEX_PATH} fill="none" stroke={`url(#${rimId})`} strokeWidth="9" />
          </g>
        );

      // 7. Budget Guardian — Ribbon Banner with Triple Emerald & Cream Arcs (like "Move Goal 300%")
      case 'budget_guardian':
        if (!unlocked) {
          return (
            <g stroke={`url(#${wireId})`} strokeWidth="2.8" fill="none">
              <path d={BANNER_PATH} />
              <circle cx="80" cy="84" r="28" />
              <circle cx="112" cy="76" r="28" />
              <circle cx="122" cy="112" r="26" />
            </g>
          );
        }
        return (
          <g>
            <g clipPath={`url(#${clipId})`}>
              <rect x="0" y="0" width="200" height="200" fill={`url(#enamel-cream-${uid})`} />
              <circle
                cx="126"
                cy="112"
                r="32"
                fill={`url(#enamel-emerald-${uid})`}
                stroke={`url(#${rimId})`}
                strokeWidth="4.5"
              />
              <circle
                cx="104"
                cy="72"
                r="30"
                fill={`url(#enamel-teal-${uid})`}
                fillOpacity="0.9"
                stroke={`url(#${rimId})`}
                strokeWidth="4.5"
              />
              <circle
                cx="74"
                cy="90"
                r="26"
                fill={`url(#enamel-cream-${uid})`}
                fillOpacity="0.82"
                stroke={`url(#${rimId})`}
                strokeWidth="4.5"
              />
            </g>
            <path d={BANNER_PATH} fill="none" stroke={`url(#${rimId})`} strokeWidth="8.5" strokeLinejoin="round" />
          </g>
        );

      // 8. Fair Splitter — Twin-Arc Cobalt & Sky Circular Medal
      case 'bill_splitter':
      default:
        if (!unlocked) {
          return (
            <g stroke={`url(#${wireId})`} strokeWidth="2.8" fill="none">
              <circle cx="100" cy="100" r="82" />
              <circle cx="82" cy="100" r="34" />
              <circle cx="118" cy="100" r="34" />
            </g>
          );
        }
        return (
          <g>
            <g clipPath={`url(#${clipId})`}>
              <rect x="0" y="0" width="200" height="200" fill={`url(#enamel-silver-${uid})`} />
              <circle
                cx="82"
                cy="100"
                r="39"
                fill={`url(#enamel-indigo-${uid})`}
                stroke={`url(#${rimId})`}
                strokeWidth="4.5"
              />
              <circle
                cx="118"
                cy="100"
                r="39"
                fill={`url(#enamel-sky-${uid})`}
                fillOpacity="0.88"
                stroke={`url(#${rimId})`}
                strokeWidth="4.5"
              />
              <circle
                cx="100"
                cy="100"
                r="18"
                fill={`url(#enamel-cream-${uid})`}
                stroke={`url(#${rimId})`}
                strokeWidth="4"
              />
            </g>
            <circle cx="100" cy="100" r="82" fill="none" stroke={`url(#${rimId})`} strokeWidth="9" />
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        {/* Sculpted Brushed Silver / Chrome Rim */}
        <linearGradient id={rimId} x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="22%" stopColor="#CBD5E1" />
          <stop offset="48%" stopColor="#F8FAFC" />
          <stop offset="72%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>

        {/* Champagne Gold Rim (for Monthly Goal Master) */}
        <linearGradient id={goldRimId} x1="10%" y1="10%" x2="90%" y2="90%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="28%" stopColor="#EAB308" />
          <stop offset="52%" stopColor="#FEF08A" />
          <stop offset="78%" stopColor="#CA8A04" />
          <stop offset="100%" stopColor="#FDE047" />
        </linearGradient>

        {/* Locked Wireframe Gunmetal */}
        <linearGradient id={wireId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#64748B" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#475569" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#334155" stopOpacity="0.85" />
        </linearGradient>

        <radialGradient id={darkDiscId} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0F172A" />
        </radialGradient>

        {/* Enamel Gradients */}
        <linearGradient id={`enamel-cream-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="55%" stopColor="#F5EFE2" />
          <stop offset="100%" stopColor="#E7DEC8" />
        </linearGradient>
        <linearGradient id={`enamel-silver-${uid}`} x1="10%" y1="10%" x2="90%" y2="90%">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="50%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={`enamel-pink-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FF5F9E" />
          <stop offset="50%" stopColor="#F42A69" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
        <linearGradient id={`enamel-lime-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#D9F94B" />
          <stop offset="55%" stopColor="#B4EA29" />
          <stop offset="100%" stopColor="#84CC16" />
        </linearGradient>
        <linearGradient id={`enamel-teal-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#5EEAD4" />
          <stop offset="55%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id={`enamel-emerald-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="60%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={`enamel-cyan-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#5BE8FF" />
          <stop offset="60%" stopColor="#10C8FF" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={`enamel-sky-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="60%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={`enamel-violet-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="55%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
        <linearGradient id={`enamel-indigo-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="55%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#3730A3" />
        </linearGradient>
        <linearGradient id={`enamel-orange-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FF8647" />
          <stop offset="55%" stopColor="#FA5324" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
        <linearGradient id={`enamel-amber-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="60%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>

        {/* Top Specular Gloss Reflection */}
        <linearGradient id={glossId} x1="18%" y1="5%" x2="72%" y2="75%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Silhouette Clip Path */}
        <clipPath id={clipId}>
          {shape === 'hexagon' && <path d={HEX_PATH} />}
          {shape === 'banner' && <path d={BANNER_PATH} />}
          {shape === 'circle' && <circle cx="100" cy="100" r="82" />}
        </clipPath>
      </defs>

      {/* Locked subtle recessed backdrop for wireframe visibility */}
      {!unlocked && (
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="0" width="200" height="200" fill={`url(#${darkDiscId})`} opacity="0.12" />
        </g>
      )}

      {renderEnamelContent()}

      {/* Specular Glossy Top Sheen */}
      {unlocked && (
        <g clipPath={`url(#${clipId})`} pointerEvents="none">
          <ellipse cx="76" cy="52" rx="76" ry="42" fill={`url(#${glossId})`} transform="rotate(-18 76 52)" />
        </g>
      )}
    </svg>
  );
};

interface AppleMedalBackProps {
  badgeId: BadgeId;
  unlocked: boolean;
  ownerName: string;
  earnedDateLong: string;
  className?: string;
}

/**
 * Brushed-titanium / anodized aluminum reverse face matching Apple Fitness medals:
 * Diagonal anisotropic metallic sheen, crisp thin bevel edge, and centered engraving:
 * "EARNED BY <NAME> / ON <DATE>" + engraved StudentSpend wallet mark below.
 */
export const AppleMedalBackArtwork: React.FC<AppleMedalBackProps> = ({
  badgeId,
  unlocked,
  ownerName,
  earnedDateLong,
  className = 'w-full h-full',
}) => {
  const uid = useId().replace(/:/g, '');
  const shape = getMedalShape(badgeId);

  const metalBackId = `back-metal-${uid}`;
  const rimId = `back-rim-${uid}`;
  const clipId = `back-clip-${uid}`;

  const renderShape = (fill: string, stroke?: string, strokeWidth = 0) => {
    if (shape === 'hexagon') {
      return (
        <path
          d={HEX_PATH}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    if (shape === 'banner') {
      return (
        <path
          d={BANNER_PATH}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
      );
    }
    return <circle cx="100" cy="100" r="82" fill={fill} stroke={stroke} strokeWidth={strokeWidth} />;
  };

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        {/* Anisotropic Brushed Titanium / Silver Sheen (exact match to Apple Fitness back) */}
        <linearGradient id={metalBackId} x1="8%" y1="12%" x2="92%" y2="88%">
          <stop offset="0%" stopColor={unlocked ? '#6B7280' : '#475569'} />
          <stop offset="28%" stopColor={unlocked ? '#94A3B8' : '#64748B'} />
          <stop offset="48%" stopColor={unlocked ? '#E2E8F0' : '#94A3B8'} />
          <stop offset="68%" stopColor={unlocked ? '#64748B' : '#475569'} />
          <stop offset="100%" stopColor={unlocked ? '#334155' : '#1E293B'} />
        </linearGradient>

        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#94A3B8" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0.9" />
        </linearGradient>

        <clipPath id={clipId}>
          {shape === 'hexagon' && <path d={HEX_PATH} />}
          {shape === 'banner' && <path d={BANNER_PATH} />}
          {shape === 'circle' && <circle cx="100" cy="100" r="82" />}
        </clipPath>
      </defs>

      {/* Main Brushed Metal Back Plate */}
      {renderShape(`url(#${metalBackId})`, `url(#${rimId})`, 4)}

      {/* Subtle Radial Brushed Highlight */}
      <g clipPath={`url(#${clipId})`} pointerEvents="none">
        <ellipse
          cx="104"
          cy="94"
          rx="95"
          ry="44"
          fill="#FFFFFF"
          opacity="0.14"
          transform="rotate(-38 104 94)"
        />
      </g>

      {/* Engraved Typography: EARNED BY <NAME> / ON <DATE> */}
      <g textAnchor="middle" fill="#FFFFFF" opacity={unlocked ? 0.94 : 0.72}>
        <text
          x="100"
          y="78"
          fontSize="10.5"
          fontWeight="700"
          letterSpacing="0.8"
          style={{ fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif' }}
        >
          {`EARNED BY ${ownerName.toUpperCase().slice(0, 14)}`}
        </text>
        <text
          x="100"
          y="96"
          fontSize="10"
          fontWeight="700"
          letterSpacing="0.8"
          style={{ fontFamily: 'Plus Jakarta Sans, system-ui, sans-serif' }}
        >
          {unlocked ? `ON ${earnedDateLong.toUpperCase()}` : 'UNLOCK THIS BADGE'}
        </text>
      </g>

      {/* Engraved StudentSpend Wallet Emblem at Bottom (replaces Apple icon) */}
      <g transform="translate(89, 118)" opacity={unlocked ? 0.92 : 0.65}>
        <rect x="2" y="2" width="18" height="14" rx="4.5" fill="#FFFFFF" />
        <circle cx="17.5" cy="1.5" r="5" fill="#FFFFFF" opacity="0.72" />
        <circle cx="15.5" cy="9" r="2.2" fill="#475569" />
      </g>
    </svg>
  );
};
