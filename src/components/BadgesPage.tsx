import { Award, CheckCircle2, Flame, Rotate3d, Target, Trophy } from 'lucide-react';
import React, { useState } from 'react';
import { BADGE_DEFINITIONS } from '../constants/defaults';
import {
  AppTab,
  BadgeDefinition,
  BudgetConfig,
  CurrencyCode,
  EarnedBadgeRecord,
  Expense,
  GamificationState,
  SavingsGoal,
} from '../types/expense';
import { formatCurrency, formatMonthLabel, getMonthKey } from '../utils/formatters';
import { Badge3DCard, BadgeInspectorModal } from './Badge3DCard';

interface BadgesPageProps {
  userName: string;
  gamification: GamificationState;
  savingsGoal: SavingsGoal | null;
  budget: BudgetConfig;
  expenses: Expense[];
  currencyCode: CurrencyCode;
  onNavigate: (tab: AppTab) => void;
}

/**
 * Apple Fitness-inspired 3D Awards & Real Streaks Showcase:
 * - Real daily tracking streak summary
 * - Monthly Goal Tracker showing progress toward earning this month's 3D gifted medal
 * - Interactive 3-column/4-column Apple-style Awards gallery with wireframe locked states
 * - Full 360° rotatable 3D Medal Inspector with brushed-titanium engraved back
 */
