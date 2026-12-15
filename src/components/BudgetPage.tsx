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
 * Budget, Category Limits, Savings Goal, and Recurring Expenses page.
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

  // Monthly budget form state
  const [monthlyInput, setMonthlyInput] = useState(String(budget.monthlyLimit || ''));
  const [budgetSavedFeedback, setBudgetSavedFeedback] = useState(false);

  // Category limit editing
  const [editingCatLimits, setEditingCatLimits] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const c of categories) {
      map[c.id] = budget.categoryLimits[c.id] ? String(budget.categoryLimits[c.id]) : '';
    }
    return map;
  });

  // Savings goal editor state
  const [goalName, setGoalName] = useState(savingsGoal?.name ?? 'New Laptop');
  const [goalTarget, setGoalTarget] = useState(
    savingsGoal ? String(savingsGoal.targetAmount) : '40000'
  );
  const [goalSaved, setGoalSaved] = useState(
    savingsGoal ? String(savingsGoal.savedAmount) : '0'
  );
  const [showGoalEditor, setShowGoalEditor] = useState(!savingsGoal);

  // Recurring expense form state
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

  return (
    <div className="space-y-6">
      {/* Warning Banner when a limit is close or exceeded */}
      {limitAlerts.length > 0 && (
        <div
          role="status"
          className="rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/70 px-4 py-3 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Category budget alerts</p>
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

      {/* Overall Monthly Budget */}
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
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between"
        >
          <div>
            <label
              htmlFor="monthly-budget-input"
              className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Set Monthly Budget
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Target maximum spending per month
            </p>
            <div className="relative mt-3">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                {symbol}
              </span>
              <input
                id="monthly-budget-input"
                type="number"
                min="0"
                step="100"
                value={monthlyInput}
                onChange={(e) => setMonthlyInput(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-8 pr-3 py-2 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-4 w-full min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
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

      {/* Savings Goal Section */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Savings Goal
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track progress toward something big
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
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {savingsGoal.name}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatCurrency(savingsGoal.savedAmount, currencyCode)} saved of{' '}
                  {formatCurrency(savingsGoal.targetAmount, currencyCode)}
                </p>
              </div>
              <span className="text-lg font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {goalPct}%
              </span>
            </div>

            <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
                Quick add to savings:
              </span>
              {[100, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickAddSavings(amt)}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors tabular-nums"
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
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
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
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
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
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100"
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
                className="min-h-[40px] px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                Save Goal
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Per-Category Limits */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Per-Category Limits
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Optional monthly caps per category (leave blank for no limit)
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {categories.map((cat) => {
            const spent = monthByCat.get(cat.id) ?? 0;
            const activeLimit = budget.categoryLimits[cat.id] ?? 0;
            const pct = activeLimit > 0 ? Math.round((spent / activeLimit) * 100) : 0;
            const barWidth = Math.min(100, pct);
            const barColor =
              pct >= 100
                ? 'bg-rose-600'
                : pct >= 75
                ? 'bg-amber-500'
                : 'bg-teal-600';

            return (
              <div key={cat.id} className="py-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: cat.color }}
                    >
                      <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {cat.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        Spent this month: {formatCurrency(spent, currencyCode)}
                        {activeLimit > 0 ? ` (${pct}% of limit)` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative w-28">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                        {symbol}
                      </span>
                      <input
                        type="number"
                        min="0"
                        placeholder="No limit"
                        aria-label={`${cat.name} monthly limit`}
                        value={editingCatLimits[cat.id] ?? ''}
                        onChange={(e) =>
                          setEditingCatLimits((prev) => ({
                            ...prev,
                            [cat.id]: e.target.value,
                          }))
                        }
                        onBlur={() => handleCategoryLimitSave(cat.id)}
                        className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pl-6 pr-2 py-1 text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCategoryLimitSave(cat.id)}
                      className="min-h-[38px] px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Set
                    </button>
                  </div>
                </div>

                {activeLimit > 0 && (
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recurring Expenses Manager */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <CalendarClock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Recurring Monthly Expenses
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rent, hostel mess, Wi-Fi, and subscriptions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {dueCount > 0 && (
              <button
                type="button"
                onClick={onApplyDueRecurring}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
              >
                Log {dueCount} due
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowRecForm((v) => !v)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Plus className="w-4 h-4" />
              Add recurring
            </button>
          </div>
        </div>

        {showRecForm && (
          <form
            onSubmit={handleAddRecurring}
            className="mb-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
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
                className="flex-1 min-h-[42px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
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
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cat?.name ?? 'Other'} · {item.paymentMethod} · Day {item.dayOfMonth} ·{' '}
                      {isAppliedThisMonth ? 'Logged this month' : 'Pending this month'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(item.amount, currencyCode)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleRecurring(item.id)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        item.active
                          ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {item.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecurring(item.id)}
                      aria-label={`Delete recurring expense ${item.title}`}
                      className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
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
