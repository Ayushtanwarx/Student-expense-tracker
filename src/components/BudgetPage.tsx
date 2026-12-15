import {
  AlertTriangle,
  CalendarClock,
  Check,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import React, { useState } from 'react';
import { CURRENCIES, PAYMENT_METHODS } from '../constants/defaults';
import {
  BudgetConfig,
  Category,
  CurrencyCode,
  Expense,
  PaymentMethod,
  RecurringExpense,
  SavingsGoal,
} from '../types/expense';
import { CategoryIcon } from '../utils/categoryIcons';
import { formatCurrency, getMonthKey } from '../utils/formatters';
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
  onApplyDueRecurring: () => void;
}

/**
 * Circular SVG Progress Ring matching Screen 3 ("My Plan") of the reference UI.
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
          className="text-slate-100 dark:text-slate-800"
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
      <span className="absolute text-[10px] font-bold tabular-nums text-slate-800 dark:text-slate-200">
        {percent}%
      </span>
    </div>
  );
};

/**
 * Budget, Category Limits with circular progress rings, Savings Goal, and Recurring Expenses page.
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
  onApplyDueRecurring,
}) => {
  const symbol = CURRENCIES[currencyCode]?.symbol ?? '₹';
  const currentMonthKey = getMonthKey();
  const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthKey));
  const monthTotal = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

  const [monthlyInput, setMonthlyInput] = useState(String(budget.monthlyLimit || ''));
  const [budgetSavedFeedback, setBudgetSavedFeedback] = useState(false);

  const [editingCatLimits, setEditingCatLimits] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const c of categories) {
      map[c.id] = budget.categoryLimits[c.id] ? String(budget.categoryLimits[c.id]) : '';
    }
    return map;
  });

  const [goalName, setGoalName] = useState(savingsGoal?.name ?? 'New Laptop');
  const [goalTarget, setGoalTarget] = useState(
    savingsGoal ? String(savingsGoal.targetAmount) : '40000'
  );
  const [goalSaved, setGoalSaved] = useState(
    savingsGoal ? String(savingsGoal.savedAmount) : '0'
  );
  const [showGoalEditor, setShowGoalEditor] = useState(!savingsGoal);

  const [showRecForm, setShowRecForm] = useState(false);
  const [recTitle, setRecTitle] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCategoryId, setRecCategoryId] = useState(categories[0]?.id ?? 'rent');
  const [recMethod, setRecMethod] = useState<PaymentMethod>('UPI');
  const [recDay, setRecDay] = useState('1');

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
    const saved = Number(goalSaved) || 0;
    if (!goalName.trim() || !Number.isFinite(target) || target <= 0) return;
    onUpdateSavingsGoal({
      id: savingsGoal?.id ?? 'goal-primary',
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
    const day = Math.min(28, Math.max(1, Number(recDay) || 1));
    if (!recTitle.trim() || !Number.isFinite(amt) || amt <= 0) return;
    onAddRecurring({
      title: recTitle.trim(),
      amount: Math.round(amt * 100) / 100,
      categoryId: recCategoryId,
      paymentMethod: recMethod,
      dayOfMonth: day,
      active: true,
    });
    setRecTitle('');
    setRecAmount('');
    setShowRecForm(false);
  };

  const dueCount = recurring.filter(
    (r) => r.active && r.lastAppliedMonth !== currentMonthKey
  ).length;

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
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/70 px-4 py-3 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Category budget alerts</p>
            <p className="text-xs mt-0.5">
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

      {/* Savings Goal Card (matching Screen 3 "Goals") */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Savings Goal
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your target milestone
              </p>
            </div>
          </div>

          {savingsGoal && !showGoalEditor && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGoalEditor(true)}
                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Edit goal
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateSavingsGoal(null);
                  setShowGoalEditor(true);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {savingsGoal && !showGoalEditor ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  {savingsGoal.name}
                </p>
                <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                  {formatCurrency(savingsGoal.savedAmount, currencyCode)}{' '}
                  <span className="text-sm font-medium text-slate-400">
                    Out of {formatCurrency(savingsGoal.targetAmount, currencyCode)}
                  </span>
                </p>
              </div>
              <span className="text-sm font-bold tabular-nums text-orange-600 dark:text-orange-400">
                {goalPct}% saved
              </span>
            </div>

            <div className="h-3.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FB923C] to-[#F97316] transition-all duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>Your Progress</span>
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {formatCurrency(goalRemaining, currencyCode)} Left
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                Quick deposit:
              </span>
              {[100, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickAddSavings(amt)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 text-xs font-bold hover:bg-violet-100 dark:hover:bg-violet-900/60 transition-colors tabular-nums"
                >
                  +{formatCurrency(amt, currencyCode)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveGoal} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Goal Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g., New Laptop"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Target ({symbol})
              </label>
              <input
                type="number"
                required
                min="1"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Saved So Far ({symbol})
              </label>
              <input
                type="number"
                min="0"
                value={goalSaved}
                onChange={(e) => setGoalSaved(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-3 flex items-center justify-end gap-2 pt-1">
              {savingsGoal && (
                <button
                  type="button"
                  onClick={() => setShowGoalEditor(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
              >
                Save Goal
              </button>
            </div>
          </form>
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
          className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col justify-between"
        >
          <div>
            <label
              htmlFor="monthly-budget-input"
              className="block text-sm font-bold text-slate-900 dark:text-slate-100"
            >
              Monthly Budget Cap
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Target spending limit per month
            </p>
            <div className="relative mt-3">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-600">
                {symbol}
              </span>
              <input
                id="monthly-budget-input"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={monthlyInput}
                onChange={(e) => setMonthlyInput(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-8 pr-3 py-2 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-4 w-full min-h-[44px] rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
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

      {/* Category Budgets with Circular Progress Rings (Screen 3 style) */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Category Budgets
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Set optional monthly caps per category
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {categories.map((cat) => {
            const spent = monthByCat.get(cat.id) ?? 0;
            const activeLimit = budget.categoryLimits[cat.id] ?? 0;
            const pct = activeLimit > 0 ? Math.round((spent / activeLimit) * 100) : 0;
            const ringColor =
              pct >= 100 ? '#E11D48' : pct >= 75 ? '#F59E0B' : cat.color;

            return (
              <div
                key={cat.id}
                className="rounded-2xl bg-[#F8F9FC] dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {cat.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                      {formatCurrency(spent, currencyCode)}
                      {activeLimit > 0
                        ? ` of ${formatCurrency(activeLimit, currencyCode)}`
                        : ' spent'}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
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
                        className="w-24 min-h-[34px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleCategoryLimitSave(cat.id)}
                        className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
                      >
                        Set
                      </button>
                    </div>
                  </div>
                </div>

                {activeLimit > 0 && (
                  <CircularProgressRing percent={pct} color={ringColor} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recurring Expenses Manager */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Recurring Monthly Bills
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hostel rent, Wi-Fi, mess fees, and subscriptions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {dueCount > 0 && (
              <button
                type="button"
                onClick={onApplyDueRecurring}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
              >
                Log {dueCount} due
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRecForm((v) => !v)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Plus className="w-4 h-4" />
              Add recurring
            </button>
          </div>
        </div>

        {showRecForm && (
          <form
            onSubmit={handleAddRecurring}
            className="mb-4 p-4 rounded-2xl bg-[#F8F9FC] dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
          >
            <input
              type="text"
              required
              placeholder="Title (e.g., Hostel Rent)"
              value={recTitle}
              onChange={(e) => setRecTitle(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="number"
              required
              min="1"
              placeholder={`Amount (${symbol})`}
              value={recAmount}
              onChange={(e) => setRecAmount(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm tabular-nums text-slate-900 dark:text-slate-100"
            />
            <select
              value={recCategoryId}
              onChange={(e) => setRecCategoryId(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={recMethod}
              onChange={(e) => setRecMethod(e.target.value as PaymentMethod)}
              className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="28"
                title="Day of month (1-28)"
                value={recDay}
                onChange={(e) => setRecDay(e.target.value)}
                className="w-16 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="flex-1 min-h-[42px] rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {recurring.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            No recurring expenses added yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recurring.map((item) => {
              const cat = categories.find((c) => c.id === item.categoryId);
              const isAppliedThisMonth = item.lastAppliedMonth === currentMonthKey;
              return (
                <div
                  key={item.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cat?.name ?? 'Other'} · {item.paymentMethod} · Day {item.dayOfMonth} ·{' '}
                      {isAppliedThisMonth ? 'Logged this month' : 'Pending this month'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(item.amount, currencyCode)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleRecurring(item.id)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-semibold ${
                        item.active
                          ? 'bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {item.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecurring(item.id)}
                      aria-label={`Delete recurring expense ${item.title}`}
                      className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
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
