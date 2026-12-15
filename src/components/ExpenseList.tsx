import { Pencil, Receipt, Trash2 } from 'lucide-react';
import React from 'react';
import { Category, CurrencyCode, Expense } from '../types/expense';
import { CategoryIcon } from '../utils/categoryIcons';
import { formatCurrency, formatDateHeading, formatShortDate } from '../utils/formatters';

interface ExpenseListProps {
  expenses: Expense[];
  categories: Category[];
  currencyCode: CurrencyCode;
  grouped?: boolean;
  onEdit?: (expense: Expense) => void;
  onDelete?: (expense: Expense) => void;
  emptyTitle?: string;
  emptyMessage?: string;
  onQuickAdd?: () => void;
}

/**
 * Reusable transaction list component.
 * Supports compact flat mode (Dashboard Last 5) and date-grouped mode (Transactions page).
 */
export const ExpenseList: React.FC<ExpenseListProps> = ({
  expenses,
  categories,
  currencyCode,
  grouped = false,
  onEdit,
  onDelete,
  emptyTitle = 'No expenses recorded yet',
  emptyMessage = 'Tap the + button whenever you buy coffee, pay for transport, or split a meal.',
  onQuickAdd,
}) => {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const fallbackCategory: Category = {
    id: 'other',
    name: 'Other',
    icon: 'package',
    color: '#64748B',
  };

  if (expenses.length === 0) {
    return (
      <div className="py-10 px-4 text-center">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-3">
          <Receipt className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {emptyTitle}
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
          {emptyMessage}
        </p>
        {onQuickAdd && (
          <button
            type="button"
            onClick={onQuickAdd}
            className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition-colors"
          >
            Add your first expense
          </button>
        )}
      </div>
    );
  }

  const renderRow = (expense: Expense) => {
    const category = categoryMap.get(expense.categoryId) ?? fallbackCategory;
    const title = expense.note || category.name;

    return (
      <div
        key={expense.id}
        className="group flex items-center justify-between gap-3 py-3 px-1 sm:px-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800/80 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white"
            style={{ backgroundColor: category.color }}
          >
            <CategoryIcon icon={category.icon} className="w-4 h-4" />
          </div>

          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
              {title}
            </p>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span>{category.name}</span>
              <span aria-hidden="true">·</span>
              <span>{expense.paymentMethod}</span>
              {!grouped && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatShortDate(expense.date)}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <span className="text-sm sm:text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(expense.amount, currencyCode)}
          </span>

          {(onEdit || onDelete) && (
            <div className="flex items-center">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(expense)}
                  aria-label={`Edit ${title}`}
                  className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(expense)}
                  aria-label={`Delete ${title}`}
                  className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (!grouped) {
    return <div>{expenses.map(renderRow)}</div>;
  }

  // Group expenses by YYYY-MM-DD date descending
  const groups = new Map<string, Expense[]>();
  for (const exp of expenses) {
    const bucket = groups.get(exp.date);
    if (bucket) bucket.push(exp);
    else groups.set(exp.date, [exp]);
  }

  const sortedDates = [...groups.keys()].sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-6">
      {sortedDates.map((dateKey) => {
        const items = groups.get(dateKey) ?? [];
        const dayTotal = items.reduce((sum, item) => sum + item.amount, 0);

        return (
          <section key={dateKey} aria-label={formatDateHeading(dateKey)}>
            <div className="flex items-center justify-between pb-2 mb-1 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {formatDateHeading(dateKey)}
              </h3>
              <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {formatCurrency(dayTotal, currencyCode)}
              </span>
            </div>
            <div>{items.map(renderRow)}</div>
          </section>
        );
      })}
    </div>
  );
};
