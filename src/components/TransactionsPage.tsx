import { CheckCircle2, RotateCcw, Search, Trash2, Users } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { PAYMENT_METHODS } from '../constants/defaults';
import { Category, CurrencyCode, Expense, PaymentMethod, SplitExpense } from '../types/expense';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import { ExpenseList } from './ExpenseList';

interface TransactionsPageProps {
  expenses: Expense[];
  categories: Category[];
  splits: SplitExpense[];
  currencyCode: CurrencyCode;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expense: Expense) => void;
  onToggleSplitSettled: (splitId: string, participantName: string) => void;
  onDeleteSplit: (splitId: string) => void;
  onQuickAdd: () => void;
}

/**
 * Transactions screen:
 * - Segmented view between All Expenses and Split Bills
 * - Search by note, filter by category, payment method, and date range
 * - Grouped by date with daily subtotals
 */
export const TransactionsPage: React.FC<TransactionsPageProps> = ({
  expenses,
  categories,
  splits,
  currencyCode,
  onEditExpense,
  onDeleteExpense,
  onToggleSplitSettled,
  onDeleteSplit,
  onQuickAdd,
}) => {
  const [viewMode, setViewMode] = useState<'expenses' | 'splits'>('expenses');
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

  const filteredTotal = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  const pendingOwedTotal = splits.reduce((sum, s) => {
    const unsettled = s.participants
      .filter((p) => !p.settled)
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

  return (
    <div className="space-y-5">
      {/* Top Sub-Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setViewMode('expenses')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
              viewMode === 'expenses'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            All Expenses ({expenses.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('splits')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
              viewMode === 'splits'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Split Bills ({splits.length})
          </button>
        </div>

        {viewMode === 'expenses' && (
          <div className="text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            Showing {filteredExpenses.length} entries · Total{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {formatCurrency(filteredTotal, currencyCode)}
            </span>
          </div>
        )}
      </div>

      {viewMode === 'expenses' ? (
        <>
          {/* Filter Toolbar */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Search by note */}
              <div className="relative sm:col-span-2 lg:col-span-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes or categories..."
                  aria-label="Search transactions by note"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-10 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              {/* Category filter */}
              <div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="all">All categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date From */}
              <div>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  aria-label="From date"
                  title="From date"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              {/* Date To */}
              <div>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  aria-label="To date"
                  title="To date"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            {/* Payment Method & Reset Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setMethodFilter('all')}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    methodFilter === 'all'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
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
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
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
                  className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-400 hover:underline px-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {/* Grouped Transactions List */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5">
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
              onQuickAdd={hasActiveFilters ? undefined : onQuickAdd}
            />
          </div>
        </>
      ) : (
        /* Split-Expense Tracker for Friends / Roommates */
        <div className="space-y-4">
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Pending owed to you by friends
              </p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-violet-600 dark:text-violet-400">
                {formatCurrency(pendingOwedTotal, currencyCode)}
              </p>
            </div>
            <button
              type="button"
              onClick={onQuickAdd}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold transition-colors"
            >
              <Users className="w-4 h-4" />
              Split a new bill
            </button>
          </div>

          {splits.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                No split bills yet
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                When adding an expense, tap &ldquo;Split this bill equally with friends&rdquo; to track who owes you.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {splits.map((split) => (
                <div
                  key={split.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {split.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        Total {formatCurrency(split.totalAmount, currencyCode)} · Your share{' '}
                        {formatCurrency(split.myShare, currencyCode)} ·{' '}
                        {formatShortDate(split.date)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSplit(split.id)}
                      aria-label={`Delete split bill ${split.title}`}
                      className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {split.participants.map((person) => (
                      <div
                        key={person.name}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                            {person.name}
                          </span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(person.share, currencyCode)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleSplitSettled(split.id, person.name)}
                          className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                            person.settled
                              ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {person.settled ? 'Settled' : 'Mark settled'}
                        </button>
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
