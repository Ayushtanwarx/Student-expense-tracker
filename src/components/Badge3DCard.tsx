import { Rotate3d, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { BadgeDefinition, EarnedBadgeRecord } from '../types/expense';
import { formatMonthLabel } from '../utils/formatters';
import {
  AppleMedalBackArtwork,
  AppleMedalFrontArtwork,
  getMedalShape,
} from './AppleMedalArtwork';

interface AppleMedal3DStageProps {
  badge: BadgeDefinition;
  unlocked: boolean;
  ownerName: string;
  earnedDateLong: string;
  sizeClass?: string;
  interactiveDrag?: boolean;
  defaultAngleY?: number;
}

/**
 * Interactive 3D Apple-style medal stage with:
 * - Pointer drag / swipe to spin 360° in 3D space (just like Apple Fitness awards)
 * - Tap button or double-tap/toggle to flip cleanly 180° between Front and Brushed-Titanium Back
 * - Multi-slice metallic edge bezel visible during rotation
 */
export const AppleMedal3DStage: React.FC<AppleMedal3DStageProps> = ({
  badge,
  unlocked,
  ownerName,
  earnedDateLong,
  sizeClass = 'w-52 h-52 sm:w-56 sm:h-56',
  interactiveDrag = true,
  defaultAngleY = 0,
}) => {
  const [rotY, setRotY] = useState(defaultAngleY);
  const [rotX, setRotX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{
    x: number;
    y: number;
    startRotY: number;
    startRotX: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    setRotY(defaultAngleY);
    setRotX(0);
  }, [badge.id, defaultAngleY]);

  const shape = getMedalShape(badge.id);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveDrag) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      startRotY: rotY,
      startRotX: rotX,
      moved: false,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveDrag || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragStartRef.current.moved = true;
    }
    setRotY(dragStartRef.current.startRotY + dx * 0.95);
    setRotX(Math.max(-24, Math.min(24, dragStartRef.current.startRotX - dy * 0.35)));
  };

  const handlePointerUp = () => {
    if (!interactiveDrag || !dragStartRef.current) return;
    const wasTap = !dragStartRef.current.moved;
    dragStartRef.current = null;
    setIsDragging(false);
    setRotX(0);
    if (wasTap) {
      // Snap cleanly to the opposite face (front <-> brushed-metal back)
      setRotY((curr) => {
        const norm = ((curr % 360) + 360) % 360;
        const showingBack = norm > 90 && norm < 270;
        const nearestTurn = Math.round(curr / 360) * 360;
        return showingBack ? nearestTurn : nearestTurn + 180;
      });
    }
  };

  const normY = ((rotY % 360) + 360) % 360;
  const isShowingBack = normY > 90 && normY < 270;

  const flipToggle = () => {
    const nearestTurn = Math.round(rotY / 360) * 360;
    setRotX(0);
    setRotY(isShowingBack ? nearestTurn : nearestTurn + 180);
  };

  // Edge metallic core shape for 3D thickness slices
  const edgeRadiusClass =
    shape === 'circle' ? 'rounded-full' : shape === 'hexagon' ? 'rounded-[38%]' : 'rounded-3xl';

  return (
    <div className="flex flex-col items-center gap-3 select-none">
      <div
        className={`badge-3d-scene relative ${sizeClass} touch-none ${
          interactiveDrag ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragStartRef.current = null;
          setIsDragging(false);
          setRotX(0);
        }}
      >
        {/* Soft Ground Contact Shadow */}
        <div
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-3/4 h-5 rounded-full bg-slate-900/20 blur-md pointer-events-none"
          aria-hidden="true"
        />

        <div
          className={`relative w-full h-full ${
            isDragging ? '' : 'transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
          }`}
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          }}
        >
          {/* Front Face */}
          <div
            className="badge-3d-face absolute inset-0 drop-shadow-[0_14px_24px_rgba(15,23,42,0.22)]"
            style={{ transform: 'translateZ(4px)' }}
          >
            <AppleMedalFrontArtwork badgeId={badge.id} unlocked={unlocked} />
          </div>

          {/* Mid Metallic Rim Slices for Real 3D Coin Depth */}
          {[-2, 0, 2].map((zOffset) => (
            <div
              key={zOffset}
              aria-hidden="true"
              className={`absolute inset-[10%] ${edgeRadiusClass} bg-gradient-to-b from-slate-200 via-slate-400 to-slate-600 opacity-75 pointer-events-none`}
              style={{ transform: `translateZ(${zOffset}px)` }}
            />
          ))}

          {/* Back Face: Brushed-Titanium Engraved Plate */}
          <div
            className="badge-3d-face badge-3d-back absolute inset-0 drop-shadow-[0_14px_24px_rgba(15,23,42,0.26)]"
            style={{ transform: 'rotateY(180deg) translateZ(4px)' }}
          >
            <AppleMedalBackArtwork
              badgeId={badge.id}
              unlocked={unlocked}
              ownerName={ownerName}
              earnedDateLong={earnedDateLong}
            />
          </div>
        </div>
      </div>

      {interactiveDrag && (
        <button
          type="button"
          onClick={flipToggle}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full liquid-glass-pill text-xs font-semibold text-slate-700 hover:bg-white/85 transition-colors"
        >
          <Rotate3d className="w-3.5 h-3.5 text-violet-600" />
          <span>{isShowingBack ? 'Show Front' : 'Flip to Back'} · Drag to spin 3D</span>
        </button>
      )}
    </div>
  );
};

interface Badge3DCardProps {
  badge: BadgeDefinition;
  unlocked: boolean;
  userName: string;
  record?: EarnedBadgeRecord;
  customSubtitle?: string;
  progressText?: string;
  progressPct?: number;
  countBadge?: number;
  onInspect?: () => void;
}

/**
 * Apple Fitness-style standalone 3D medal grid tile:
 * Clean sculpted medal silhouette above crisp title + date/progress metadata.
 * Tapping opens the rotatable 3D Medal Inspector modal.
 */
export const Badge3DCard: React.FC<Badge3DCardProps> = ({
  badge,
  unlocked,
  userName,
  record,
  customSubtitle,
  progressText,
  progressPct,
  countBadge,
  onInspect,
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const ownerName = (record?.earnedBy || userName || 'Student').trim();

  const earnedDateShort = record?.earnedAt
    ? new Date(record.earnedAt).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
      })
    : null;

  const monthStr = record?.earnedMonth ? formatMonthLabel(record.earnedMonth) : null;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.round(-y * 18),
      ry: Math.round(x * 18),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const subLine =
    customSubtitle ||
    (unlocked
      ? monthStr && badge.id === 'monthly_goal'
        ? monthStr
        : earnedDateShort || 'Unlocked'
      : progressText ||
        (badge.id === 'welcome_join' || badge.id === 'first_step'
          ? 'Free starter gift'
          : badge.description));

  return (
    <button
      type="button"
      onClick={onInspect}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      aria-label={`${badge.title} 3D medal. ${
        unlocked ? `Earned by ${ownerName}. Tap to rotate in 3D.` : 'Locked. Tap to inspect.'
      }`}
      className="group badge-3d-scene flex flex-col items-center text-center p-2.5 sm:p-3 rounded-3xl hover:bg-white/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 transition-colors cursor-pointer"
    >
      {/* Sculpted 3D Medal Silhouette */}
      <div
        className={`relative w-28 h-28 sm:w-32 sm:h-32 transition-transform duration-300 ease-out ${
          unlocked
            ? 'drop-shadow-[0_12px_18px_rgba(15,23,42,0.18)] group-hover:scale-105'
            : 'opacity-80 group-hover:opacity-100'
        }`}
        style={
          tilt.rx !== 0 || tilt.ry !== 0
            ? { transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }
            : undefined
        }
      >
        <AppleMedalFrontArtwork badgeId={badge.id} unlocked={unlocked} />
      </div>

      {/* Crisp Title + Clean Metadata (matching Apple Awards gallery) */}
      <div className="mt-2.5 w-full space-y-1">
        <h3
          className={`text-xs sm:text-sm font-bold leading-snug line-clamp-2 ${
            unlocked ? 'text-slate-900' : 'text-slate-600'
          }`}
        >
          {badge.title}
        </h3>

        <p className="text-[11px] font-medium text-slate-500 tabular-nums line-clamp-2">
          {subLine}
        </p>

        {typeof countBadge === 'number' && countBadge > 1 && (
          <div className="pt-0.5 flex justify-center">
            <span className="inline-flex items-center justify-center min-w-[24px] h-5 px-2 rounded-full bg-slate-900/80 text-[11px] font-bold text-white tabular-nums">
              {countBadge}
            </span>
          </div>
        )}

        {!unlocked && typeof progressPct === 'number' && (
          <div className="pt-1 w-4/5 mx-auto">
            <div className="h-1.5 w-full rounded-full bg-slate-900/12 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-lime-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(100, progressPct))}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </button>
  );
};

interface BadgeInspectorModalProps {
  badge: BadgeDefinition | null;
  unlocked: boolean;
  userName: string;
  record?: EarnedBadgeRecord;
  customSubtitle?: string;
  onClose: () => void;
}

/**
 * Apple Fitness-inspired full 3D Medal Inspector modal:
 * Lets the user freely spin the 3D sculpted medal 360° or tap to read the engraved
 * brushed-titanium back ("EARNED BY <NAME> / ON <DATE>").
 */
export const BadgeInspectorModal: React.FC<BadgeInspectorModalProps> = ({
  badge,
  unlocked,
  userName,
  record,
  customSubtitle,
  onClose,
}) => {
  if (!badge) return null;

  const ownerName = (record?.earnedBy || userName || 'Student').trim();
  const earnedDateLong = record?.earnedAt
    ? new Date(record.earnedAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="badge-inspector-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-[32px] liquid-glass-modal p-6 sm:p-7 text-center space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close medal inspector"
          className="absolute top-4 right-4 min-h-[40px] min-w-[40px] rounded-full liquid-glass-pill flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white/85 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="pt-2 flex justify-center">
          <AppleMedal3DStage
            badge={badge}
            unlocked={unlocked}
            ownerName={ownerName}
            earnedDateLong={earnedDateLong}
            sizeClass="w-52 h-52 sm:w-60 sm:h-60"
            interactiveDrag
          />
        </div>

        <div className="space-y-2 px-2">
          <h2 id="badge-inspector-title" className="text-2xl font-bold text-slate-900 tracking-tight">
            {badge.title}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {unlocked
              ? `${record?.detail || badge.description}. Earned by ${ownerName} on ${earnedDateLong}.`
              : customSubtitle || badge.description}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
};

interface BadgeGiftModalProps {
  record: EarnedBadgeRecord | null;
  badgeDef: BadgeDefinition | null;
  userName: string;
  onClose: () => void;
  onViewAllBadges: () => void;
}

/**
 * Celebratory 3D Badge Gift modal triggered when earning a monthly goal 3D trophy.
 */
export const BadgeGiftModal: React.FC<BadgeGiftModalProps> = ({
  record,
  badgeDef,
  userName,
  onClose,
  onViewAllBadges,
}) => {
  if (!record || !badgeDef) return null;

  const ownerName = (record.earnedBy || userName || 'Student').trim();
  const earnedDateLong = new Date(record.earnedAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="badge-gift-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-[32px] liquid-glass-modal border-amber-200/80 p-6 text-center space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close badge celebration"
          className="absolute top-4 right-4 min-h-[38px] min-w-[38px] rounded-full liquid-glass-pill flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white/85"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1 pt-1">
          <p className="text-xs font-bold text-amber-600">
            {badgeDef.id === 'welcome_join'
              ? 'Free Welcome Gift'
              : badgeDef.id === 'first_step'
              ? 'First Expense Reward'
              : 'Monthly Goal Completed'}
          </p>
          <h2 id="badge-gift-title" className="text-xl font-bold text-slate-900">
            3D Badge Gifted!
          </h2>
          <p className="text-xs text-slate-600">
            Drag or tap the 3D medal below to inspect your engraved name on the back.
          </p>
        </div>

        <AppleMedal3DStage
          badge={badgeDef}
          unlocked
          ownerName={ownerName}
          earnedDateLong={earnedDateLong}
          sizeClass="w-48 h-48"
          interactiveDrag
        />

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-2xl liquid-glass-pill text-xs font-semibold text-slate-700 hover:bg-white/80"
          >
            Continue
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onViewAllBadges();
            }}
            className="min-h-[44px] rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-sm"
          >
            View 3D Trophy Case
          </button>
        </div>
      </div>
    </div>
  );
};
