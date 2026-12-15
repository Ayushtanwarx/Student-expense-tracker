import { BarChart3 } from 'lucide-react';
import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CurrencyCode, Expense } from '../types/expense';
import { formatCurrency, getLast7Days } from '../utils/formatters';

interface WeeklyBarChartProps {
  expenses: Expense[];
  currencyCode: CurrencyCode;
}

/**
 * Recharts BarChart displaying daily spending across the last 7 calendar days.
 */
export const WeeklyBarChart: React.FC<WeeklyBarChartProps> = ({
  expenses,
  currencyCode,
}) => {
  const days = getLast7Days();
  const dailyTotals = new Map<string, number>();

  for (const exp of expenses) {
    dailyTotals.set(exp.date, (dailyTotals.get(exp.date) ?? 0) + exp.amount);
  }

  const data = days.map((d) => ({
    date: d.iso,
    label: d.label,
    total: dailyTotals.get(d.iso) ?? 0,
  }));

  const weekSum = data.reduce((sum, d) => sum + d.total, 0);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Last 7 Days
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily spending trend
          </p>
        </div>
        <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
          {formatCurrency(weekSum, currencyCode)}
        </span>
      </div>

      {weekSum === 0 ? (
        <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center px-4">
          <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
            <BarChart3 className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Quiet week so far
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Your last 7 days of expenses will appear here as a bar chart.
          </p>
        </div>
      ) : (
        <div className="h-56 w-full flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148, 163, 184, 0.2)"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={52}
                tick={{ fill: '#64748b', fontSize: 11 }}
                tickFormatter={(val: number) =>
                  formatCurrency(val, currencyCode, { compact: true })
                }
              />
              <Tooltip
                cursor={{ fill: 'rgba(13, 148, 136, 0.08)' }}
                formatter={(value) => [
                  formatCurrency(Number(value ?? 0), currencyCode),
                  'Spent',
                ]}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  backgroundColor: 'rgba(15, 23, 42, 0.94)',
                  color: '#f8fafc',
                  fontSize: '12px',
                  padding: '8px 12px',
                }}
                itemStyle={{ color: '#f8fafc' }}
              />
              <Bar
                dataKey="total"
                fill="#0D9488"
                radius={[6, 6, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
