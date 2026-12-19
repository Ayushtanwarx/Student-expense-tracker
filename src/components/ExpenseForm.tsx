import { ArrowDownLeft, ArrowUpRight, Check, Eye, EyeOff, Lock, Users, X } from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CURRENCIES, INCOME_SOURCES, PAYMENT_METHODS } from '../constants/defaults';
import {
  Category,
  CurrencyCode,
  Expense,
  IncomeEntry,
  IncomeSource,
  PaymentMethod,
} from '../types/expense';
import { findExistingAccount, StoredAccountSummary } from '../utils/accountStorage';
import { CategoryIcon } from '../utils/categoryIcons';
import { formatCurrency, getTodayISO, isValidISODate } from '../utils/formatters';
import { ProfileAvatar } from './ProfileAvatar';

export interface SplitRecipientInput {
  name: string;
  accountId?: string;
}

interface ExpenseFormProps {
  open: boolean;
  initialMode?: 'expense' | 'income';
  categories: Category[];
  currencyCode: CurrencyCode;
  initialExpense?: Expense | null;
  initialIncome?: IncomeEntry | null;
  defaultCategoryId?: string;
  availableFriends?: StoredAccountSummary[];
  hasPassword?: boolean;
  onVerifyPassword?: (password: string) => Promise<boolean>;
  onSetPassword?: (password: string) => Promise<void>;
  onClose: () => void;
  onSaveExpense: (data: {
    amount: number;
    categoryId: string;
    date: string;
    note: string;
    paymentMethod: PaymentMethod;
    splitFriendNames?: string[];
    splitRecipients?: SplitRecipientInput[];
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
  availableFriends = [],
  hasPassword = false,
  onVerifyPassword,
  onSetPassword,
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
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [friendNamesInput, setFriendNamesInput] = useState('');
  const [splitPassword, setSplitPassword] = useState('');
  const [splitConfirmPassword, setSplitConfirmPassword] = useState('');
  const [showSplitPassword, setShowSplitPassword] = useState(false);
  const [verifyingSplit, setVerifyingSplit] = useState(false);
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
    setSelectedFriendIds([]);
    setFriendNamesInput('');
    setSplitPassword('');
    setSplitConfirmPassword('');
    setShowSplitPassword(false);
    setVerifyingSplit(false);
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

  const resolvedRecipients = useMemo<SplitRecipientInput[]>(() => {
    const map = new Map<string, SplitRecipientInput>();
    for (const fid of selectedFriendIds) {
      const friend = availableFriends.find((f) => f.id === fid);
      if (friend) {
        map.set(`acct:${friend.id}`, { name: friend.name, accountId: friend.id });
      }
    }
    const manualTokens = friendNamesInput
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);
    for (const token of manualTokens) {
      const matched = findExistingAccount(token, availableFriends);
      if (matched) {
        map.set(`acct:${matched.id}`, { name: matched.name, accountId: matched.id });
      } else {
        map.set(`name:${token.toLowerCase()}`, { name: token });
      }
    }
    return [...map.values()];
  }, [selectedFriendIds, availableFriends, friendNamesInput]);

  if (!open) return null;

  const parsedPreviewAmount = Number(amountStr);
  const splitSharePreview =
    splitEnabled &&
    resolvedRecipients.length > 0 &&
    Number.isFinite(parsedPreviewAmount) &&
    parsedPreviewAmount > 0
      ? Math.round((parsedPreviewAmount / (resolvedRecipients.length + 1)) * 100) / 100
      : 0;

  const toggleFriendSelection = (id: string) => {
    setSelectedFriendIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyingSplit) return;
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
    let splitRecipients: SplitRecipientInput[] | undefined;
    if (splitEnabled && !initialExpense) {
      if (resolvedRecipients.length === 0) {
        setError('Select a registered friend or enter at least one friend name / mobile number.');
        return;
      }

      if (splitPassword.length < 4) {
        setError(
          hasPassword
            ? 'Please enter your account password to confirm this split.'
            : 'Create a password (at least 4 characters) to protect split requests.'
        );
        return;
      }

      setVerifyingSplit(true);
      try {
        if (hasPassword && onVerifyPassword) {
          const ok = await onVerifyPassword(splitPassword);
          if (!ok) {
            setError('Incorrect password. Enter your account password to send this split.');
            setVerifyingSplit(false);
            return;
          }
        } else if (!hasPassword && onSetPassword) {
          if (splitPassword !== splitConfirmPassword) {
            setError('Passwords do not match. Re-enter the same password.');
            setVerifyingSplit(false);
            return;
          }
          await onSetPassword(splitPassword);
        }
      } finally {
        setVerifyingSplit(false);
      }

      splitRecipients = resolvedRecipients;
      splitFriendNames = resolvedRecipients.map((r) => r.name);
    }

    onSaveExpense({
      amount: Math.round(parsedAmount * 100) / 100,
      categoryId,
      date,
      note: note.trim(),
      paymentMethod,
      splitFriendNames,
      splitRecipients,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/35 backdrop-blur-md sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl liquid-glass-modal max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Mobile drag handle affordance */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-400/60" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 pt-3 sm:pt-5 pb-3 border-b border-white/60">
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
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-white/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {/* Expense vs Add Money Switcher (when adding new) */}
          {!isEditing && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl liquid-glass-pill">
              <button
                type="button"
                onClick={() => {
                  setMode('expense');
                  setError(null);
                }}
                className={`min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  mode === 'expense'
                    ? 'bg-white/95 text-rose-600 shadow-sm'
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
                    ? 'bg-white/95 text-emerald-600 shadow-sm'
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
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              {mode === 'income' ? 'Amount Received' : 'Amount Spent'}
            </label>
            <div className="relative flex items-center">
              <span
                className={`absolute left-4 text-2xl font-bold select-none z-10 ${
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
                className="w-full rounded-2xl liquid-glass-input pl-10 pr-4 py-3 text-3xl font-bold tabular-nums text-slate-900 placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-violet-500"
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
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-500/15 border border-emerald-200/80 hover:bg-emerald-500/25 text-emerald-700 text-xs font-bold tabular-nums transition-colors"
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
              <span className="block text-xs font-semibold text-slate-600 mb-2">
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
                          ? 'border-violet-500 bg-violet-500/15 text-violet-950 ring-1 ring-violet-500 shadow-sm'
                          : 'liquid-glass-subtle text-slate-700 hover:bg-white/80'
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
              <span className="block text-xs font-semibold text-slate-600 mb-2">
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
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-950 ring-1 ring-emerald-500 shadow-sm'
                          : 'liquid-glass-subtle text-slate-700 hover:bg-white/80'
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
              <span className="block text-xs font-semibold text-slate-600 mb-1.5">
                Payment Method
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl liquid-glass-pill">
                {PAYMENT_METHODS.map((method) => {
                  const active = paymentMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setPaymentMethod(method)}
                      className={`min-h-[40px] rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                        active
                          ? 'bg-white/95 text-slate-900 shadow-sm'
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
                className="block text-xs font-semibold text-slate-600 mb-1.5"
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
                className="w-full min-h-[44px] rounded-xl liquid-glass-input px-3 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="expense-note"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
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
              className="w-full min-h-[44px] rounded-xl liquid-glass-input px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          {/* Optional Split with Friends toggle (only for new expenses) */}
          {mode === 'expense' && !initialExpense && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSplitEnabled((v) => !v)}
                className="inline-flex items-center gap-2 text-xs font-semibold text-violet-700 hover:underline min-h-[36px]"
              >
                <Users className="w-4 h-4" />
                {splitEnabled ? 'Cancel bill split' : 'Split this bill equally with friends'}
              </button>

              {splitEnabled && (
                <div className="mt-2 p-3.5 rounded-2xl bg-violet-500/10 border border-violet-200/80 space-y-3">
                  {availableFriends.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="block text-xs font-bold text-violet-900">
                        Select registered friend(s)
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {availableFriends.map((friend) => {
                          const active = selectedFriendIds.includes(friend.id);
                          return (
                            <button
                              key={friend.id}
                              type="button"
                              onClick={() => toggleFriendSelection(friend.id)}
                              className={`min-h-[38px] pl-1.5 pr-3 py-1 rounded-full border inline-flex items-center gap-2 text-xs font-semibold transition-all ${
                                active
                                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                                  : 'bg-white/80 text-slate-800 border-white/90 hover:bg-white'
                              }`}
                            >
                              <ProfileAvatar
                                name={friend.name}
                                avatarId={friend.avatarId}
                                photoUrl={friend.photoUrl}
                                className="w-6 h-6 rounded-full"
                                textClassName="text-[10px] font-bold"
                              />
                              <span>{friend.name}</span>
                              {active && <Check className="w-3.5 h-3.5" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="split-friends"
                      className="block text-xs font-medium text-violet-900 mb-1"
                    >
                      {availableFriends.length > 0
                        ? 'Or add friend name / mobile number'
                        : 'Friend mobile number, ID, or name (comma-separated)'}
                    </label>
                    <input
                      id="split-friends"
                      type="text"
                      placeholder="e.g., 9876543210, Rohan"
                      value={friendNamesInput}
                      onChange={(e) => {
                        setFriendNamesInput(e.target.value);
                        if (error) setError(null);
                      }}
                      className="w-full min-h-[40px] rounded-xl liquid-glass-input px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>

                  {splitSharePreview > 0 && (
                    <div className="rounded-xl bg-white/70 border border-white px-3 py-2 text-xs text-slate-800 flex items-center justify-between gap-2">
                      <span>
                        Split {resolvedRecipients.length + 1} ways ({resolvedRecipients.map((r) => r.name).join(', ')} + you)
                      </span>
                      <span className="font-bold tabular-nums text-violet-700 shrink-0">
                        {formatCurrency(splitSharePreview, currencyCode)} each
                      </span>
                    </div>
                  )}

                  <div className="space-y-2 pt-1 border-t border-violet-200/70">
                    <label
                      htmlFor="split-password"
                      className="block text-xs font-bold text-violet-950"
                    >
                      {hasPassword
                        ? 'Enter your password to confirm split *'
                        : 'Create a password to secure split *'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-violet-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                      <input
                        id="split-password"
                        type={showSplitPassword ? 'text' : 'password'}
                        autoComplete={hasPassword ? 'current-password' : 'new-password'}
                        maxLength={64}
                        placeholder={hasPassword ? 'Your account password' : 'At least 4 characters'}
                        value={splitPassword}
                        onChange={(e) => {
                          setSplitPassword(e.target.value);
                          if (error) setError(null);
                        }}
                        className="w-full min-h-[42px] rounded-xl liquid-glass-input pl-9 pr-10 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSplitPassword((v) => !v)}
                        aria-label={showSplitPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-white/60"
                      >
                        {showSplitPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {!hasPassword && (
                      <input
                        type={showSplitPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        maxLength={64}
                        placeholder="Confirm password"
                        value={splitConfirmPassword}
                        onChange={(e) => {
                          setSplitConfirmPassword(e.target.value);
                          if (error) setError(null);
                        }}
                        className="w-full min-h-[42px] rounded-xl liquid-glass-input px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    )}
                  </div>

                  <p className="text-[11px] text-violet-800 leading-relaxed">
                    Registered friends receive an <strong>Accept / Decline</strong> alert. Money is deducted from their wallet <strong>only if they accept</strong>.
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
              className="flex-1 min-h-[48px] rounded-2xl liquid-glass-pill text-sm font-semibold text-slate-700 hover:bg-white/80 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={verifyingSplit}
              className={`flex-[2] min-h-[48px] rounded-2xl text-sm font-bold text-white flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99] disabled:opacity-70 ${
                mode === 'income'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/20'
                  : 'bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] shadow-violet-500/20'
              }`}
            >
              <Check className="w-4 h-4" />
              {verifyingSplit
                ? 'Verifying…'
                : mode === 'income'
                ? initialIncome
                  ? 'Update Money'
                  : 'Add to Wallet'
                : initialExpense
                ? 'Update Expense'
                : splitEnabled
                ? 'Send Split Request'
                : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
