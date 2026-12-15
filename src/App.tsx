import {
  ArrowLeftRight,
  LayoutDashboard,
  Moon,
  PiggyBank,
  Plus,
  Settings,
  Sun,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { BudgetPage } from './components/BudgetPage';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Dashboard } from './components/Dashboard';
import { ExpenseForm } from './components/ExpenseForm';
import { InsightsPage } from './components/InsightsPage';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SettingsPage } from './components/SettingsPage';
import { TransactionsPage } from './components/TransactionsPage';
import {
  createSampleExpenses,
  createSampleRecurring,
  createSampleSplits,
  DEFAULT_BUDGET,
  DEFAULT_CATEGORIES,
  DEFAULT_SAVINGS_GOAL,
  EMPTY_BUDGET,
} from './constants/defaults';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  AppTab,
  BudgetConfig,
  Category,
  CurrencyCode,
  Expense,
  PaymentMethod,
  RecurringExpense,
  SavingsGoal,
  SplitExpense,
  ToastMessage,
} from './types/expense';
import { getMonthKey, getTodayISO } from './utils/formatters';

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budget', label: 'Budget', icon: PiggyBank },
  { id: 'insights', label: 'Insights', icon: TrendingUp },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<AppTab, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Your daily spending at a glance' },
  transactions: { title: 'Transactions', subtitle: 'Search, filter, and manage entries' },
  budget: { title: 'Budget & Goals', subtitle: 'Monthly limits, savings, and recurring bills' },
  insights: { title: 'Insights', subtitle: 'Monthly trends and personalized tips' },
  settings: { title: 'Settings', subtitle: 'Appearance, categories, and CSV backup' },
};

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');

  // Persistent localStorage state
  const [expenses, setExpenses] = useLocalStorage<Expense[]>(
    'studentspend_expenses',
    createSampleExpenses
  );
  const [hasSampleData, setHasSampleData] = useLocalStorage<boolean>(
    'studentspend_sample_active',
    true
  );
  const [categories, setCategories] = useLocalStorage<Category[]>(
    'studentspend_categories',
    DEFAULT_CATEGORIES
  );
  const [budget, setBudget] = useLocalStorage<BudgetConfig>(
    'studentspend_budget',
    DEFAULT_BUDGET
  );
  const [savingsGoal, setSavingsGoal] = useLocalStorage<SavingsGoal | null>(
    'studentspend_savings_goal',
    DEFAULT_SAVINGS_GOAL
  );
  const [recurring, setRecurring] = useLocalStorage<RecurringExpense[]>(
    'studentspend_recurring',
    createSampleRecurring
  );
  const [splits, setSplits] = useLocalStorage<SplitExpense[]>(
    'studentspend_splits',
    createSampleSplits
  );
  const [currencyCode, setCurrencyCode] = useLocalStorage<CurrencyCode>(
    'studentspend_currency',
    'INR'
  );

  // Theme state synced with <html class="dark"> and localStorage
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('studentspend_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('studentspend_theme', theme);
    } catch {
      // Ignore storage write failure
    }
  }, [theme]);

  // Modal & confirmation states
  const [formOpen, setFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const currentMonthKey = getMonthKey();
  const pendingRecurring = useMemo(
    () => recurring.filter((r) => r.active && r.lastAppliedMonth !== currentMonthKey),
    [recurring, currentMonthKey]
  );

  const handleOpenQuickAdd = () => {
    setEditingExpense(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setFormOpen(true);
  };

  const handleSaveExpense = (data: {
    amount: number;
    categoryId: string;
    date: string;
    note: string;
    paymentMethod: PaymentMethod;
    splitFriendNames?: string[];
  }) => {
    if (editingExpense) {
      setExpenses((prev) =>
        prev.map((item) =>
          item.id === editingExpense.id
            ? {
                ...item,
                amount: data.amount,
                categoryId: data.categoryId,
                date: data.date,
                note: data.note,
                paymentMethod: data.paymentMethod,
              }
            : item
        )
      );
      notify('Expense updated.');
    } else if (data.splitFriendNames && data.splitFriendNames.length > 0) {
      // Equal split between user + friends
      const headcount = data.splitFriendNames.length + 1;
      const share = Math.round((data.amount / headcount) * 100) / 100;
      const now = Date.now();
      const catName = categories.find((c) => c.id === data.categoryId)?.name ?? 'Split';
      const title = data.note || `${catName} split`;

      const newExpense: Expense = {
        id: `exp-${now}-${Math.random().toString(36).slice(2, 6)}`,
        amount: share,
        categoryId: data.categoryId,
        date: data.date,
        note: `${title} (your share)`,
        paymentMethod: data.paymentMethod,
        createdAt: now,
      };

      const newSplit: SplitExpense = {
        id: `split-${now}`,
        title,
        totalAmount: data.amount,
        myShare: share,
        date: data.date,
        categoryId: data.categoryId,
        participants: data.splitFriendNames.map((name) => ({
          name,
          share,
          settled: false,
        })),
        createdAt: now,
      };

      setExpenses((prev) => [newExpense, ...prev]);
      setSplits((prev) => [newSplit, ...prev]);
      notify(`Logged your share & created split with ${data.splitFriendNames.length} friend(s).`);
    } else {
      const now = Date.now();
      const newExpense: Expense = {
        id: `exp-${now}-${Math.random().toString(36).slice(2, 6)}`,
        amount: data.amount,
        categoryId: data.categoryId,
        date: data.date,
        note: data.note,
        paymentMethod: data.paymentMethod,
        createdAt: now,
      };
      setExpenses((prev) => [newExpense, ...prev]);
      notify('Expense added.');
    }

    setFormOpen(false);
    setEditingExpense(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingExpense) return;
    setExpenses((prev) => prev.filter((e) => e.id !== deletingExpense.id));
    setDeletingExpense(null);
    notify('Expense deleted.', 'info');
  };

  const handleClearSampleData = () => {
    setExpenses((prev) => prev.filter((e) => !e.id.startsWith('sample-exp-')));
    setSplits((prev) => prev.filter((s) => !s.id.startsWith('split-1') && !s.id.startsWith('split-2')));
    setRecurring((prev) => prev.filter((r) => !r.id.startsWith('rec-')));
    setHasSampleData(false);
    notify('Sample data cleared. Ready for your real expenses.', 'info');
  };

  const handleResetAllData = () => {
    setExpenses([]);
    setCategories(DEFAULT_CATEGORIES);
    setBudget(EMPTY_BUDGET);
    setSavingsGoal(null);
    setRecurring([]);
    setSplits([]);
    setHasSampleData(false);
    setResetConfirmOpen(false);
    notify('All StudentSpend data has been reset.', 'info');
  };

  const handleApplyDueRecurring = () => {
    if (pendingRecurring.length === 0) return;
    const now = Date.now();
    const today = getTodayISO();
    const createdExpenses: Expense[] = pendingRecurring.map((r, idx) => ({
      id: `exp-rec-${now}-${idx}`,
      amount: r.amount,
      categoryId: r.categoryId,
      date: today,
      note: `${r.title} (recurring)`,
      paymentMethod: r.paymentMethod,
      createdAt: now - idx,
      recurringId: r.id,
    }));

    setExpenses((prev) => [...createdExpenses, ...prev]);
    setRecurring((prev) =>
      prev.map((r) =>
        r.active && r.lastAppliedMonth !== currentMonthKey
          ? { ...r, lastAppliedMonth: currentMonthKey }
          : r
      )
    );
    notify(`Logged ${createdExpenses.length} recurring expense(s) for this month.`);
  };

  const handleAddCategory = (cat: Omit<Category, 'id' | 'isCustom'>) => {
    const id = `custom-${Date.now()}`;
    setCategories((prev) => [...prev, { ...cat, id, isCustom: true }]);
  };

  const handleDeleteCategory = (id: string) => {
    // Reassign expenses in deleted category to 'other' so no orphaned category IDs remain
    setExpenses((prev) =>
      prev.map((e) => (e.categoryId === id ? { ...e, categoryId: 'other' } : e))
    );
    setCategories((prev) => prev.filter((c) => c.id !== id));
    notify('Custom category removed. Existing entries moved to Other.', 'info');
  };

  const handleImportExpenses = (imported: Expense[]) => {
    setExpenses((prev) => [...imported, ...prev]);
    setHasSampleData(false);
  };

  const handleToggleSplitSettled = (splitId: string, participantName: string) => {
    setSplits((prev) =>
      prev.map((s) =>
        s.id === splitId
          ? {
              ...s,
              participants: s.participants.map((p) =>
                p.name === participantName ? { ...p, settled: !p.settled } : p
              ),
            }
          : s
      )
    );
  };

  const handleDeleteSplit = (splitId: string) => {
    setSplits((prev) => prev.filter((s) => s.id !== splitId));
    notify('Split bill removed.', 'info');
  };

  const handleAddRecurring = (item: Omit<RecurringExpense, 'id'>) => {
    setRecurring((prev) => [
      ...prev,
      { ...item, id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
    ]);
    notify('Recurring expense added.');
  };

  const handleToggleRecurring = (id: string) => {
    setRecurring((prev) =>
      prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r))
    );
  };

  const handleDeleteRecurring = (id: string) => {
    setRecurring((prev) => prev.filter((r) => r.id !== id));
    notify('Recurring expense removed.', 'info');
  };

  const pageMeta = PAGE_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            StudentSpend
          </span>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={handleOpenQuickAdd}
            className="w-full min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <PWAInstallButton />
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full min-h-[42px] flex items-center justify-between px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <span>{theme === 'dark' ? 'Dark mode' : 'Light mode'}</span>
            {theme === 'dark' ? (
              <Moon className="w-4 h-4 text-indigo-400" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500" />
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen w-full">
        {/* Mobile Sticky Top App Bar (compact 52px) */}
        <header className="sticky top-0 z-20 md:hidden h-13 px-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight truncate">
              {activeTab === 'dashboard' ? 'StudentSpend' : pageMeta.title}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark mode"
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Desktop Page Header */}
        <div className="hidden md:flex items-center justify-between px-8 pt-7 pb-2 max-w-6xl w-full mx-auto">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {pageMeta.title}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {pageMeta.subtitle}
            </p>
          </div>
        </div>

        {/* Main Scrollable Page Content */}
        <main className="flex-1 px-4 sm:px-6 md:px-8 pt-4 md:pt-4 pb-28 md:pb-12 max-w-6xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <Dashboard
              expenses={expenses}
              categories={categories}
              budget={budget}
              currencyCode={currencyCode}
              hasSampleData={hasSampleData}
              dueRecurringCount={pendingRecurring.length}
              pendingRecurring={pendingRecurring}
              onClearSampleData={handleClearSampleData}
              onApplyDueRecurring={handleApplyDueRecurring}
              onNavigate={setActiveTab}
              onQuickAdd={handleOpenQuickAdd}
              onEditExpense={handleOpenEdit}
              onDeleteExpense={setDeletingExpense}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsPage
              expenses={expenses}
              categories={categories}
              splits={splits}
              currencyCode={currencyCode}
              onEditExpense={handleOpenEdit}
              onDeleteExpense={setDeletingExpense}
              onToggleSplitSettled={handleToggleSplitSettled}
              onDeleteSplit={handleDeleteSplit}
              onQuickAdd={handleOpenQuickAdd}
            />
          )}

          {activeTab === 'budget' && (
            <BudgetPage
              expenses={expenses}
              categories={categories}
              budget={budget}
              savingsGoal={savingsGoal}
              recurring={recurring}
              currencyCode={currencyCode}
              onUpdateBudget={setBudget}
              onUpdateSavingsGoal={setSavingsGoal}
              onAddRecurring={handleAddRecurring}
              onToggleRecurring={handleToggleRecurring}
              onDeleteRecurring={handleDeleteRecurring}
              onApplyDueRecurring={handleApplyDueRecurring}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsPage
              expenses={expenses}
              categories={categories}
              budget={budget}
              currencyCode={currencyCode}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              theme={theme}
              currencyCode={currencyCode}
              categories={categories}
              expenses={expenses}
              hasSampleData={hasSampleData}
              onToggleTheme={toggleTheme}
              onChangeCurrency={setCurrencyCode}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onImportExpenses={handleImportExpenses}
              onClearSampleData={handleClearSampleData}
              onRequestResetAll={() => setResetConfirmOpen(true)}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Floating "+" Quick Add Button */}
      <button
        type="button"
        onClick={handleOpenQuickAdd}
        aria-label="Add expense"
        className="fixed z-30 right-4 bottom-20 md:right-8 md:bottom-8 w-14 h-14 rounded-2xl bg-teal-600 hover:bg-teal-700 active:scale-95 text-white shadow-lg shadow-teal-600/30 flex items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Mobile Fixed Bottom Navigation Bar (compact 60px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 md:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 h-[60px]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                  active
                    ? 'text-teal-600 dark:text-teal-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] leading-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Add / Edit Expense Modal */}
      <ExpenseForm
        open={formOpen}
        categories={categories}
        currencyCode={currencyCode}
        initialExpense={editingExpense}
        onClose={() => {
          setFormOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={!!deletingExpense}
        title="Delete Expense"
        description={
          deletingExpense
            ? `Are you sure you want to remove "${
                deletingExpense.note ||
                categories.find((c) => c.id === deletingExpense.categoryId)?.name ||
                'this expense'
              }"?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingExpense(null)}
      />

      {/* Reset All Data Confirmation Modal */}
      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset All Data?"
        description="This will permanently erase all expenses, budgets, savings goals, custom categories, and split bills stored in this browser."
        confirmLabel="Reset everything"
        destructive
        onConfirm={handleResetAllData}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed top-16 md:top-6 right-4 z-50 flex flex-col gap-2 pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold shadow-lg border transition-all ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : toast.type === 'info'
                ? 'bg-slate-800 text-white border-slate-700'
                : 'bg-teal-600 text-white border-teal-500'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>

      {/* Offline Indicator */}
      <OfflineIndicator />
    </div>
  );
}
