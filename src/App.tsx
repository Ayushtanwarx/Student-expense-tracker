import {
  ArrowLeftRight,
  BarChart3,
  Flame,
  Gamepad2,
  LayoutDashboard,
  PiggyBank,
  Plus,
  Settings,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BudgetPage } from './components/BudgetPage';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Dashboard } from './components/Dashboard';
import { ExpenseForm } from './components/ExpenseForm';
import { GamesPage } from './components/GamesPage';
import { InsightsPage } from './components/InsightsPage';
import { OnboardingForm } from './components/OnboardingForm';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SettingsPage } from './components/SettingsPage';
import { TransactionsPage } from './components/TransactionsPage';
import {
  AVATAR_PRESETS,
  BADGE_DEFINITIONS,
  createEmptyGamification,
  createInitialGamification,
  createSampleExpenses,
  createSampleIncomes,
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
  BadgeId,
  BudgetConfig,
  Category,
  CurrencyCode,
  Expense,
  GamificationState,
  IncomeEntry,
  IncomeSource,
  PaymentMethod,
  RecurringExpense,
  SavingsGoal,
  SplitExpense,
  ToastMessage,
  UserProfile,
} from './types/expense';
import { getMonthKey, getTodayISO } from './utils/formatters';

const DESKTOP_NAV_ITEMS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budget', label: 'My Plan', icon: PiggyBank },
  { id: 'insights', label: 'Report', icon: TrendingUp },
  { id: 'games', label: 'Games & Streaks', icon: Gamepad2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<AppTab, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Your wallet balance & daily spending' },
  transactions: { title: 'Transactions', subtitle: 'Expenses, inward money, and split bills' },
  budget: { title: 'My Plan', subtitle: 'Monthly limits, savings goals, and recurring bills' },
  insights: { title: 'Report & Insights', subtitle: 'Monthly trends and smart student tips' },
  games: { title: 'Games & Streaks', subtitle: 'Keep your streak alive, play games, and collect badges' },
  settings: { title: 'Settings', subtitle: 'Profile, categories, and CSV backup' },
};

function getYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');

  // Ensure light theme is always active (no dark theme)
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    try {
      localStorage.removeItem('studentspend_theme');
    } catch {
      // Ignore storage error
    }
  }, []);

  // Student Profile (null on first launch -> OnboardingForm)
  const [profile, setProfile] = useLocalStorage<UserProfile | null>(
    'studentspend_profile',
    null
  );

  // Persistent localStorage state
  const [expenses, setExpenses] = useLocalStorage<Expense[]>(
    'studentspend_expenses',
    createSampleExpenses
  );
  const [incomes, setIncomes] = useLocalStorage<IncomeEntry[]>(
    'studentspend_incomes',
    createSampleIncomes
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
  const [gamification, setGamification] = useLocalStorage<GamificationState>(
    'studentspend_gamification',
    createInitialGamification
  );

  // Modal & confirmation states
  const [formOpen, setFormOpen] = useState(false);
  const [formInitialMode, setFormInitialMode] = useState<'expense' | 'income'>('expense');
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingIncome, setEditingIncome] = useState<IncomeEntry | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [deletingIncome, setDeletingIncome] = useState<IncomeEntry | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const awardProgress = useCallback(
    (opts: {
      xpGain?: number;
      touchStreak?: boolean;
      extraBadges?: BadgeId[];
      quizScore?: number;
      arcadeScore?: number;
    }) => {
      const todayISO = getTodayISO();
      const yesterdayISO = getYesterdayISO();

      setGamification((prev) => {
        let nextStreak = prev.currentStreak;
        let nextLastDate = prev.lastActiveDate;

        if (opts.touchStreak) {
          if (prev.lastActiveDate === todayISO) {
            nextStreak = Math.max(1, prev.currentStreak);
          } else if (prev.lastActiveDate === yesterdayISO) {
            nextStreak = prev.currentStreak + 1;
          } else {
            nextStreak = 1;
          }
          nextLastDate = todayISO;
        }

        const nextLongest = Math.max(prev.longestStreak, nextStreak);
        const candidates = new Set<BadgeId>(prev.unlockedBadges);

        if (opts.touchStreak) candidates.add('first_step');
        if (nextStreak >= 3) candidates.add('streak_3');
        if (nextStreak >= 7) candidates.add('streak_7');
        if (opts.extraBadges) {
          for (const b of opts.extraBadges) candidates.add(b);
        }

        let badgeBonusXp = 0;
        const newlyUnlocked: string[] = [];
        for (const id of candidates) {
          if (!prev.unlockedBadges.includes(id)) {
            const def = BADGE_DEFINITIONS.find((d) => d.id === id);
            if (def) {
              badgeBonusXp += def.xpReward;
              newlyUnlocked.push(def.title);
            }
          }
        }

        if (newlyUnlocked.length > 0) {
          setTimeout(() => {
            notify(`Badge unlocked: ${newlyUnlocked.join(', ')}!`);
          }, 150);
        }

        return {
          ...prev,
          xp: prev.xp + (opts.xpGain ?? 0) + badgeBonusXp,
          currentStreak: nextStreak,
          longestStreak: nextLongest,
          lastActiveDate: nextLastDate,
          unlockedBadges: [...candidates],
          quizHighScore:
            opts.quizScore !== undefined
              ? Math.max(prev.quizHighScore, opts.quizScore)
              : prev.quizHighScore,
          arcadeHighScore:
            opts.arcadeScore !== undefined
              ? Math.max(prev.arcadeHighScore, opts.arcadeScore)
              : prev.arcadeHighScore,
        };
      });
    },
    [notify, setGamification]
  );

  // Passive badges
  useEffect(() => {
    const currentMonthKey = getMonthKey();
    const monthSpend = expenses
      .filter((e) => e.date.startsWith(currentMonthKey))
      .reduce((s, e) => s + e.amount, 0);

    const toUnlock: BadgeId[] = [];
    if (
      budget.monthlyLimit > 0 &&
      monthSpend > 0 &&
      monthSpend <= budget.monthlyLimit * 0.75 &&
      !gamification.unlockedBadges.includes('budget_guardian')
    ) {
      toUnlock.push('budget_guardian');
    }
    if (
      savingsGoal &&
      savingsGoal.savedAmount > 0 &&
      !gamification.unlockedBadges.includes('goal_getter')
    ) {
      toUnlock.push('goal_getter');
    }
    if (toUnlock.length > 0) {
      awardProgress({ extraBadges: toUnlock });
    }
  }, [expenses, budget.monthlyLimit, savingsGoal, gamification.unlockedBadges, awardProgress]);

  const currentMonthKey = getMonthKey();
  const pendingRecurring = useMemo(
    () => recurring.filter((r) => r.active && r.lastAppliedMonth !== currentMonthKey),
    [recurring, currentMonthKey]
  );

  const handleCompleteOnboarding = (
    newProfile: UserProfile,
    monthlyBudget: number,
    startingWalletAmount?: number
  ) => {
    setProfile(newProfile);
    setBudget((prev) => ({
      ...prev,
      monthlyLimit: monthlyBudget,
    }));
    if (startingWalletAmount && startingWalletAmount > 0) {
      setIncomes((prev) => [
        {
          id: `inc-init-${Date.now()}`,
          amount: startingWalletAmount,
          source: 'Pocket Money',
          date: getTodayISO(),
          note: 'Starting wallet balance',
          paymentMethod: 'UPI',
          createdAt: Date.now(),
        },
        ...prev,
      ]);
    }
    setActiveTab('dashboard');
    notify(`Welcome, ${newProfile.name}!`);
  };

  if (!profile) {
    return (
      <OnboardingForm
        initialBudget={budget.monthlyLimit}
        currencyCode={currencyCode}
        onChangeCurrency={setCurrencyCode}
        onSaveProfile={handleCompleteOnboarding}
      />
    );
  }

  const handleOpenQuickAdd = (mode: 'expense' | 'income' = 'expense') => {
    setEditingExpense(null);
    setEditingIncome(null);
    setFormInitialMode(mode);
    setFormOpen(true);
  };

  const handleOpenEditExpense = (expense: Expense) => {
    setEditingIncome(null);
    setEditingExpense(expense);
    setFormInitialMode('expense');
    setFormOpen(true);
  };

  const handleOpenEditIncome = (income: IncomeEntry) => {
    setEditingExpense(null);
    setEditingIncome(income);
    setFormInitialMode('income');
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
      awardProgress({ xpGain: 20, touchStreak: true, extraBadges: ['bill_splitter'] });
      notify('Split logged & deducted from wallet! +20 XP');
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
      awardProgress({ xpGain: 15, touchStreak: true });
      notify('Expense saved & deducted from wallet! +15 XP');
    }

    setFormOpen(false);
    setEditingExpense(null);
  };

  const handleSaveIncome = (data: {
    amount: number;
    source: IncomeSource;
    date: string;
    note: string;
    paymentMethod: PaymentMethod;
  }) => {
    if (editingIncome) {
      setIncomes((prev) =>
        prev.map((item) =>
          item.id === editingIncome.id
            ? {
                ...item,
                amount: data.amount,
                source: data.source,
                date: data.date,
                note: data.note,
                paymentMethod: data.paymentMethod,
              }
            : item
        )
      );
      notify('Wallet top-up updated.');
    } else {
      const now = Date.now();
      const newIncome: IncomeEntry = {
        id: `inc-${now}-${Math.random().toString(36).slice(2, 6)}`,
        amount: data.amount,
        source: data.source,
        date: data.date,
        note: data.note,
        paymentMethod: data.paymentMethod,
        createdAt: now,
      };
      setIncomes((prev) => [newIncome, ...prev]);
      awardProgress({ xpGain: 10, touchStreak: true });
      notify('Money added to your wallet! +10 XP');
    }

    setFormOpen(false);
    setEditingIncome(null);
  };

  const handleConfirmDeleteExpense = () => {
    if (!deletingExpense) return;
    setExpenses((prev) => prev.filter((e) => e.id !== deletingExpense.id));
    setDeletingExpense(null);
    notify('Expense removed & refunded to wallet.', 'info');
  };

  const handleConfirmDeleteIncome = () => {
    if (!deletingIncome) return;
    setIncomes((prev) => prev.filter((i) => i.id !== deletingIncome.id));
    setDeletingIncome(null);
    notify('Inward money entry deleted.', 'info');
  };

  const handleClearSampleData = () => {
    setExpenses((prev) => prev.filter((e) => !e.id.startsWith('sample-exp-')));
    setIncomes((prev) => prev.filter((i) => !i.id.startsWith('sample-inc-')));
    setSplits((prev) =>
      prev.filter((s) => !s.id.startsWith('split-1') && !s.id.startsWith('split-2'))
    );
    setRecurring((prev) => prev.filter((r) => !r.id.startsWith('rec-')));
    setHasSampleData(false);
    notify('Sample data cleared. Ready for your real wallet & expenses.', 'info');
  };

  const handleResetAllData = () => {
    setExpenses([]);
    setIncomes([]);
    setCategories(DEFAULT_CATEGORIES);
    setBudget(EMPTY_BUDGET);
    setSavingsGoal(null);
    setRecurring([]);
    setSplits([]);
    setGamification(createEmptyGamification());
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
    awardProgress({ xpGain: 15, touchStreak: true });
    notify(`Logged ${createdExpenses.length} recurring bill(s).`);
  };

  const handleAddCategory = (cat: Omit<Category, 'id' | 'isCustom'>) => {
    const id = `custom-${Date.now()}`;
    setCategories((prev) => [...prev, { ...cat, id, isCustom: true }]);
  };

  const handleDeleteCategory = (id: string) => {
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

  const handleSpinWheel = (challengeTitle: string, rewardXp: number) => {
    const todayISO = getTodayISO();
    setGamification((prev) => ({
      ...prev,
      spinsCount: prev.spinsCount + 1,
      dailyChallenge:
        prev.dailyChallenge?.date === todayISO
          ? prev.dailyChallenge
          : { date: todayISO, title: challengeTitle, rewardXp, completed: false },
    }));
    notify(`Mission spun: ${challengeTitle}`, 'info');
  };

  const handleCompleteDailyChallenge = () => {
    const challenge = gamification.dailyChallenge;
    if (!challenge || challenge.completed) return;
    setGamification((prev) => ({
      ...prev,
      dailyChallenge: prev.dailyChallenge
        ? { ...prev.dailyChallenge, completed: true }
        : null,
    }));
    awardProgress({ xpGain: challenge.rewardXp, extraBadges: ['spin_champion'] });
    notify(`Challenge completed! +${challenge.rewardXp} XP`);
  };

  const handleTriviaComplete = (score: number, earnedXp: number) => {
    const extraBadges: BadgeId[] = score >= 4 ? ['quiz_whiz'] : [];
    awardProgress({ xpGain: earnedXp, extraBadges, quizScore: score });
    notify(`Quiz finished! +${earnedXp} XP`);
  };

  const handleArcadeComplete = (score: number, earnedXp: number) => {
    awardProgress({ xpGain: earnedXp, arcadeScore: score });
    notify(`Speed Sort finished! +${earnedXp} XP`);
  };

  const pageMeta = PAGE_TITLES[activeTab];
  const avatarPreset =
    AVATAR_PRESETS.find((a) => a.id === profile.avatarId) ?? AVATAR_PRESETS[0];
  const initials =
    profile.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'ST';

  return (
    <div className="min-h-[100dvh] w-full max-w-full overflow-x-hidden touch-pan-y bg-[#F6F5FA] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 border-r border-slate-200/80 bg-white z-30">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            StudentSpend
          </span>
        </div>

        <div className="px-4 pt-4 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="w-full rounded-2xl bg-[#F8F7FC] border border-purple-100 p-3 flex items-center gap-3 text-left hover:border-violet-300 transition-colors"
          >
            <div
              className={`w-10 h-10 rounded-full bg-gradient-to-br ${avatarPreset.bg} text-white font-bold text-xs flex items-center justify-center shrink-0`}
            >
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 truncate">{profile.name}</p>
              <p className="text-[11px] text-slate-500 truncate">
                {gamification.currentStreak}d streak · {gamification.xp} XP
              </p>
            </div>
          </button>
        </div>

        <div className="px-4 py-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleOpenQuickAdd('expense')}
            className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleOpenQuickAdd('income')}
            className="min-h-[44px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            Money
          </button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1" aria-label="Main navigation">
          {DESKTOP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-violet-50 text-violet-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <PWAInstallButton />
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-[100dvh] w-full max-w-full overflow-x-hidden">
        {/* Mobile Fixed/Sticky Top App Bar */}
        <header className="sticky top-0 z-20 md:hidden h-13 px-4 bg-white/95 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#A855F7] text-white flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="text-base font-bold tracking-tight truncate">
              {activeTab === 'dashboard' ? 'StudentSpend' : pageMeta.title}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('insights')}
              aria-label="Report and insights"
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center ${
                activeTab === 'insights'
                  ? 'bg-violet-50 text-violet-600'
                  : 'text-slate-600'
              }`}
            >
              <BarChart3 className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              aria-label="Settings and profile"
              className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center ${
                activeTab === 'settings'
                  ? 'bg-violet-50 text-violet-600'
                  : 'text-slate-600'
              }`}
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Desktop Page Header */}
        <div className="hidden md:flex items-center justify-between px-8 pt-7 pb-2 max-w-6xl w-full mx-auto">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {pageMeta.title}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">{pageMeta.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('games')}
            className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-purple-200 text-xs font-bold text-violet-700 shadow-sm hover:border-violet-400 transition-colors"
          >
            <Flame className="w-4 h-4 text-orange-500" />
            <span className="tabular-nums">
              {gamification.currentStreak}d streak · {gamification.xp} XP
            </span>
          </button>
        </div>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 px-4 sm:px-6 md:px-8 pt-4 md:pt-4 pb-28 md:pb-12 max-w-6xl w-full mx-auto overflow-x-hidden">
          {activeTab === 'dashboard' && (
            <Dashboard
              profile={profile}
              expenses={expenses}
              incomes={incomes}
              categories={categories}
              budget={budget}
              gamification={gamification}
              currencyCode={currencyCode}
              hasSampleData={hasSampleData}
              dueRecurringCount={pendingRecurring.length}
              pendingRecurring={pendingRecurring}
              onClearSampleData={handleClearSampleData}
              onApplyDueRecurring={handleApplyDueRecurring}
              onNavigate={setActiveTab}
              onQuickAdd={handleOpenQuickAdd}
              onEditExpense={handleOpenEditExpense}
              onDeleteExpense={setDeletingExpense}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsPage
              expenses={expenses}
              incomes={incomes}
              categories={categories}
              splits={splits}
              currencyCode={currencyCode}
              onEditExpense={handleOpenEditExpense}
              onDeleteExpense={setDeletingExpense}
              onEditIncome={handleOpenEditIncome}
              onDeleteIncome={setDeletingIncome}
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

          {activeTab === 'games' && (
            <GamesPage
              gamification={gamification}
              onSpinWheel={handleSpinWheel}
              onCompleteDailyChallenge={handleCompleteDailyChallenge}
              onTriviaComplete={handleTriviaComplete}
              onArcadeComplete={handleArcadeComplete}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              profile={profile}
              currencyCode={currencyCode}
              categories={categories}
              expenses={expenses}
              hasSampleData={hasSampleData}
              onUpdateProfile={setProfile}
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

      {/* Desktop Floating "+" Quick Add Button */}
      <button
        type="button"
        onClick={() => handleOpenQuickAdd('expense')}
        aria-label="Add expense or money"
        className="hidden md:flex fixed z-30 right-8 bottom-8 w-14 h-14 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A855F7] hover:scale-105 active:scale-95 text-white shadow-xl shadow-violet-600/35 items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Fixed Rock-Solid Mobile Bottom Navigation Footer with Centered Purple "+" */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white border-t border-slate-200/90 shadow-[0_-6px_24px_rgba(15,23,42,0.06)] pb-safe transform-gpu select-none touch-manipulation"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
              activeTab === 'dashboard'
                ? 'text-violet-700 font-bold'
                : 'text-slate-400'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[10px] leading-tight whitespace-nowrap">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('transactions')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
              activeTab === 'transactions'
                ? 'text-violet-700 font-bold'
                : 'text-slate-400'
            }`}
          >
            <ArrowLeftRight className="w-5 h-5" />
            <span className="text-[10px] leading-tight whitespace-nowrap">History</span>
          </button>

          {/* Center Fixed Purple "+" Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => handleOpenQuickAdd('expense')}
              aria-label="Add expense or money"
              className="-mt-6 w-14 h-14 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A855F7] active:scale-95 text-white shadow-lg shadow-violet-500/40 border-4 border-white flex items-center justify-center transition-transform"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('budget')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
              activeTab === 'budget'
                ? 'text-violet-700 font-bold'
                : 'text-slate-400'
            }`}
          >
            <PiggyBank className="w-5 h-5" />
            <span className="text-[10px] leading-tight whitespace-nowrap">Plan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('games')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors ${
              activeTab === 'games'
                ? 'text-violet-700 font-bold'
                : 'text-slate-400'
            }`}
          >
            <Gamepad2 className="w-5 h-5" />
            <span className="text-[10px] leading-tight whitespace-nowrap">Play</span>
          </button>
        </div>
      </nav>

      {/* Quick Add / Edit Expense & Inward Money Modal */}
      <ExpenseForm
        open={formOpen}
        initialMode={formInitialMode}
        categories={categories}
        currencyCode={currencyCode}
        initialExpense={editingExpense}
        initialIncome={editingIncome}
        onClose={() => {
          setFormOpen(false);
          setEditingExpense(null);
          setEditingIncome(null);
        }}
        onSaveExpense={handleSaveExpense}
        onSaveIncome={handleSaveIncome}
      />

      {/* Delete Expense Confirmation Modal */}
      <ConfirmDialog
        open={!!deletingExpense}
        title="Delete Expense"
        description={
          deletingExpense
            ? `Remove "${
                deletingExpense.note ||
                categories.find((c) => c.id === deletingExpense.categoryId)?.name ||
                'this expense'
              }"? Its amount will be restored to your wallet balance.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDeleteExpense}
        onCancel={() => setDeletingExpense(null)}
      />

      {/* Delete Inward Money Confirmation Modal */}
      <ConfirmDialog
        open={!!deletingIncome}
        title="Delete Inward Money"
        description={
          deletingIncome
            ? `Remove "${deletingIncome.note || deletingIncome.source}"? Your wallet balance will update automatically.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={handleConfirmDeleteIncome}
        onCancel={() => setDeletingIncome(null)}
      />

      {/* Reset All Data Confirmation Modal */}
      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset All Data?"
        description="This will permanently erase your wallet money, expenses, budgets, savings goals, streaks, badges, custom categories, and split bills stored in this browser."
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
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold shadow-lg border transition-all ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : toast.type === 'info'
                ? 'bg-slate-900 text-white border-slate-700'
                : 'bg-violet-600 text-white border-violet-500'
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
