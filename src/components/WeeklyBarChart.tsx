import { BarChart3 } from 'lucide-react';
import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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

const BAR_COLORS = [
  '#8B5CF6',
  '#38BDF8',
  '#22C55E',
  '#FB923C',
  '#EC4899',
  '#6366F1',
  '#7C3AED',
];

/**
 * Colorful 7-day daily spending bar chart.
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
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Last 7 Days
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Daily spending trend
          </p>
        </div>
        <span className="text-sm font-bold tabular-nums text-violet-700 dark:text-violet-300">
          {formatCurrency(weekSum, currencyCode)}
        </span>
      </div>

      {weekSum === 0 ? (
        <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center px-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-500 flex items-center justify-center mb-3">
            <BarChart3 className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Quiet week so far
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Your last 7 days of expenses will appear here as colorful bars.
          </p>
        </div>
      ) : (
        <div className="h-60 w-full flex-1">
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
                cursor={{ fill: 'rgba(139, 92, 246, 0.08)' }}
                formatter={(value) => [
                  formatCurrency(Number(value ?? 0), currencyCode),
                  'Spent',
                ]}
                contentStyle={{
                  borderRadius: '14px',
                  border: 'none',
                  backgroundColor: '#0F172A',
                  color: '#F8FAFC',
                  fontSize: '12px',
                  padding: '8px 12px',
                }}
                itemStyle={{ color: '#F8FAFC' }}
              />
              <Bar dataKey="total" radius={[8, 8, 0, 0]} maxBarSize={36}>
                {data.map((entry, idx) => (
                  <Cell key={entry.date} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
