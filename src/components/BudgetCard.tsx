import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import React from 'react';
import { CurrencyCode } from '../types/expense';
import { formatCurrency } from '../utils/formatters';

interface BudgetCardProps {
  spent: number;
  limit: number;
  currencyCode: CurrencyCode;
  onEditBudget?: () => void;
}

/**
 * Displays monthly budget progress bar with semantic color & status labels:
 * - Teal/Emerald below 75% (On track)
 * - Amber/Yellow at 75% to 99% (Approaching limit)
 * - Crimson/Red at 100%+ (Budget exceeded)
 */
export const BudgetCard: React.FC<BudgetCardProps> = ({
  spent,
  limit,
  currencyCode,
  onEditBudget,
}) => {
  const safeLimit = limit > 0 ? limit : 0;
  const rawPct = safeLimit > 0 ? (spent / safeLimit) * 100 : 0;
  const clampedPct = Math.min(100, Math.max(0, rawPct));
  const roundedPct = Math.round(rawPct);

  const isExceeded = safeLimit > 0 && rawPct >= 100;
  const isWarning = safeLimit > 0 && rawPct >= 75 && rawPct < 100;

  let barColorClass = 'bg-teal-600 dark:bg-teal-500';
  let statusTextClass = 'text-teal-700 dark:text-teal-400';
  let statusLabel = 'On track';
  let StatusIcon = CheckCircle2;

  if (isExceeded) {
    barColorClass = 'bg-rose-600 dark:bg-rose-500';
    statusTextClass = 'text-rose-700 dark:text-rose-400';
    statusLabel = 'Over budget';
    StatusIcon = AlertCircle;
  } else if (isWarning) {
    barColorClass = 'bg-amber-500 dark:bg-amber-400';
    statusTextClass = 'text-amber-700 dark:text-amber-400';
    statusLabel = 'Nearing limit';
    StatusIcon = AlertTriangle;
  }

  const remaining = safeLimit - spent;

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Monthly Budget Progress
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {safeLimit > 0
              ? `${formatCurrency(spent, currencyCode)} of ${formatCurrency(safeLimit, currencyCode)} spent`
              : 'No monthly budget set yet'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {safeLimit > 0 && (
            <div className={`flex items-center gap-1.5 text-xs font-semibold ${statusTextClass}`}>
              <StatusIcon className="w-4 h-4 shrink-0" />
              <span>
                {statusLabel} ({roundedPct}%)
              </span>
            </div>
          )}
          {onEditBudget && (
            <button
              type="button"
              onClick={onEditBudget}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline min-h-[32px] px-1"
            >
              Adjust
            </button>
          )}
        </div>
      </div>

      {safeLimit > 0 && (
        <>
          <div
            className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.min(100, roundedPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Monthly budget used"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
              style={{ width: `${clampedPct}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              {remaining >= 0
                ? `${formatCurrency(remaining, currencyCode)} remaining this month`
                : `${formatCurrency(Math.abs(remaining), currencyCode)} over monthly limit`}
            </span>
            <span>Target: {formatCurrency(safeLimit, currencyCode)}</span>
          </div>
        </>
      )}
    </div>
  );
};
