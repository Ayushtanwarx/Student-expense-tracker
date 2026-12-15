import {
  Award,
  Crown,
  Flame,
  Lock,
  Rotate3d,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { BadgeDefinition, BadgeId, EarnedBadgeRecord } from '../types/expense';
import { formatMonthLabel } from '../utils/formatters';

export const BADGE_ICON_MAP: Record<BadgeId, React.ComponentType<{ className?: string }>> = {
  monthly_goal: Trophy,
  goal_getter: Target,
  first_step: Sparkles,
  streak_3: Flame,
  streak_7: Crown,
  budget_guardian: ShieldCheck,
  bill_splitter: Users,
};

const METAL_STYLES: Record<
  BadgeDefinition['metal'],
  {
    rim: string;
    face: string;
    backPlate: string;
    glow: string;
    accentText: string;
  }
> = {
  gold: {
    rim: 'from-amber-200 via-yellow-500 to-amber-700',
    face: 'from-amber-400 via-amber-500 to-orange-600',
    backPlate: 'from-slate-900 via-amber-950 to-slate-900',
    glow: 'shadow-amber-500/30',
    accentText: 'text-amber-300',
  },
  violet: {
    rim: 'from-purple-200 via-violet-500 to-indigo-800',
    face: 'from-violet-500 via-purple-600 to-indigo-700',
    backPlate: 'from-slate-900 via-violet-950 to-slate-900',
    glow: 'shadow-violet-500/30',
    accentText: 'text-violet-300',
  },
  amber: {
    rim: 'from-orange-200 via-orange-500 to-red-700',
    face: 'from-orange-400 via-orange-500 to-rose-600',
    backPlate: 'from-slate-900 via-orange-950 to-slate-900',
    glow: 'shadow-orange-500/30',
    accentText: 'text-orange-300',
  },
  rose: {
    rim: 'from-pink-200 via-rose-500 to-fuchsia-800',
    face: 'from-pink-500 via-rose-500 to-purple-700',
    backPlate: 'from-slate-900 via-rose-950 to-slate-900',
    glow: 'shadow-rose-500/30',
    accentText: 'text-pink-300',
  },
  emerald: {
    rim: 'from-emerald-200 via-emerald-500 to-teal-800',
    face: 'from-emerald-400 via-emerald-600 to-teal-700',
    backPlate: 'from-slate-900 via-emerald-950 to-slate-900',
    glow: 'shadow-emerald-500/30',
    accentText: 'text-emerald-300',
  },
  sky: {
    rim: 'from-sky-200 via-sky-500 to-blue-800',
    face: 'from-sky-400 via-blue-500 to-indigo-600',
    backPlate: 'from-slate-900 via-sky-950 to-slate-900',
    glow: 'shadow-sky-500/30',
    accentText: 'text-sky-300',
  },
  indigo: {
    rim: 'from-indigo-200 via-indigo-500 to-slate-800',
    face: 'from-indigo-500 via-blue-600 to-violet-700',
    backPlate: 'from-slate-900 via-indigo-950 to-slate-900',
    glow: 'shadow-indigo-500/30',
    accentText: 'text-indigo-300',
  },
};

interface Badge3DCardProps {
  badge: BadgeDefinition;
  unlocked: boolean;
  userName: string;
  record?: EarnedBadgeRecord;
  customSubtitle?: string;
  defaultFlipped?: boolean;
  size?: 'normal' | 'hero';
}

/**
 * Interactive 3D metallic badge card that rotates 180deg in 3D space on tap/click.
 * Back face has the user's name engraved ("Earned by <Name>").
 */
export const Badge3DCard: React.FC<Badge3DCardProps> = ({
  badge,
  unlocked,
  userName,
  record,
  customSubtitle,
  defaultFlipped = false,
  size = 'normal',
}) => {
  const [flipped, setFlipped] = useState(defaultFlipped);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const Icon = BADGE_ICON_MAP[badge.id] ?? Award;
  const style = METAL_STYLES[badge.metal] ?? METAL_STYLES.gold;

  const ownerName = (record?.earnedBy || userName || 'Student').trim();
  const earnedDateStr = record?.earnedAt
    ? new Date(record.earnedAt).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;
  const monthStr = record?.earnedMonth ? formatMonthLabel(record.earnedMonth) : null;

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.round(-y * 16),
      ry: Math.round(x * 16),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const heightClass = size === 'hero' ? 'h-72 w-full max-w-[280px] mx-auto' : 'h-64 w-full';

  return (
    <div className={`badge-3d-scene ${heightClass}`}>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        aria-pressed={flipped}
        aria-label={`${badge.title} 3D badge. ${
          flipped ? `Showing back: Earned by ${ownerName}.` : 'Tap to flip and view engraved name.'
        }`}
        className={`badge-3d-card relative w-full h-full text-left rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 cursor-pointer ${
          flipped ? 'is-flipped' : ''
        }`}
        style={
          !flipped && (tilt.rx !== 0 || tilt.ry !== 0)
            ? { transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }
            : undefined
        }
      >
        {/* FRONT FACE: 3D Metallic Medallion */}
        <div
          className={`badge-3d-face absolute inset-0 rounded-3xl p-4 flex flex-col items-center justify-between text-center border transition-shadow ${
            unlocked
              ? `bg-white border-slate-200/90 shadow-xl ${style.glow}`
              : 'bg-slate-50 border-slate-200/80 shadow-sm'
          }`}
        >
          {/* Top quiet action cue */}
          <div className="w-full flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span className={unlocked ? 'text-emerald-600' : 'text-slate-400'}>
              {unlocked ? 'Earned' : 'Locked'}
            </span>
            <span className="inline-flex items-center gap-1 text-violet-600">
              <Rotate3d className="w-3.5 h-3.5" />
              Flip
            </span>
          </div>

          {/* 3D Layered Metallic Coin / Crest */}
          <div className="relative flex items-center justify-center my-1">
            {unlocked && (
              <div
                className={`absolute -inset-2 rounded-full bg-gradient-to-br ${style.face} opacity-20 blur-md`}
                aria-hidden="true"
              />
            )}
            <div
              className={`relative w-24 h-24 rounded-full p-[5px] bg-gradient-to-br ${
                unlocked ? style.rim : 'from-slate-200 via-slate-300 to-slate-400'
              } shadow-[0_12px_24px_-6px_rgba(15,23,42,0.3),inset_0_2px_3px_rgba(255,255,255,0.8)]`}
            >
              <div
                className={`w-full h-full rounded-full bg-gradient-to-br ${
                  unlocked ? style.face : 'from-slate-300 via-slate-400 to-slate-500'
                } flex items-center justify-center relative overflow-hidden border-2 border-white/40 shadow-inner`}
              >
                {/* Specular 3D gloss */}
                <div
                  className="absolute -top-6 -left-6 w-20 h-20 rounded-full bg-white/30 blur-[2px] pointer-events-none"
                  aria-hidden="true"
                />
                <div className="badge-3d-depth text-white drop-shadow-[0_3px_6px_rgba(0,0,0,0.35)]">
                  {unlocked ? <Icon className="w-10 h-10" /> : <Lock className="w-8 h-8 opacity-85" />}
                </div>
              </div>
            </div>
          </div>

          {/* Title & Requirement */}
          <div className="w-full space-y-1">
            <h3 className="text-sm font-bold text-slate-900 truncate">{badge.title}</h3>
            <p className="text-xs text-slate-500 leading-snug line-clamp-2">
              {customSubtitle || (monthStr && unlocked ? monthStr : badge.description)}
            </p>
          </div>
        </div>

        {/* BACK FACE: Engraved "Earned by <User>" Metallic Plaque */}
        <div
          className={`badge-3d-face badge-3d-back absolute inset-0 rounded-3xl p-4 flex flex-col items-center justify-between text-center bg-gradient-to-br ${
            unlocked ? style.backPlate : 'from-slate-800 via-slate-900 to-slate-950'
          } text-white border border-white/15 shadow-2xl overflow-hidden`}
        >
          {/* Decorative Metallic Engraved Inner Frame */}
          <div
            className="absolute inset-2.5 rounded-2xl border border-white/15 pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 w-full flex items-center justify-between text-[11px] font-medium text-slate-300 px-1 pt-0.5">
            <span>{unlocked ? 'Badge Back' : 'Preview'}</span>
            <span className={`inline-flex items-center gap-1 ${style.accentText}`}>
              <Rotate3d className="w-3.5 h-3.5" />
              Front
            </span>
          </div>

          {/* Engraved Medallion Seal & User Name */}
          <div className="relative z-10 flex flex-col items-center px-2 space-y-2">
            <div
              className={`w-11 h-11 rounded-full bg-gradient-to-br ${
                unlocked ? style.rim : 'from-slate-500 to-slate-700'
              } p-[2px] shadow-md`}
            >
              <div className="w-full h-full rounded-full bg-slate-950/90 flex items-center justify-center">
                <Icon className={`w-5 h-5 ${unlocked ? style.accentText : 'text-slate-400'}`} />
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-medium text-slate-300">
                {unlocked ? 'Officially engraved' : 'Unlocks for'}
              </p>
              <p
                className={`text-base font-bold tracking-tight leading-snug break-words ${
                  unlocked ? style.accentText : 'text-slate-300'
                }`}
              >
                {unlocked ? `Earned by ${ownerName}` : `Earned by ${ownerName}`}
              </p>
            </div>
          </div>

          <div className="relative z-10 w-full px-1 pb-0.5 space-y-0.5">
            <p className="text-[11px] font-medium text-slate-200 truncate">
              {record?.detail || badge.title}
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {unlocked
                ? earnedDateStr || 'Completed'
                : 'Complete monthly goal or milestone'}
            </p>
          </div>
        </div>
      </button>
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
 * Celebratory 3D Badge Gift modal triggered immediately when the user
 * completes their goal for the month.
 */
export const BadgeGiftModal: React.FC<BadgeGiftModalProps> = ({
  record,
  badgeDef,
  userName,
  onClose,
  onViewAllBadges,
}) => {
  if (!record || !badgeDef) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="badge-gift-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-3xl bg-white border border-amber-200 shadow-2xl p-6 text-center space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close badge celebration"
          className="absolute top-4 right-4 min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1 pt-1">
          <p className="text-xs font-bold text-amber-600">Monthly Goal Completed</p>
          <h2 id="badge-gift-title" className="text-xl font-bold text-slate-900">
            3D Badge Gifted!
          </h2>
          <p className="text-xs text-slate-500">
            Tap the 3D badge below to flip it and see your engraved name on the back.
          </p>
        </div>

        <Badge3DCard
          badge={badgeDef}
          unlocked
          userName={userName}
          record={record}
          size="hero"
        />

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-2xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Continue
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onViewAllBadges();
            }}
            className="min-h-[44px] rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
          >
            View 3D Trophy Case
          </button>
        </div>
      </div>
    </div>
  );
};
