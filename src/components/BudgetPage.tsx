import {
  AlertCircle,
  AlertTriangle,
  Award,
  CalendarClock,
  Check,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { CURRENCIES, PAYMENT_METHODS } from '../constants/defaults';
import {
  BudgetConfig,
  Category,
  CurrencyCode,
  Expense,
  FixedFrequency,
  PaymentMethod,
  RecurringExpense,
  SavingsGoal,
} from '../types/expense';
import { CategoryIcon } from '../utils/categoryIcons';
import { formatCurrency, formatShortDate, getMonthKey, getTodayISO } from '../utils/formatters';
import { BudgetCard } from './BudgetCard';

interface BudgetPageProps {
  expenses: Expense[];
  categories: Category[];
  budget: BudgetConfig;
  savingsGoal: SavingsGoal | null;
  recurring: RecurringExpense[];
  currencyCode: CurrencyCode;
  onUpdateBudget: (next: BudgetConfig) => void;
  onUpdateSavingsGoal: (next: SavingsGoal | null) => void;
  onAddRecurring: (item: Omit<RecurringExpense, 'id'>) => void;
  onToggleRecurring: (id: string) => void;
  onDeleteRecurring: (id: string) => void;
  onViewBadges?: () => void;
}

const FREQUENCY_LABELS: Record<FixedFrequency, string> = {
  daily: 'Daily',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

/**
 * Circular SVG Progress Ring for category limits.
 */
const CircularProgressRing: React.FC<{
  percent: number;
  color: string;
}> = ({ percent, color }) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const r = 18;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
      <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          className="text-slate-100"
        />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-[10px] font-bold tabular-nums text-slate-800">
        {percent}%
      </span>
    </div>
  );
};

/**
 * My Plan page (Light theme only):
 * - Savings Goal tracker (starts empty until user creates one)
 * - Monthly Overall Budget with Red Limit Line
 * - Category Budgets with red limit indicators & circular progress rings
 * - Fixed Auto-Cut Expenses (Daily / Monthly / Yearly)
 */