export const BadgesPage: React.FC<BadgesPageProps> = ({
  userName,
  gamification,
  savingsGoal,
  budget,
  expenses,
  currencyCode,
  onNavigate,
}) => {
  const [inspecting, setInspecting] = useState<{
    badge: BadgeDefinition;
    unlocked: boolean;
    record?: EarnedBadgeRecord;
    customSubtitle?: string;
  } | null>(null);

  const currentMonthKey = getMonthKey();
  const currentMonthLabel = formatMonthLabel(currentMonthKey);
  const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthKey));
  const monthSpend = monthExpenses.reduce((s, e) => s + e.amount, 0);

  const goalPct =
    savingsGoal && savingsGoal.targetAmount > 0
      ? Math.min(100, Math.round((savingsGoal.savedAmount / savingsGoal.targetAmount) * 100))
      : 0;
  const goalCompleted = !!(
    savingsGoal &&
    savingsGoal.targetAmount > 0 &&
    savingsGoal.savedAmount >= savingsGoal.targetAmount
  );

  const monthlyGoalDef =
    BADGE_DEFINITIONS.find((b) => b.id === 'monthly_goal') ?? BADGE_DEFINITIONS[0];

  const earnedCount = gamification.unlockedBadges.length;

  const getBadgeProgress = (badge: BadgeDefinition) => {
    if (badge.id === 'streak_3') {
      const days = Math.min(3, gamification.longestStreak);
      return {
        progressText: `${days} of 3 days`,
        progressPct: Math.round((days / 3) * 100),
      };
    }
    if (badge.id === 'streak_7') {
      const days = Math.min(7, gamification.longestStreak);
      return {
        progressText: `${days} of 7 days`,
        progressPct: Math.round((days / 7) * 100),
      };
    }
    if (badge.id === 'budget_guardian') {
      const count = Math.min(3, monthExpenses.length);
      return {
        progressText: `${count} of 3 expenses`,
        progressPct: Math.round((count / 3) * 100),
      };
    }
    if (badge.id === 'goal_getter' && savingsGoal) {
      return {
        progressText: `${goalPct}% saved`,
        progressPct: goalPct,
      };
    }
    return {};
  };

  return (
    <div className="space-y-6">
      {/* Real Streak & 3D Awards Header Banner */}
      <div className="rounded-[30px] liquid-glass-hero p-5 sm:p-6 text-white">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white/22 backdrop-blur-xl border border-white/40 flex items-center justify-center shrink-0">
              <Flame className="w-8 h-8 text-amber-200" />
            </div>
            <div>
              <p className="text-xs font-semibold text-purple-100">
                Real Daily Tracking Streak
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums">
                  {gamification.currentStreak}
                </span>
                <span className="text-sm font-semibold text-purple-100">
                  {gamification.currentStreak === 1 ? 'day' : 'days'} in a row
                </span>
              </div>
              <p className="text-xs text-purple-100/95 mt-0.5 tabular-nums">
                Best streak: {gamification.longestStreak} days · {earnedCount} of{' '}
                {BADGE_DEFINITIONS.length} 3D awards earned
              </p>
            </div>
          </div>

          <div className="bg-slate-950/35 backdrop-blur-xl border border-white/20 rounded-2xl px-4 py-3 text-xs space-y-1">
            <p className="font-bold text-amber-200 flex items-center gap-1.5">
              <Rotate3d className="w-4 h-4" />
              360° Interactive Medals
            </p>
            <p className="text-purple-100 max-w-[235px]">
              Tap any medal below to spin it in 3D and read &ldquo;EARNED BY {userName.toUpperCase()}&rdquo; engraved on the back.
            </p>
          </div>
        </div>
      </div>

      {/* Apple-Style 3D Awards Gallery (Placed right at top focus) */}
      <div className="rounded-3xl liquid-glass p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Your Awards
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Awards for joining, logging expenses, streaks, and hitting your monthly goals.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = gamification.unlockedBadges.includes(badge.id);
            const record = gamification.badgeRecords?.[badge.id];
            const progress = getBadgeProgress(badge);

            return (
              <Badge3DCard
                key={badge.id}
                badge={badge}
                unlocked={unlocked}
                userName={userName}
                record={record}
                countBadge={
                  badge.id === 'monthly_goal' ? gamification.monthlyTrophies.length : undefined
                }
                progressText={!unlocked ? progress.progressText : undefined}
                progressPct={!unlocked ? progress.progressPct : undefined}
                onInspect={() =>
                  setInspecting({
                    badge,
                    unlocked,
                    record,
                    customSubtitle: !unlocked ? progress.progressText : undefined,
                  })
                }
              />
            );
          })}
        </div>
      </div>

      {/* Goal of the Month -> 3D Badge Gift Tracker */}
      <div className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-200/70 text-amber-600 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {currentMonthLabel} Goal Reward
              </h2>
              <p className="text-xs text-slate-600">
                Complete your goal for the month to receive a personalized 3D medal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl liquid-glass-pill text-violet-700 text-xs font-bold hover:bg-white/80 transition-colors"
          >
            Open My Plan
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Path 1: Savings Goal 100% */}
          <div className="rounded-2xl liquid-glass-subtle p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Target className="w-4 h-4 text-orange-500" />
                Savings Goal Target
              </span>
              {goalCompleted && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                  Completed
                </span>
              )}
            </div>
            {savingsGoal ? (
              <>
                <p className="text-xs text-slate-600 tabular-nums">
                  {savingsGoal.name}: {formatCurrency(savingsGoal.savedAmount, currencyCode)} of{' '}
                  {formatCurrency(savingsGoal.targetAmount, currencyCode)} ({goalPct}%)
                </p>
                <div className="h-2.5 w-full rounded-full bg-white/65 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FB923C] to-[#F59E0B] transition-all duration-300"
                    style={{ width: `${goalPct}%` }}
                  />
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-600">
                No savings goal set yet. Create one in My Plan and reach 100% to unlock your 3D medal instantly!
              </p>
            )}
          </div>

          {/* Path 2: Monthly Budget Goal */}
          <div className="rounded-2xl liquid-glass-subtle p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Award className="w-4 h-4 text-violet-600" />
                Monthly Budget Goal
              </span>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">
                {budget.monthlyLimit > 0
                  ? `${Math.round((monthSpend / budget.monthlyLimit) * 100)}% used`
                  : 'No limit set'}
              </span>
            </div>
            <p className="text-xs text-slate-600 tabular-nums">
              {budget.monthlyLimit > 0
                ? `Spent ${formatCurrency(monthSpend, currencyCode)} within your ${formatCurrency(
                    budget.monthlyLimit,
                    currencyCode
                  )} cap. Finish the month under cap to earn that month's 3D medal.`
                : 'Set a monthly budget cap in My Plan to earn a 3D medal when you finish a month under budget.'}
            </p>
          </div>
        </div>

        {/* Earned Monthly Goal 3D Trophies */}
        {gamification.monthlyTrophies.length > 0 && (
          <div className="pt-2 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Gifted Monthly Goal Medals ({gamification.monthlyTrophies.length})
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {gamification.monthlyTrophies.map((trophy, idx) => {
                const trophyBadge: BadgeDefinition = {
                  ...monthlyGoalDef,
                  title: `${formatMonthLabel(trophy.earnedMonth)} Goal`,
                };
                return (
                  <Badge3DCard
                    key={`${trophy.earnedMonth}-${trophy.earnedAt}-${idx}`}
                    badge={trophyBadge}
                    unlocked
                    userName={userName}
                    record={trophy}
                    customSubtitle={trophy.detail}
                    onInspect={() =>
                      setInspecting({
                        badge: trophyBadge,
                        unlocked: true,
                        record: trophy,
                        customSubtitle: trophy.detail,
                      })
                    }
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 360° Interactive Apple-Style Medal Inspector */}
      <BadgeInspectorModal
        badge={inspecting?.badge ?? null}
        unlocked={inspecting?.unlocked ?? false}
        userName={userName}
        record={inspecting?.record}
        customSubtitle={inspecting?.customSubtitle}
        onClose={() => setInspecting(null)}
      />
    </div>
  );
};
