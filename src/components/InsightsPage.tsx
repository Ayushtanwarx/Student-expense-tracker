import { Lightbulb, TrendingDown, TrendingUp } from 'lucide-react';
import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BudgetConfig, Category, CurrencyCode, Expense } from '../types/expense';
import { CategoryIcon } from '../utils/categoryIcons';
import {
  computeInsights,
  formatCurrency,
  formatMonthLabel,
  getMonthKey,
  getPreviousMonthKey,
} from '../utils/formatters';

interface InsightsPageProps {
  expenses: Expense[];
  categories: Category[];
  budget: BudgetConfig;
  currencyCode: CurrencyCode;
}

/**
 * Insights screen:
 * - Month-over-month spending comparison
 * - Top 3 spending categories
 * - Average daily spend & month-end projection
 * - Data-driven tips generated from real transaction history
 */
export const InsightsPage: React.FC<InsightsPageProps> = ({
  expenses,
  categories,
  budget,
  currencyCode,
}) => {
  const insights = computeInsights(expenses, categories, budget.monthlyLimit, currencyCode);
  const currentMonthLabel = formatMonthLabel(getMonthKey());
  const prevMonthLabel = formatMonthLabel(getPreviousMonthKey());

  const chartData = insights.categoryComparison.slice(0, 6).map((item) => ({
    name: item.category.name.split(' ')[0],
    'This Month': item.current,
    'Last Month': item.previous,
  }));

  const isUp = (insights.monthChangePercent ?? 0) > 0;

  return (
    <div className="space-y-6">
      {/* Top 3 Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Month-over-Month ({currentMonthLabel})
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(insights.currentMonthTotal, currencyCode)}
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            {insights.monthChangePercent === null ? (
              <span className="text-slate-500 dark:text-slate-400">
                No transactions logged in {prevMonthLabel}
              </span>
            ) : (
              <>
                {isUp ? (
                  <TrendingUp className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                )}
                <span
                  className={`font-semibold tabular-nums ${
                    isUp
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-teal-600 dark:text-teal-400'
                  }`}
                >
                  {isUp ? `+${insights.monthChangePercent}%` : `${insights.monthChangePercent}%`}
                </span>
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                  vs {formatCurrency(insights.previousMonthTotal, currencyCode)} last month
                </span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Daily Spend
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(insights.averageDailySpend, currencyCode)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Projected month-end: {formatCurrency(insights.projectedMonthTotal, currencyCode)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Previous Month Total
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(insights.previousMonthTotal, currencyCode)}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {prevMonthLabel}
          </p>
        </div>
      </div>

      {/* Top 3 Categories & Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Top 3 Categories */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1">
            Top 3 Spending Categories
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Highest expenses this month
          </p>

          {insights.topCategories.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              Log some expenses this month to reveal your top spending categories.
            </p>
          ) : (
            <div className="space-y-4">
              {insights.topCategories.map((item, idx) => (
                <div key={item.category.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono font-semibold text-slate-400 w-4">
                        0{idx + 1}
                      </span>
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: item.category.color }}
                      >
                        <CategoryIcon icon={item.category.icon} className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.category.name}
                      </span>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(item.amount, currencyCode)}
                      </span>
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                        {item.share}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.share}%`,
                        backgroundColor: item.category.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Smart Data-Driven Tips */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-1">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Spending Insights & Tips
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Generated automatically from your spending history
          </p>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {insights.tips.map((tip, index) => (
              <li
                key={index}
                className="py-3 first:pt-1 last:pb-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300"
              >
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Month-over-Month Category Bar Chart */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Category Comparison: This Month vs Last Month
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Side-by-side breakdown across your active categories
          </p>
        </div>

        {chartData.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">
            Not enough monthly data yet to draw a comparison chart.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.2)"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(val: number) =>
                    formatCurrency(val, currencyCode, { compact: true })
                  }
                />
                <Tooltip
                  formatter={(value) =>
                    formatCurrency(Number(value ?? 0), currencyCode)
                  }
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid rgba(148, 163, 184, 0.25)',
                    backgroundColor: 'rgba(15, 23, 42, 0.94)',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="This Month" fill="#0D9488" radius={[5, 5, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Last Month" fill="#6366F1" radius={[5, 5, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};