export const BudgetPage: React.FC<BudgetPageProps> = ({
  expenses,
  categories,
  budget,
  savingsGoal,
  recurring,
  currencyCode,
  onUpdateBudget,
  onUpdateSavingsGoal,
  onAddRecurring,
  onToggleRecurring,
  onDeleteRecurring,
  onViewBadges,
}) => {
  const symbol = CURRENCIES[currencyCode]?.symbol ?? '₹';
  const todayISO = getTodayISO();
  const currentMonthKey = getMonthKey();
  const currentYearKey = todayISO.slice(0, 4);

  const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthKey));
  const monthTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

  const [monthlyInput, setMonthlyInput] = useState(
    budget.monthlyLimit > 0 ? String(budget.monthlyLimit) : ''
  );
  const [budgetSavedFeedback, setBudgetSavedFeedback] = useState(false);

  const [editingCatLimits, setEditingCatLimits] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const c of categories) {
      map[c.id] = budget.categoryLimits[c.id] ? String(budget.categoryLimits[c.id]) : '';
    }
    return map;
  });

  const [goalName, setGoalName] = useState(savingsGoal?.name ?? '');
  const [goalTarget, setGoalTarget] = useState(
    savingsGoal ? String(savingsGoal.targetAmount) : ''
  );
  const [goalSaved, setGoalSaved] = useState(
    savingsGoal ? String(savingsGoal.savedAmount) : ''
  );
  const [showGoalEditor, setShowGoalEditor] = useState(false);

  // Keep savings goal form fields synced whenever external savingsGoal changes (e.g., reset or cleared)
  useEffect(() => {
    if (!savingsGoal) {
      setGoalName('');
      setGoalTarget('');
      setGoalSaved('');
    } else {
      setGoalName(savingsGoal.name);
      setGoalTarget(String(savingsGoal.targetAmount));
      setGoalSaved(String(savingsGoal.savedAmount));
    }
  }, [savingsGoal]);

  const [showRecForm, setShowRecForm] = useState(false);
  const [recTitle, setRecTitle] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCategoryId, setRecCategoryId] = useState(categories[0]?.id ?? 'rent');
  const [recMethod, setRecMethod] = useState<PaymentMethod>('UPI');
  const [recFrequency, setRecFrequency] = useState<FixedFrequency>('monthly');
  const [recStartDate, setRecStartDate] = useState(todayISO);

  const monthByCat = new Map<string, number>();
  for (const e of monthExpenses) {
    monthByCat.set(e.categoryId, (monthByCat.get(e.categoryId) ?? 0) + e.amount);
  }

  const limitAlerts = categories
    .map((cat) => {
      const limit = budget.categoryLimits[cat.id] ?? 0;
      const spent = monthByCat.get(cat.id) ?? 0;
      if (limit <= 0) return null;
      const pct = Math.round((spent / limit) * 100);
      if (pct < 75) return null;
      return { cat, limit, spent, pct };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const hasRedAlert = limitAlerts.some((a) => a.pct >= 100);

  const handleSaveMonthlyBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(monthlyInput);
    if (!Number.isFinite(val) || val < 0) return;
    onUpdateBudget({
      ...budget,
      monthlyLimit: Math.round(val),
    });
    setBudgetSavedFeedback(true);
    setTimeout(() => setBudgetSavedFeedback(false), 1800);
  };

  const handleCategoryLimitSave = (catId: string) => {
    const raw = (editingCatLimits[catId] ?? '').trim();
    const nextLimits = { ...budget.categoryLimits };
    if (raw === '' || Number(raw) <= 0) {
      delete nextLimits[catId];
    } else if (Number.isFinite(Number(raw))) {
      nextLimits[catId] = Math.round(Number(raw));
    }
    onUpdateBudget({
      ...budget,
      categoryLimits: nextLimits,
    });
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    const saved = goalSaved.trim() ? Number(goalSaved) : 0;
    if (!goalName.trim() || !Number.isFinite(target) || target <= 0) return;
    onUpdateSavingsGoal({
      id: savingsGoal?.id ?? `goal-${Date.now()}`,
      name: goalName.trim(),
      targetAmount: Math.round(target),
      savedAmount: Math.max(0, Math.round(saved)),
    });
    setShowGoalEditor(false);
  };

  const handleQuickAddSavings = (delta: number) => {
    if (!savingsGoal) return;
    const nextSaved = Math.max(0, savingsGoal.savedAmount + delta);
    setGoalSaved(String(nextSaved));
    onUpdateSavingsGoal({
      ...savingsGoal,
      savedAmount: nextSaved,
    });
  };

  const handleAddRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(recAmount);
    if (!recTitle.trim() || !Number.isFinite(amt) || amt <= 0) return;
    onAddRecurring({
      title: recTitle.trim(),
      amount: Math.round(amt * 100) / 100,
      categoryId: recCategoryId,
      paymentMethod: recMethod,
      frequency: recFrequency,
      startDate: recStartDate || todayISO,
      active: true,
    });
    setRecTitle('');
    setRecAmount('');
    setRecFrequency('monthly');
    setRecStartDate(todayISO);
    setShowRecForm(false);
  };

  const goalPct =
    savingsGoal && savingsGoal.targetAmount > 0
      ? Math.min(100, Math.round((savingsGoal.savedAmount / savingsGoal.targetAmount) * 100))
      : 0;
  const goalRemaining = savingsGoal
    ? Math.max(0, savingsGoal.targetAmount - savingsGoal.savedAmount)
    : 0;

  return (
    <div className="space-y-6">
      {limitAlerts.length > 0 && (
        <div
          role="status"
          className={`rounded-2xl backdrop-blur-xl border px-4 py-3 flex items-start gap-3 text-sm shadow-sm ${
            hasRedAlert
              ? 'bg-rose-500/12 border-rose-300/80 text-rose-900'
              : 'bg-amber-500/12 border-amber-300/80 text-amber-900'
          }`}
        >
          {hasRedAlert ? (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" />
          )}
          <div>
            <p className="font-bold">
              {hasRedAlert ? 'Category red limit exceeded!' : 'Category budget reminder'}
            </p>
            <p className="text-xs mt-0.5 tabular-nums">
              {limitAlerts
                .map(
                  (a) =>
                    `${a.cat.name}: ${formatCurrency(a.spent, currencyCode)} / ${formatCurrency(a.limit, currencyCode)} (${a.pct}%)`
                )
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      {/* Savings Goal Card */}
      <div className="rounded-3xl liquid-glass p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Savings Goal</h3>
              <p className="text-xs text-slate-500">
                Complete your goal to unlock a personalized 3D badge
              </p>
            </div>
          </div>

          {savingsGoal && !showGoalEditor ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setGoalName(savingsGoal.name);
                  setGoalTarget(String(savingsGoal.targetAmount));
                  setGoalSaved(String(savingsGoal.savedAmount));
                  setShowGoalEditor(true);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl liquid-glass-pill text-xs font-semibold text-slate-700 hover:bg-white/80 transition-colors"
              >
                Edit goal
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateSavingsGoal(null);
                  setGoalName('');
                  setGoalTarget('');
                  setGoalSaved('');
                  setShowGoalEditor(false);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                Remove
              </button>
            </div>
          ) : !savingsGoal && !showGoalEditor ? (
            <button
              type="button"
              onClick={() => setShowGoalEditor(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-bold text-white transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Savings Goal
            </button>
          ) : null}
        </div>

        {savingsGoal && !showGoalEditor ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-500">{savingsGoal.name}</p>
                <p className="text-2xl font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatCurrency(savingsGoal.savedAmount, currencyCode)}{' '}
                  <span className="text-sm font-medium text-slate-400">
                    Out of {formatCurrency(savingsGoal.targetAmount, currencyCode)}
                  </span>
                </p>
              </div>
              <span
                className={`text-sm font-bold tabular-nums ${
                  goalPct >= 100 ? 'text-emerald-600' : 'text-orange-600'
                }`}
              >
                {goalPct}% saved
              </span>
            </div>

            <div className="h-3.5 w-full rounded-full bg-white/65 border border-white/80 overflow-hidden shadow-inner">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  goalPct >= 100
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                    : 'bg-gradient-to-r from-[#FB923C] to-[#F97316]'
                }`}
                style={{ width: `${goalPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
              <span>Your Progress</span>
              <span className="font-semibold text-slate-700">
                {goalRemaining === 0
                  ? 'Goal reached!'
                  : `${formatCurrency(goalRemaining, currencyCode)} Left`}
              </span>
            </div>

            {goalPct >= 100 && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <Award className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Goal completed! Your 3D badge has been gifted.</span>
                </div>
                {onViewBadges && (
                  <button
                    type="button"
                    onClick={onViewBadges}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                  >
                    View 3D Badge
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-slate-500 mr-1">
                Quick deposit:
              </span>
              {[100, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickAddSavings(amt)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl liquid-glass-pill bg-violet-50/75 text-violet-700 text-xs font-bold hover:bg-white/85 transition-colors tabular-nums"
                >
                  +{formatCurrency(amt, currencyCode)}
                </button>
              ))}
            </div>
          </div>
        ) : showGoalEditor ? (
          <form onSubmit={handleSaveGoal} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                Goal Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Semester Fees, Tablet"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Target ({symbol})
              </label>
              <input
                type="number"
                required
                step="any"
                min="1"
                placeholder="Enter target amount"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3 py-2 text-sm tabular-nums text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Saved So Far ({symbol})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                placeholder="0"
                value={goalSaved}
                onChange={(e) => setGoalSaved(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3 py-2 text-sm tabular-nums text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <div className="sm:col-span-3 flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowGoalEditor(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl liquid-glass-pill text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-sm"
              >
                Save Goal
              </button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-slate-600 py-4 text-center">
            No savings goal set yet. Create your own goal to track progress and earn a 3D badge when completed.
          </p>
        )}
      </div>

      {/* Monthly Overall Budget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <BudgetCard
            spent={monthTotal}
            limit={budget.monthlyLimit}
            currencyCode={currencyCode}
          />
        </div>

        <form
          onSubmit={handleSaveMonthlyBudget}
          className="rounded-3xl liquid-glass p-5 flex flex-col justify-between"
        >
          <div>
            <label
              htmlFor="monthly-budget-input"
              className="block text-sm font-bold text-slate-900"
            >
              Monthly Budget Cap
            </label>
            <p className="text-xs text-slate-600 mt-0.5">
              Sets your 100% red limit line &amp; 75% warning
            </p>
            <div className="relative mt-3">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-600 z-10">
                {symbol}
              </span>
              <input
                id="monthly-budget-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="e.g., 20000"
                value={monthlyInput}
                onChange={(e) => setMonthlyInput(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl liquid-glass-input pl-8 pr-3 py-2 text-base font-bold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-4 w-full min-h-[44px] rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] hover:brightness-105 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_-6px_rgba(124,58,237,0.4),inset_0_1px_1px_rgba(255,255,255,0.4)] transition-all"
          >
            {budgetSavedFeedback ? (
              <>
                <Check className="w-4 h-4" />
                Saved
              </>
            ) : (
              'Update Budget'
            )}
          </button>
        </form>
      </div>

      {/* Category Budgets with Red Limit Lines & Circular Progress Rings */}
      <div className="rounded-3xl liquid-glass p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900">Category Limits</h3>
          <p className="text-xs text-slate-600">
            Optional monthly spending caps with red limit alerts per category
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {categories.map((cat) => {
            const spent = monthByCat.get(cat.id) ?? 0;
            const activeLimit = budget.categoryLimits[cat.id] ?? 0;
            const pct = activeLimit > 0 ? Math.round((spent / activeLimit) * 100) : 0;
            const isOver = activeLimit > 0 && pct >= 100;
            const isNear = activeLimit > 0 && pct >= 75 && pct < 100;
            const ringColor = isOver ? '#E11D48' : isNear ? '#F59E0B' : cat.color;

            return (
              <div
                key={cat.id}
                className={`rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors ${
                  isOver
                    ? 'liquid-glass-subtle border-rose-300/90 bg-rose-500/8'
                    : isNear
                    ? 'liquid-glass-subtle border-amber-300/90 bg-amber-500/8'
                    : 'liquid-glass-subtle'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">{cat.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums truncate">
                      {formatCurrency(spent, currencyCode)}
                      {activeLimit > 0
                        ? ` of ${formatCurrency(activeLimit, currencyCode)}`
                        : ' spent'}
                    </p>

                    {activeLimit > 0 && (
                      <div className="relative mt-1.5 h-1.5 w-full rounded-full bg-slate-200/80 overflow-visible">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, pct)}%`,
                            backgroundColor: ringColor,
                          }}
                        />
                        <div
                          className="absolute -top-0.5 -bottom-0.5 right-0 w-[2px] bg-rose-600 rounded-full"
                          title="Red limit line"
                        />
                      </div>
                    )}

                    <div className="mt-2 flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="Limit"
                        aria-label={`${cat.name} monthly limit`}
                        value={editingCatLimits[cat.id] ?? ''}
                        onChange={(e) =>
                          setEditingCatLimits((prev) => ({
                            ...prev,
                            [cat.id]: e.target.value,
                          }))
                        }
                        onBlur={() => handleCategoryLimitSave(cat.id)}
                        className="w-24 min-h-[34px] rounded-xl liquid-glass-input px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleCategoryLimitSave(cat.id)}
                        className="min-h-[34px] px-2.5 py-1 rounded-xl liquid-glass-pill text-xs font-semibold text-slate-700 hover:bg-white/80"
                      >
                        Set
                      </button>
                    </div>
                  </div>
                </div>

                {activeLimit > 0 && <CircularProgressRing percent={pct} color={ringColor} />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Fixed Auto-Cut Expenses (Daily / Monthly / Yearly) */}
      <div className="rounded-3xl liquid-glass p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-200/70 text-sky-600 flex items-center justify-center">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Fixed Auto-Cut Expenses
              </h3>
              <p className="text-xs text-slate-600">
                Set daily, monthly, or yearly expenses to deduct automatically from your wallet
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowRecForm((v) => !v)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-xs font-bold text-white shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            {showRecForm ? 'Close' : 'Fix an expense'}
          </button>
        </div>

        {showRecForm && (
          <form
            onSubmit={handleAddRecurring}
            className="mb-5 p-4 rounded-2xl liquid-glass-subtle space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Expense Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Mess Fee, Bus Pass, Tuition"
                  value={recTitle}
                  onChange={(e) => setRecTitle(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl liquid-glass-input px-3 text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Amount ({symbol}) *
                </label>
                <input
                  type="number"
                  required
                  step="any"
                  min="0.01"
                  placeholder="e.g., 500"
                  value={recAmount}
                  onChange={(e) => setRecAmount(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl liquid-glass-input px-3 text-sm tabular-nums text-slate-900"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Category
                </label>
                <select
                  value={recCategoryId}
                  onChange={(e) => setRecCategoryId(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl liquid-glass-input px-3 text-sm text-slate-900"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Payment Method
                </label>
                <select
                  value={recMethod}
                  onChange={(e) => setRecMethod(e.target.value as PaymentMethod)}
                  className="w-full min-h-[42px] rounded-xl liquid-glass-input px-3 text-sm text-slate-900"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Deduction Cycle
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl liquid-glass-pill">
                  {(['daily', 'monthly', 'yearly'] as FixedFrequency[]).map((freq) => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setRecFrequency(freq)}
                      className={`min-h-[36px] rounded-lg text-xs font-bold transition-all ${
                        recFrequency === freq
                          ? 'bg-white/95 text-violet-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {FREQUENCY_LABELS[freq]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={recStartDate}
                  onChange={(e) => setRecStartDate(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl liquid-glass-input px-3 text-sm tabular-nums text-slate-900"
                />
              </div>

              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold px-4 shadow-sm"
              >
                Save &amp; Enable Auto-Cut
              </button>
            </div>
          </form>
        )}

        {recurring.length === 0 ? (
          <p className="text-sm text-slate-500 py-5 text-center">
            No fixed expenses scheduled yet. Add daily, monthly, or yearly expenses like hostel rent, mess fees, or annual passes to cut them automatically.
          </p>
        ) : (
          <div className="divide-y divide-white/60">
            {recurring.map((item) => {
              const cat = categories.find((c) => c.id === item.categoryId);
              const freq = item.frequency ?? 'monthly';
              const isAppliedCurrent =
                (freq === 'daily' && item.lastAppliedPeriod === todayISO) ||
                (freq === 'monthly' && item.lastAppliedPeriod === currentMonthKey) ||
                (freq === 'yearly' && item.lastAppliedPeriod === currentYearKey);

              const statusText = !item.active
                ? 'Paused'
                : isAppliedCurrent
                ? freq === 'daily'
                  ? 'Deducted today'
                  : freq === 'monthly'
                  ? 'Deducted this month'
                  : 'Deducted this year'
                : `Starts ${formatShortDate(item.startDate || todayISO)}`;

              return (
                <div
                  key={item.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {cat && (
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: cat.color }}
                      >
                        <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {FREQUENCY_LABELS[freq]} · {cat?.name ?? 'Other'} · {item.paymentMethod} ·{' '}
                        <span className={isAppliedCurrent ? 'text-emerald-600 font-semibold' : ''}>
                          {statusText}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold tabular-nums text-slate-900">
                      {formatCurrency(item.amount, currencyCode)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleRecurring(item.id)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-semibold transition-colors ${
                        item.active
                          ? 'liquid-glass-pill bg-violet-50/80 text-violet-700'
                          : 'liquid-glass-pill text-slate-500'
                      }`}
                    >
                      {item.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecurring(item.id)}
                      aria-label={`Delete fixed expense ${item.title}`}
                      className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
