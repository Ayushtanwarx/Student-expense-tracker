import { Award, CheckCircle2, Flame, Rotate3d, Target, Trophy } from 'lucide-react';
import React from 'react';
import { BADGE_DEFINITIONS } from '../constants/defaults';
import {
  AppTab,
  BudgetConfig,
  CurrencyCode,
  Expense,
  GamificationState,
  SavingsGoal,
} from '../types/expense';
import { formatCurrency, formatMonthLabel, getMonthKey } from '../utils/formatters';
import { Badge3DCard } from './Badge3DCard';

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
 * 3D Badges & Real Streaks Showcase (replaces Games):
 * - Real daily tracking streak summary
 * - Monthly Goal Tracker showing progress toward earning this month's 3D gifted badge
 * - Monthly Goal 3D Trophies earned across months
 * - Interactive 3D Flippable Achievement Badges with "Earned by <User Name>" on the back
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

  return (
    <div className="space-y-6">
      {/* Real Streak & 3D Badge Header Banner */}
      <div className="rounded-[28px] bg-gradient-to-br from-[#6D28D9] via-[#8B5CF6] to-[#F59E0B] p-5 sm:p-6 text-white shadow-lg shadow-violet-500/15">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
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
              <p className="text-xs text-purple-100/90 mt-0.5 tabular-nums">
                Best streak: {gamification.longestStreak} days · {earnedCount} of{' '}
                {BADGE_DEFINITIONS.length} 3D badges earned
              </p>
            </div>
          </div>

          <div className="bg-slate-950/35 backdrop-blur-md rounded-2xl px-4 py-3 text-xs space-y-1">
            <p className="font-bold text-amber-200 flex items-center gap-1.5">
              <Rotate3d className="w-4 h-4" />
              Interactive 3D Badges
            </p>
            <p className="text-purple-100 max-w-[230px]">
              Tap any badge below to rotate it in 3D and read &ldquo;Earned by {userName}&rdquo; on the back.
            </p>
          </div>
        </div>
      </div>

      {/* Goal of the Month -> 3D Badge Gift Tracker */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {currentMonthLabel} Goal Reward
              </h2>
              <p className="text-xs text-slate-500">
                Complete your goal for the month to receive a personalized 3D badge
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-bold transition-colors"
          >
            Open My Plan
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Path 1: Savings Goal 100% */}
          <div className="rounded-2xl bg-[#F8F9FC] border border-slate-100 p-4 space-y-2.5">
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
                <div className="h-2.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FB923C] to-[#F59E0B] transition-all duration-300"
                    style={{ width: `${goalPct}%` }}
                  />
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                No savings goal set yet. Create one in My Plan and reach 100% to unlock your 3D badge instantly!
              </p>
            )}
          </div>

          {/* Path 2: Monthly Budget Goal */}
          <div className="rounded-2xl bg-[#F8F9FC] border border-slate-100 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Award className="w-4 h-4 text-violet-600" />
                Monthly Budget Goal
              </span>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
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
                  )} cap. Finish the month under cap to earn that month's 3D badge.`
                : 'Set a monthly budget cap in My Plan to earn a 3D badge when you finish a month under budget.'}
            </p>
          </div>
        </div>

        {/* Earned Monthly Goal 3D Trophies */}
        {gamification.monthlyTrophies.length > 0 && (
          <div className="pt-2 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Gifted Monthly Goal 3D Badges ({gamification.monthlyTrophies.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {gamification.monthlyTrophies.map((trophy, idx) => (
                <Badge3DCard
                  key={`${trophy.earnedMonth}-${trophy.earnedAt}-${idx}`}
                  badge={{
                    ...monthlyGoalDef,
                    title: `${formatMonthLabel(trophy.earnedMonth)} Goal`,
                  }}
                  unlocked
                  userName={userName}
                  record={trophy}
                  customSubtitle={trophy.detail}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* All 3D Collectible Achievement Badges */}
      <div className="rounded-3xl bg-white border border-slate-200/80 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                3D Badge Collection
              </h2>
              <p className="text-xs text-slate-500">
                Tap any badge to flip it in 3D and inspect &ldquo;Earned by {userName}&rdquo; on the back
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = gamification.unlockedBadges.includes(badge.id);
            const record = gamification.badgeRecords?.[badge.id];
            return (
              <Badge3DCard
                key={badge.id}
                badge={badge}
                unlocked={unlocked}
                userName={userName}
                record={record}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
