import { ArrowDownLeft, ArrowUpRight, Check, Users, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { CURRENCIES, INCOME_SOURCES, PAYMENT_METHODS } from '../constants/defaults';
import {
  Category,
  CurrencyCode,
  Expense,
  IncomeEntry,
  IncomeSource,
  PaymentMethod,
} from '../types/expense';
import { CategoryIcon } from '../utils/categoryIcons';
import { getTodayISO, isValidISODate } from '../utils/formatters';

interface ExpenseFormProps {
  open: boolean;
  initialMode?: 'expense' | 'income';
  categories: Category[];
  currencyCode: CurrencyCode;
  initialExpense?: Expense | null;
  initialIncome?: IncomeEntry | null;
  defaultCategoryId?: string;
  onClose: () => void;
  onSaveExpense: (data: {
    amount: number;
    categoryId: string;
    date: string;
    note: string;
    paymentMethod: PaymentMethod;
    splitFriendNames?: string[];
  }) => void;
  onSaveIncome: (data: {
    amount: number;
    source: IncomeSource;
    date: string;
    note: string;
    paymentMethod: PaymentMethod;
  }) => void;
}

/**
 * Unified Quick-Action modal for logging an Expense (deducts from Wallet)
 * or adding Inward Money (adds to Wallet, e.g. ₹100 from parents).
 */
export const ExpenseForm: React.FC<ExpenseFormProps> = ({
  open,
  initialMode = 'expense',
  categories,
  currencyCode,
  initialExpense,
  initialIncome,
  defaultCategoryId = 'food',
  onClose,
  onSaveExpense,
  onSaveIncome,
}) => {
  const [mode, setMode] = useState<'expense' | 'income'>(initialMode);
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState(defaultCategoryId);
  const [source, setSource] = useState<IncomeSource>('Parents');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [friendNamesInput, setFriendNamesInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const amountInputRef = useRef<HTMLInputElement>(null);
  const currencySymbol = CURRENCIES[currencyCode]?.symbol ?? '₹';
  const isEditing = !!(initialExpense || initialIncome);

  useEffect(() => {
    if (!open) return;

    if (initialIncome) {
      setMode('income');
      setAmountStr(String(initialIncome.amount));
      setSource(initialIncome.source);
      setDate(initialIncome.date);
      setNote(initialIncome.note);
      setPaymentMethod(initialIncome.paymentMethod);
    } else if (initialExpense) {
      setMode('expense');
      setAmountStr(String(initialExpense.amount));
      setCategoryId(initialExpense.categoryId);
      setDate(initialExpense.date);
      setNote(initialExpense.note);
      setPaymentMethod(initialExpense.paymentMethod);
    } else {
      setMode(initialMode);
      setAmountStr('');
      setCategoryId(
        categories.some((c) => c.id === defaultCategoryId)
          ? defaultCategoryId
          : categories[0]?.id ?? 'food'
      );
      setSource('Parents');
      setDate(getTodayISO());
      setNote('');
      setPaymentMethod('UPI');
    }

    setSplitEnabled(false);
    setFriendNamesInput('');
    setError(null);

    const timer = setTimeout(() => {
      amountInputRef.current?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, [open, initialMode, initialExpense, initialIncome, defaultCategoryId, categories]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(amountStr);

    if (!amountStr.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid positive amount greater than 0.');
      amountInputRef.current?.focus();
      return;
    }

    if (parsedAmount > 100_000_000) {
      setError('Amount is too large. Please enter an amount under 100,000,000.');
      return;
    }

    if (!isValidISODate(date)) {
      setError('Please enter a valid date.');
      return;
    }

    if (mode === 'income') {
      onSaveIncome({
        amount: Math.round(parsedAmount * 100) / 100,
        source,
        date,
        note: note.trim(),
        paymentMethod,
      });
      return;
    }

    let splitFriendNames: string[] | undefined;
    if (splitEnabled && !initialExpense) {
      splitFriendNames = friendNamesInput
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean);
      if (splitFriendNames.length === 0) {
        setError('Enter at least one friend name (comma-separated) or turn off Split.');
        return;
      }
    }

    onSaveExpense({
      amount: Math.round(parsedAmount * 100) / 100,
      categoryId,
      date,
      note: note.trim(),
      paymentMethod,
      splitFriendNames,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white border-t sm:border border-slate-200 shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Mobile drag handle affordance */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 pt-3 sm:pt-5 pb-3 border-b border-slate-100">
          <h2 id="expense-form-title" className="text-lg font-bold text-slate-900">
            {initialIncome
              ? 'Edit Inward Money'
              : initialExpense
              ? 'Edit Expense'
              : mode === 'income'
              ? 'Add Money to Wallet'
              : 'Quick Add Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {/* Expense vs Add Money Switcher (when adding new) */}
          {!isEditing && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100">
              <button
                type="button"
                onClick={() => {
                  setMode('expense');
                  setError(null);
                }}
                className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  mode === 'expense'
                    ? 'bg-white text-rose-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                Spend (-)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('income');
                  setError(null);
                }}
                className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  mode === 'income'
                    ? 'bg-white text-emerald-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4" />
                Add Money (+)
              </button>
            </div>
          )}

          {/* Amount Input */}
          <div>
            <label
              htmlFor="expense-amount"
              className="block text-xs font-semibold text-slate-500 mb-1.5"
            >
              {mode === 'income' ? 'Amount Received' : 'Amount Spent'}
            </label>
            <div className="relative flex items-center">
              <span
                className={`absolute left-4 text-2xl font-bold select-none ${
                  mode === 'income' ? 'text-emerald-600' : 'text-violet-600'
                }`}
              >
                {currencySymbol}
              </span>
              <input
                ref={amountInputRef}
                id="expense-amount"
                type="number"
                inputMode="decimal"
                step="any"
                min="0.01"
                placeholder="0"
                value={amountStr}
                onChange={(e) => {
                  setAmountStr(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-3xl font-bold tabular-nums text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              />
            </div>

            {/* Quick amount chips when adding inward money */}
            {mode === 'income' && !isEditing && (
              <div className="flex flex-wrap gap-2 mt-2.5">
                {[100, 200, 500, 1000, 2000].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmountStr(String(val))}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold tabular-nums transition-colors"
                  >
                    +{currencySymbol}{val}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Category Grid (Expense) OR Source Grid (Inward Money) */}
          {mode === 'expense' ? (
            <div>
              <span className="block text-xs font-semibold text-slate-500 mb-2">
                Category
              </span>
              <div className="grid grid-cols-3 gap-2">
                {categories.map((cat) => {
                  const selected = cat.id === categoryId;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`min-h-[44px] flex items-center gap-2 px-2.5 py-2 rounded-2xl border text-left transition-all ${
                        selected
                          ? 'border-violet-600 bg-violet-50/80 text-violet-900 ring-1 ring-violet-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: cat.color }}
                      >
                        <CategoryIcon icon={cat.icon} className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-xs font-semibold truncate">{cat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <span className="block text-xs font-semibold text-slate-500 mb-2">
                Received From
              </span>
              <div className="grid grid-cols-3 gap-2">
                {INCOME_SOURCES.map((src) => {
                  const selected = src === source;
                  return (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setSource(src)}
                      className={`min-h-[44px] px-2.5 py-2 rounded-2xl border text-xs font-semibold transition-all truncate ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {src}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Payment Method & Date Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-slate-500 mb-1.5">
                Payment Method
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100">
                {PAYMENT_METHODS.map((method) => {
                  const active = paymentMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {method}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="expense-date"
                className="block text-xs font-semibold text-slate-500 mb-1.5"
              >
                Date
              </label>
              <input
                id="expense-date"
                type="date"
                value={date}
                max="2099-12-31"
                onChange={(e) => {
                  setDate(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="expense-note"
              className="block text-xs font-semibold text-slate-500 mb-1.5"
            >
              Note (optional)
            </label>
            <input
              id="expense-note"
              type="text"
              maxLength={120}
              placeholder={
                mode === 'income'
                  ? 'e.g., Got 100 from parents, Tutor pay...'
                  : 'e.g., Canteen lunch, Auto fare, Lab book...'
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          {/* Optional Split with Friends toggle (only for new expenses) */}
          {mode === 'expense' && !initialExpense && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSplitEnabled((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-violet-600 hover:underline min-h-[36px]"
              >
                <Users className="w-4 h-4" />
                {splitEnabled ? 'Cancel bill split' : 'Split this bill equally with friends'}
              </button>

              {splitEnabled && (
                <div className="mt-2 p-3 rounded-xl bg-violet-50/70 border border-violet-200/70 space-y-2">
                  <label
                    htmlFor="split-friends"
                    className="block text-xs font-medium text-violet-900"
                  >
                    Friend names (comma-separated)
                  </label>
                  <input
                    id="split-friends"
                    type="text"
                    placeholder="e.g., Rohan, Meera"
                    value={friendNamesInput}
                    onChange={(e) => setFriendNamesInput(e.target.value)}
                    className="w-full min-h-[40px] rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                  <p className="text-xs text-violet-700">
                    Your share will be deducted from your wallet, and friends&apos; shares will be tracked under Split Bills.
                  </p>
                </div>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] rounded-2xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`flex-[2] min-h-[48px] rounded-2xl text-sm font-bold text-white flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] ${
                mode === 'income'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/20'
                  : 'bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] shadow-violet-500/20'
              }`}
            >
              <Check className="w-4 h-4" />
              {mode === 'income'
                ? initialIncome
                  ? 'Update Money'
                  : 'Add to Wallet'
                : initialExpense
                ? 'Update Expense'
                : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
