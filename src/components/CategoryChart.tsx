import { PieChart as PieChartIcon } from 'lucide-react';
import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Category, CurrencyCode, Expense } from '../types/expense';
import { formatCurrency } from '../utils/formatters';

interface CategoryChartProps {
  expenses: Expense[];
  categories: Category[];
  currencyCode: CurrencyCode;
}

interface ChartDatum {
  id: string;
  name: string;
  value: number;
  color: string;
  share: number;
}

/**
 * Recharts Doughnut chart displaying current month's spending distribution by category.
 */
export const CategoryChart: React.FC<CategoryChartProps> = ({
  expenses,
  categories,
  currencyCode,
}) => {
  const totalsByCategory = new Map<string, number>();
  for (const exp of expenses) {
    totalsByCategory.set(exp.categoryId, (totalsByCategory.get(exp.categoryId) ?? 0) + exp.amount);
  }

  const grandTotal = expenses.reduce((sum, e) => sum + e.amount, 0);

  const data: ChartDatum[] = categories
    .map((cat) => {
      const value = totalsByCategory.get(cat.id) ?? 0;
      return {
        id: cat.id,
        name: cat.name,
        value,
        color: cat.color,
        share: grandTotal > 0 ? Math.round((value / grandTotal) * 100) : 0,
      };
    })
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Spending by Category
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current month breakdown
          </p>
        </div>
        {grandTotal > 0 && (
          <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(grandTotal, currencyCode)}
          </span>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex-1 min-h-[240px] flex flex-col items-center justify-center text-center px-4">
          <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
            <PieChartIcon className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No category data this month
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Add an expense to see where your money goes.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center flex-1">
          <div className="relative h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={2}
                  stroke="none"
                >
                  {data.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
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
              </PieChart>
            </ResponsiveContainer>

            {/* Center readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-2">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total
              </span>
              <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100 max-w-[96px] truncate">
                {formatCurrency(grandTotal, currencyCode, { compact: grandTotal >= 100000 })}
              </span>
            </div>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {data.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs py-1"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(item.value, currencyCode)}
                  </span>
                  <span className="text-slate-400 dark:text-slate-500 w-8 text-right">
                    {item.share}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
