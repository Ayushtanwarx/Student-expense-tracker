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
 * Displays monthly budget progress bar with explicit 75% warning tick & 100% red limit line:
 * - Violet below 75% (On track)
 * - Amber at 75% to 99% (Nearing limit)
 * - Red at 100%+ (Over budget)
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

  let barColorClass = 'bg-gradient-to-r from-[#7C3AED] to-[#A855F7]';
  let statusTextClass = 'text-violet-700';
  let cardBorderClass = 'liquid-glass';
  let statusLabel = 'On track';
  let StatusIcon = CheckCircle2;

  if (isExceeded) {
    barColorClass = 'bg-rose-600';
    statusTextClass = 'text-rose-700';
    cardBorderClass =
      'liquid-glass border-rose-300/90 bg-gradient-to-br from-rose-50/75 to-white/60';
    statusLabel = 'Over budget';
    StatusIcon = AlertCircle;
  } else if (isWarning) {
    barColorClass = 'bg-amber-500';
    statusTextClass = 'text-amber-800';
    cardBorderClass =
      'liquid-glass border-amber-300/90 bg-gradient-to-br from-amber-50/70 to-white/60';
    statusLabel = 'Nearing limit';
    StatusIcon = AlertTriangle;
  }

  const remaining = safeLimit - spent;

  return (
    <div className={`rounded-3xl p-5 transition-colors ${cardBorderClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Monthly Budget Progress
          </h3>
          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
            {safeLimit > 0
              ? `${formatCurrency(spent, currencyCode)} of ${formatCurrency(safeLimit, currencyCode)} spent`
              : 'No monthly budget set yet'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {safeLimit > 0 && (
            <div className={`flex items-center gap-1.5 text-xs font-bold ${statusTextClass}`}>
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
              className="text-xs font-bold text-violet-700 hover:underline min-h-[32px] px-1"
            >
              Adjust
            </button>
          )}
        </div>
      </div>

      {safeLimit > 0 && (
        <>
          {/* Progress Track with 75% Warning Tick & 100% Red Limit Line */}
          <div className="relative pt-1 pb-1">
            <div
              className="relative h-3.5 w-full rounded-full bg-white/65 border border-white/80 overflow-hidden shadow-inner"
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

            {/* 75% Warning Marker */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-amber-400 pointer-events-none"
              style={{ left: '75%' }}
              title="75% warning threshold"
            />
            {/* 100% Red Limit Line */}
            <div
              className="absolute -top-0.5 -bottom-0.5 right-0 w-[3px] rounded-full bg-rose-600 pointer-events-none"
              title="100% red budget limit line"
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
            <span className={isExceeded ? 'font-bold text-rose-700' : ''}>
              {remaining >= 0
                ? `${formatCurrency(remaining, currencyCode)} remaining`
                : `${formatCurrency(Math.abs(remaining), currencyCode)} over red limit`}
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                <span className="inline-block w-2 h-2 rounded-full bg-rose-600" />
                Limit: {formatCurrency(safeLimit, currencyCode)}
              </span>
            </span>
          </div>
        </>
      )}
    </div>
  );
};
