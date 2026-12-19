import {
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { PAYMENT_METHODS } from '../constants/defaults';
import {
  Category,
  CurrencyCode,
  Expense,
  IncomeEntry,
  PaymentMethod,
  SplitExpense,
} from '../types/expense';
import { formatCurrency, formatDateHeading, formatShortDate } from '../utils/formatters';
import { ExpenseList } from './ExpenseList';

interface TransactionsPageProps {
  expenses: Expense[];
  incomes: IncomeEntry[];
  categories: Category[];
  splits: SplitExpense[];
  currencyCode: CurrencyCode;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onEditIncome: (income: IncomeEntry) => void;
  onDeleteIncome: (income: IncomeEntry) => void;
  onToggleSplitSettled: (splitId: string, participantName: string) => void;
  onDeleteSplit: (splitId: string) => void;
  onQuickAdd: (mode?: 'expense' | 'income') => void;
}

/**
 * Transactions screen:
 * - Segmented view between Expenses (-), Inward Money (+), and Split Bills
 * - Search by note, filter by category, payment method, and date range
 * - Grouped by date with daily subtotals
 */
export const TransactionsPage: React.FC<TransactionsPageProps> = ({
  expenses,
  incomes,
  categories,
  splits,
  currencyCode,
  onEditExpense,
  onDeleteExpense,
  onEditIncome,
  onDeleteIncome,
  onToggleSplitSettled,
  onDeleteSplit,
  onQuickAdd,
}) => {
  const [viewMode, setViewMode] = useState<'expenses' | 'incomes' | 'splits'>('expenses');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | 'all'>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'all' ||
    methodFilter !== 'all' ||
    fromDate !== '' ||
    toDate !== '';

  const filteredExpenses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return expenses
      .filter((exp) => {
        if (categoryFilter !== 'all' && exp.categoryId !== categoryFilter) return false;
        if (methodFilter !== 'all' && exp.paymentMethod !== methodFilter) return false;
        if (fromDate && exp.date < fromDate) return false;
        if (toDate && exp.date > toDate) return false;
        if (query) {
          const catName =
            categories.find((c) => c.id === exp.categoryId)?.name.toLowerCase() ?? '';
          const matchNote = exp.note.toLowerCase().includes(query);
          const matchCat = catName.includes(query);
          if (!matchNote && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  }, [expenses, categories, searchQuery, categoryFilter, methodFilter, fromDate, toDate]);

  const sortedIncomes = useMemo(
    () =>
      [...incomes].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
      ),
    [incomes]
  );

  const filteredTotal = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalInward = incomes.reduce((sum, i) => sum + i.amount, 0);

  const pendingOwedTotal = splits.reduce((sum, s) => {
    const unsettled = s.participants
      .filter((p) => !p.settled && p.status !== 'declined')
      .reduce((pSum, p) => pSum + p.share, 0);
    return sum + unsettled;
  }, 0);

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setMethodFilter('all');
    setFromDate('');
    setToDate('');
  };

  // Group inward money by date
  const incomeGroups = useMemo(() => {
    const map = new Map<string, IncomeEntry[]>();
    for (const inc of sortedIncomes) {
      const arr = map.get(inc.date);
      if (arr) arr.push(inc);
      else map.set(inc.date, [inc]);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [sortedIncomes]);

  return (
    <div className="space-y-5">
      {/* Top Sub-Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl liquid-glass-pill overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setViewMode('expenses')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
              viewMode === 'expenses'
                ? 'bg-white/95 text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Expenses ({expenses.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('incomes')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
              viewMode === 'incomes'
                ? 'bg-white/95 text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Inward ({incomes.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('splits')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
              viewMode === 'splits'
                ? 'bg-white/95 text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Split Bills ({splits.length})
          </button>
        </div>

        {viewMode === 'expenses' && (
          <div className="text-sm text-slate-600 tabular-nums">
            Showing {filteredExpenses.length} ·{' '}
            <span className="font-bold text-slate-900">
              {formatCurrency(filteredTotal, currencyCode)}
            </span>
          </div>
        )}
      </div>

      {viewMode === 'expenses' && (
        <>
          {/* Filter Toolbar */}
          <div className="rounded-3xl liquid-glass p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative sm:col-span-2 lg:col-span-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes or categories..."
                  aria-label="Search transactions by note"
                  className="w-full min-h-[44px] rounded-xl liquid-glass-input pl-10 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                  className="w-full min-h-[44px] rounded-xl liquid-glass-input px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="all">All categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  aria-label="From date"
                  title="From date"
                  className="w-full min-h-[44px] rounded-xl liquid-glass-input px-3 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  aria-label="To date"
                  title="To date"
                  className="w-full min-h-[44px] rounded-xl liquid-glass-input px-3 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl liquid-glass-pill">
                <button
                  type="button"
                  onClick={() => setMethodFilter('all')}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    methodFilter === 'all'
                      ? 'bg-white/95 text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All methods
                </button>
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setMethodFilter(method)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      methodFilter === method
                        ? 'bg-white/95 text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:underline px-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="rounded-3xl liquid-glass p-4 sm:p-5">
            <ExpenseList
              expenses={filteredExpenses}
              categories={categories}
              currencyCode={currencyCode}
              grouped
              onEdit={onEditExpense}
              onDelete={onDeleteExpense}
              emptyTitle={
                hasActiveFilters
                  ? 'No matching expenses found'
                  : 'No expenses logged yet'
              }
              emptyMessage={
                hasActiveFilters
                  ? 'Try clearing your search or adjusting the category and date filters.'
                  : 'Tap the + button to log your first coffee, snack, or textbook.'
              }
              onQuickAdd={hasActiveFilters ? undefined : () => onQuickAdd('expense')}
            />
          </div>
        </>
      )}

      {viewMode === 'incomes' && (
        <div className="space-y-4">
          <div className="rounded-3xl liquid-glass p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-600">
                Total Money Added to Wallet
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-600">
                +{formatCurrency(totalInward, currencyCode)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onQuickAdd('income')}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Inward Money
            </button>
          </div>

          <div className="rounded-3xl liquid-glass p-4 sm:p-5">
            {sortedIncomes.length === 0 ? (
              <div className="py-10 px-4 text-center">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-200/70 text-emerald-600 flex items-center justify-center mb-3">
                  <Wallet className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  No inward money added yet
                </h3>
                <p className="mt-1 text-sm text-slate-600 max-w-sm mx-auto">
                  Add pocket money from parents, scholarships, or freelance earnings to track your wallet balance.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {incomeGroups.map(([dateKey, items]) => {
                  const daySum = items.reduce((s, x) => s + x.amount, 0);
                  return (
                    <section key={dateKey}>
                      <div className="flex items-center justify-between pb-2 mb-1 border-b border-white/60">
                        <h3 className="text-xs font-bold text-slate-600">
                          {formatDateHeading(dateKey)}
                        </h3>
                        <span className="text-xs font-bold tabular-nums text-emerald-600">
                          +{formatCurrency(daySum, currencyCode)}
                        </span>
                      </div>
                      <div className="divide-y divide-white/60">
                        {items.map((inc) => (
                          <div
                            key={inc.id}
                            className="py-3 px-1 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-200/70 text-emerald-600 flex items-center justify-center shrink-0">
                                <Wallet className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {inc.note || `From ${inc.source}`}
                                </p>
                                <p className="text-xs text-slate-600 truncate">
                                  {inc.source} · {inc.paymentMethod}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-sm sm:text-base font-bold tabular-nums text-emerald-600">
                                +{formatCurrency(inc.amount, currencyCode)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onEditIncome(inc)}
                                aria-label="Edit inward money"
                                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:text-violet-600 hover:bg-white/70"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteIncome(inc)}
                                aria-label="Delete inward money"
                                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-500/10"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {viewMode === 'splits' && (
        <div className="space-y-4">
          <div className="rounded-3xl liquid-glass p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-600">
                Pending owed to you by friends
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-violet-700">
                {formatCurrency(pendingOwedTotal, currencyCode)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onQuickAdd('expense')}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold shadow-sm transition-colors"
            >
              <Users className="w-4 h-4" />
              Split a new bill
            </button>
          </div>

          {splits.length === 0 ? (
            <div className="rounded-3xl liquid-glass p-10 text-center">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-white/70 text-slate-500 flex items-center justify-center mb-3">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No split bills yet</h3>
              <p className="mt-1 text-sm text-slate-600 max-w-sm mx-auto">
                When adding an expense, tap &ldquo;Split this bill equally with friends&rdquo; to track who owes you.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {splits.map((split) => (
                <div
                  key={split.id}
                  className="rounded-3xl liquid-glass p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{split.title}</h3>
                      <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        Total {formatCurrency(split.totalAmount, currencyCode)} · Your share{' '}
                        {formatCurrency(split.myShare, currencyCode)} ·{' '}
                        {formatShortDate(split.date)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSplit(split.id)}
                      aria-label={`Delete split bill ${split.title}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="divide-y divide-white/60">
                    {split.participants.map((person) => (
                      <div
                        key={person.name}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-semibold text-slate-800 truncate">
                            {person.name}
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-sm font-bold tabular-nums text-slate-900">
                            {formatCurrency(person.share, currencyCode)}
                          </span>
                        </div>

                        {person.accountId ? (
                          person.status === 'accepted' || person.settled ? (
                            <span className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-emerald-500/15 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Accepted · Paid
                            </span>
                          ) : person.status === 'declined' ? (
                            <span className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-rose-500/12 text-rose-700 border border-rose-200">
                              <XCircle className="w-3.5 h-3.5" />
                              Declined (not split)
                            </span>
                          ) : (
                            <span className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-800 border border-amber-200">
                              <Clock className="w-3.5 h-3.5" />
                              Waiting for friend
                            </span>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => onToggleSplitSettled(split.id, person.name)}
                            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition-colors ${
                              person.settled
                                ? 'bg-emerald-500/15 text-emerald-700 border border-emerald-200'
                                : 'liquid-glass-pill text-slate-700 hover:bg-white/80'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {person.settled ? 'Settled' : 'Mark settled'}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
