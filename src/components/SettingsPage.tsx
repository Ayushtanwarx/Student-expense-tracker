import {
  Download,
  Moon,
  Plus,
  RotateCcw,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import {
  CURRENCIES,
  CUSTOM_COLOR_SWATCHES,
  CUSTOM_ICON_OPTIONS,
} from '../constants/defaults';
import { Category, CategoryIconKey, CurrencyCode, Expense } from '../types/expense';
import { CategoryIcon } from '../utils/categoryIcons';
import { exportExpensesToCSV, parseExpensesCSV } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPageProps {
  theme: 'light' | 'dark';
  currencyCode: CurrencyCode;
  categories: Category[];
  expenses: Expense[];
  hasSampleData: boolean;
  onToggleTheme: () => void;
  onChangeCurrency: (code: CurrencyCode) => void;
  onAddCategory: (category: Omit<Category, 'id' | 'isCustom'>) => void;
  onDeleteCategory: (id: string) => void;
  onImportExpenses: (expenses: Expense[]) => void;
  onClearSampleData: () => void;
  onRequestResetAll: () => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'error') => void;
}

/**
 * Settings screen:
 * - Light/Dark mode toggle
 * - Currency selector (INR default)
 * - Custom Category creator & manager
 * - CSV Export, CSV Import, Clear Sample Data, Reset All Data
 * - PWA Installation control
 */
export const SettingsPage: React.FC<SettingsPageProps> = ({
  theme,
  currencyCode,
  categories,
  expenses,
  hasSampleData,
  onToggleTheme,
  onChangeCurrency,
  onAddCategory,
  onDeleteCategory,
  onImportExpenses,
  onClearSampleData,
  onRequestResetAll,
  onNotify,
}) => {
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState<CategoryIconKey>('coffee');
  const [catColor, setCatColor] = useState(CUSTOM_COLOR_SWATCHES[0]);
  const [importSummary, setImportSummary] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const customCategories = categories.filter((c) => c.isCustom);

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      onNotify(`Category "${trimmed}" already exists.`, 'error');
      return;
    }
    onAddCategory({
      name: trimmed,
      icon: catIcon,
      color: catColor,
    });
    setCatName('');
    onNotify(`Added category "${trimmed}".`, 'success');
  };

  const handleExportCSV = () => {
    if (expenses.length === 0) {
      onNotify('There are no transactions to export yet.', 'info');
      return;
    }
    const csv = exportExpensesToCSV(expenses, categories);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `studentspend-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(`Exported ${expenses.length} expenses to CSV.`, 'success');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseExpensesCSV(text, categories);
      if (result.error) {
        setImportSummary(result.error);
        onNotify(result.error, 'error');
      } else if (result.imported.length === 0) {
        const msg = 'No valid expense rows found. Expected columns: Date, Category, Amount, Payment Method, Note.';
        setImportSummary(msg);
        onNotify(msg, 'error');
      } else {
        onImportExpenses(result.imported);
        const msg = `Imported ${result.imported.length} expense(s)${
          result.skippedCount > 0 ? ` (${result.skippedCount} invalid rows skipped)` : ''
        }.`;
        setImportSummary(msg);
        onNotify(msg, 'success');
      }
    } catch {
      onNotify('Could not read the selected file.', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Preferences: Appearance & Currency */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Theme
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                Light mode
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-600" />
                Dark mode
              </>
            )}
          </button>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center justify-between gap-4">
          <div>
            <label
              htmlFor="currency-select"
              className="block text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Currency
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Applies to all amounts and charts
            </p>
          </div>
          <select
            id="currency-select"
            value={currencyCode}
            onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
            className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Custom Categories */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Custom Categories
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Add your own categories alongside the 9 built-in student defaults
          </p>
        </div>

        <form onSubmit={handleCreateCategory} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="custom-category-name"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Category Name
              </label>
              <input
                id="custom-category-name"
                type="text"
                maxLength={28}
                placeholder="e.g., Campus Cafe, Laundry, Club Dues"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label
                htmlFor="custom-category-icon"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Icon
              </label>
              <select
                id="custom-category-icon"
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value as CategoryIconKey)}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {CUSTOM_ICON_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                Color:
              </span>
              {CUSTOM_COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setCatColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`w-7 h-7 rounded-lg transition-transform ${
                    catColor === hex
                      ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900 scale-110'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            <button
              type="submit"
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Category
            </button>
          </div>
        </form>

        {customCategories.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
            {customCategories.map((cat) => (
              <div key={cat.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {cat.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat.id)}
                  aria-label={`Delete custom category ${cat.name}`}
                  className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Data Tools: Export / Import / Clear Sample / Reset */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Data Backup & Tools
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All your data stays privately in this browser&apos;s localStorage
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors"
          >
            <Download className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            Export CSV
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Import expenses from CSV"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors"
          >
            <Upload className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Import CSV
          </button>

          {hasSampleData && (
            <button
              type="button"
              onClick={onClearSampleData}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Clear sample data
            </button>
          )}

          <button
            type="button"
            onClick={onRequestResetAll}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-sm font-semibold text-rose-700 dark:text-rose-300 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Reset all data
          </button>
        </div>

        {importSummary && (
          <p className="text-xs text-slate-600 dark:text-slate-300">{importSummary}</p>
        )}

        <p className="text-xs text-slate-400 dark:text-slate-500">
          CSV format: Date (YYYY-MM-DD), Category, Amount, Payment Method (UPI/Cash/Card), Note
        </p>
      </div>

      {/* Install App (PWA) */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Install StudentSpend
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Add to your home screen for quick 3-tap logging offline
            </p>
          </div>
        </div>
        <PWAInstallButton variant="card" />
      </div>
    </div>
  );
};
