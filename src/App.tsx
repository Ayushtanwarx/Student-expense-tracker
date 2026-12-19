import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  Award,
  BarChart3,
  Bell,
  CheckCircle2,
  Flame,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Plus,
  Settings,
  TrendingUp,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { auth, syncGoogleUserProfileToFirestore } from './firebase';
import {
  CloudSyncTracker,
  createCloudSyncTracker,
  fetchCloudAccountData,
  pushFullWorkspaceToCloud,
  subscribeToCloudAccount,
  syncWorkspaceDiffToCloud,
  toSafeDocId,
} from './utils/cloudSync';
import { BadgeGiftModal } from './components/Badge3DCard';
import { BadgesPage } from './components/BadgesPage';
import { BrandLogo } from './components/BrandLogo';
import { BudgetPage } from './components/BudgetPage';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Dashboard } from './components/Dashboard';
import { ExpenseForm, SplitRecipientInput } from './components/ExpenseForm';
import { InsightsPage } from './components/InsightsPage';
import { LoginAuthResult, LoginScreen } from './components/LoginScreen';
import { OnboardingForm } from './components/OnboardingForm';
import { Preloader } from './components/Preloader';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ProfileAvatar } from './components/ProfileAvatar';
import { SettingsPage } from './components/SettingsPage';
import { SplitAlertsSection } from './components/SplitAlertsSection';
import { TransactionsPage } from './components/TransactionsPage';
import {
  BADGE_DEFINITIONS,
  createEmptyGamification,
  DEFAULT_CATEGORIES,
  EMPTY_BUDGET,
} from './constants/defaults';
import {
  bootstrapInitialSession,
  createEmptyAccountData,
  deleteSavedAccount,
  generateSalt,
  hashPassword,
  readAccountData,
  readAccountsIndex,
  saveAccountData,
  setAccountPassword,
  StoredAccountSummary,
  verifyPassword,
  writeActiveUserId,
} from './utils/accountStorage';
import {
  addSplitRequests,
  buildFriendDeductionExpense,
  getIncomingPendingRequests,
  getSenderSplitUpdates,
  readSplitRequests,
  removeSplitRequestsBySplitId,
  SPLIT_REQUESTS_KEY,
  syncStatusToSenderVault,
  updateSplitRequest,
} from './utils/splitRequests';
import {
  AppAlert,
  AppTab,
  BadgeId,
  BudgetConfig,
  Category,
  CurrencyCode,
  EarnedBadgeRecord,
  Expense,
  GamificationState,
  IncomeEntry,
  IncomeSource,
  PaymentMethod,
  RecurringExpense,
  SavingsGoal,
  SplitExpense,
  SplitRequest,
  ToastMessage,
  UserProfile,
} from './types/expense';
import { formatCurrency, formatMonthLabel, getMonthKey, getTodayISO } from './utils/formatters';

const DESKTOP_NAV_ITEMS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budget', label: 'My Plan', icon: PiggyBank },
  { id: 'insights', label: 'Report', icon: TrendingUp },
  { id: 'badges', label: 'Badges', icon: Award },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<AppTab, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Your wallet balance & daily spending' },
  transactions: { title: 'Transactions', subtitle: 'Expenses, inward money, and split bills' },
  budget: { title: 'My Plan', subtitle: 'Budget limits, savings goals, and fixed auto-cut bills' },
  insights: { title: 'Report & Insights', subtitle: 'Monthly trends and smart student tips' },
  badges: { title: '3D Badges & Streaks', subtitle: 'Complete your monthly goal to earn personalized 3D badges' },
  settings: { title: 'Settings', subtitle: 'Profile, categories, and CSV backup' },
};

const VALID_BADGE_IDS = new Set<BadgeId>(BADGE_DEFINITIONS.map((b) => b.id));

function getYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDaysISO(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

/**
 * Evaluates active Daily / Monthly / Yearly fixed expenses and generates
 * any due auto-deducted Expense records up to todayISO.
 */
function processDueFixedExpenses(
  items: RecurringExpense[],
  todayISO: string
): {
  updatedItems: RecurringExpense[];
  createdExpenses: Expense[];
} {
  const currentMonthKey = todayISO.slice(0, 7);
  const currentYearKey = todayISO.slice(0, 4);
  const now = Date.now();
  const createdExpenses: Expense[] = [];

  const updatedItems = items.map((item, idx) => {
    if (!item.active) return item;

    const freq = item.frequency ?? 'monthly';
    const startDate = item.startDate || todayISO;
    if (startDate > todayISO) return item;

    if (freq === 'daily') {
      if (item.lastAppliedPeriod === todayISO) return item;

      const nextAfterLast = item.lastAppliedPeriod
        ? addDaysISO(item.lastAppliedPeriod, 1)
        : startDate;
      const minWindowStart = addDaysISO(todayISO, -6);
      const effectiveStart =
        nextAfterLast > minWindowStart ? nextAfterLast : minWindowStart;

      let cursor = effectiveStart > startDate ? effectiveStart : startDate;
      let count = 0;
      while (cursor <= todayISO && count < 7) {
        createdExpenses.push({
          id: `exp-fixed-${now}-${idx}-${count}-${Math.random().toString(36).slice(2, 5)}`,
          amount: item.amount,
          categoryId: item.categoryId,
          date: cursor,
          note: `${item.title} (Daily fixed)`,
          paymentMethod: item.paymentMethod,
          createdAt: now - idx * 10 - count,
          recurringId: item.id,
        });
        cursor = addDaysISO(cursor, 1);
        count++;
      }

      return { ...item, lastAppliedPeriod: todayISO };
    }

    if (freq === 'monthly') {
      if (startDate.slice(0, 7) <= currentMonthKey && item.lastAppliedPeriod !== currentMonthKey) {
        createdExpenses.push({
          id: `exp-fixed-${now}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          amount: item.amount,
          categoryId: item.categoryId,
          date: todayISO,
          note: `${item.title} (Monthly fixed)`,
          paymentMethod: item.paymentMethod,
          createdAt: now - idx * 10,
          recurringId: item.id,
        });
        return { ...item, lastAppliedPeriod: currentMonthKey };
      }
      return item;
    }

    // Yearly
    if (startDate.slice(0, 4) <= currentYearKey && item.lastAppliedPeriod !== currentYearKey) {
      createdExpenses.push({
        id: `exp-fixed-${now}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        amount: item.amount,
        categoryId: item.categoryId,
        date: todayISO,
        note: `${item.title} (Yearly fixed)`,
        paymentMethod: item.paymentMethod,
        createdAt: now - idx * 10,
        recurringId: item.id,
      });
      return { ...item, lastAppliedPeriod: currentYearKey };
    }

    return item;
  });

  return { updatedItems, createdExpenses };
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

  // Bootstrap per-user session (auto-migrates legacy single-user localStorage once)
  const initialSessionRef = useRef<ReturnType<typeof bootstrapInitialSession> | null>(null);
  if (initialSessionRef.current === null) {
    initialSessionRef.current = bootstrapInitialSession();
  }
  const initialSession = initialSessionRef.current;

  const [accounts, setAccounts] = useState<StoredAccountSummary[]>(initialSession.accounts);
  const [activeUserId, setActiveUserId] = useState<string | null>(initialSession.activeUserId);
  const [activeDisplayId, setActiveDisplayId] = useState<string>(initialSession.activeDisplayId);
  const [signupMobileHint, setSignupMobileHint] = useState<string | undefined>(undefined);
  const [signupGoogleHint, setSignupGoogleHint] = useState<LoginAuthResult['googleHint'] | undefined>(
    undefined
  );
  const pendingAuthRef = useRef<{ passwordSalt: string; passwordHash: string } | undefined>(undefined);
  const pendingGoogleRef = useRef<
    { email?: string; firebaseUid?: string; authProvider?: 'google' | 'local' } | undefined
  >(undefined);

  const [firebaseUserUid, setFirebaseUserUid] = useState<string | null>(
    () => (auth.currentUser && auth.currentUser.emailVerified ? auth.currentUser.uid : null)
  );
  const [cloudChecking, setCloudChecking] = useState(false);

  const cloudTrackerRef = useRef<CloudSyncTracker | null>(null);
  const cloudReadyUidRef = useRef<string | null>(null);
  const cloudSyncTimerRef = useRef<number | null>(null);
  const cloudSyncInFlightRef = useRef(false);
  const cloudSyncPendingRef = useRef(false);
  const cloudNotifiedForUidRef = useRef<string | null>(null);

  // Keep Firebase Auth state synced reactively without disturbing local password sessions
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && user.emailVerified) {
        setFirebaseUserUid(user.uid);
      } else {
        setFirebaseUserUid(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Per-user persistent state (ZERO demo data, strictly scoped to activeUserId)
  const [profile, setProfile] = useState<UserProfile | null>(
    initialSession.accountData.profile
  );
  const [expenses, setExpenses] = useState<Expense[]>(initialSession.accountData.expenses);
  const [incomes, setIncomes] = useState<IncomeEntry[]>(initialSession.accountData.incomes);
  const [categories, setCategories] = useState<Category[]>(
    initialSession.accountData.categories
  );
  const [budget, setBudget] = useState<BudgetConfig>(initialSession.accountData.budget);
  const [savingsGoal, setSavingsGoal] = useState<SavingsGoal | null>(
    initialSession.accountData.savingsGoal
  );
  const [recurring, setRecurring] = useState<RecurringExpense[]>(
    initialSession.accountData.recurring
  );
  const [splits, setSplits] = useState<SplitExpense[]>(initialSession.accountData.splits);
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>(
    initialSession.accountData.currencyCode
  );
  const [gamification, setGamification] = useState<GamificationState>(
    initialSession.accountData.gamification
  );
  const [splitRequests, setSplitRequests] = useState<SplitRequest[]>(() => readSplitRequests());

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === SPLIT_REQUESTS_KEY) {
        setSplitRequests(readSplitRequests());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Modal & notification states
  const [formOpen, setFormOpen] = useState(false);
  const [formInitialMode, setFormInitialMode] = useState<'expense' | 'income'>('expense');
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [editingIncome, setEditingIncome] = useState<IncomeEntry | null>(null);
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);
  const [deletingIncome, setDeletingIncome] = useState<IncomeEntry | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [giftedBadgeRecord, setGiftedBadgeRecord] = useState<EarnedBadgeRecord | null>(null);
  const [preloaderDone, setPreloaderDone] = useState(false);
  const handlePreloaderDone = useCallback(() => setPreloaderDone(true), []);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const startupSyncedForUserRef = useRef<string | null>(null);
  const loadedForUserIdRef = useRef<string | null>(initialSession.activeUserId);

  const latestDataRef = useRef({
    profile,
    expenses,
    incomes,
    categories,
    budget,
    savingsGoal,
    recurring,
    splits,
    currencyCode,
    gamification,
  });
  latestDataRef.current = {
    profile,
    expenses,
    incomes,
    categories,
    budget,
    savingsGoal,
    recurring,
    splits,
    currencyCode,
    gamification,
  };

  // Synchronously persist active user's entire workspace to their isolated vault
  useEffect(() => {
    if (!activeUserId) return;
    if (loadedForUserIdRef.current !== activeUserId) return;
    if (!profile) return;
    saveAccountData(
      activeUserId,
      {
        profile,
        expenses,
        incomes,
        categories,
        budget,
        savingsGoal,
        recurring,
        splits,
        currencyCode,
        gamification,
      },
      activeDisplayId
    );
  }, [
    activeUserId,
    activeDisplayId,
    profile,
    expenses,
    incomes,
    categories,
    budget,
    savingsGoal,
    recurring,
    splits,
    currencyCode,
    gamification,
  ]);

  const notify = useCallback((text: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const hasMeaningfulLocalData = (d: ReturnType<typeof createEmptyAccountData>) =>
    d.expenses.length > 0 ||
    d.incomes.length > 0 ||
    d.recurring.length > 0 ||
    d.splits.length > 0 ||
    d.budget.monthlyLimit > 0 ||
    Boolean(d.savingsGoal);

  // Full cross-device Firestore bootstrap & live listener for active Google-authenticated account
  useEffect(() => {
    if (!firebaseUserUid || !activeUserId) {
      cloudReadyUidRef.current = null;
      cloudTrackerRef.current = null;
      setCloudChecking(false);
      return;
    }

    const expectedGoogleId = `google_${firebaseUserUid.toLowerCase()}`;
    const activeSummary = readAccountsIndex().find((a) => a.id === activeUserId);
    const matchesGoogleAccount =
      activeUserId === expectedGoogleId ||
      (activeSummary?.authProvider === 'google' && activeSummary.firebaseUid === firebaseUserUid);

    if (!matchesGoogleAccount) {
      return;
    }

    let cancelled = false;
    let unsubscribeCloud: (() => void) | null = null;
    const localAtStart = latestDataRef.current;

    const needsCheckingBanner = !localAtStart.profile;
    if (needsCheckingBanner) {
      setCloudChecking(true);
    }

    const attachListeners = (uid: string) => {
      unsubscribeCloud = subscribeToCloudAccount(uid, {
        onProfile: (remoteProfile) => {
          if (cancelled) return;
          setProfile((prev) => {
            const preservedPhoto =
              !remoteProfile.photoUrl && prev?.photoUrl?.startsWith('data:image/')
                ? prev.photoUrl
                : remoteProfile.photoUrl;
            return { ...remoteProfile, photoUrl: preservedPhoto };
          });
        },
        onWorkspace: (ws) => {
          if (cancelled) return;
          const tracker = cloudTrackerRef.current;
          if (tracker) {
            tracker.workspaceDocExists = true;
            tracker.workspaceHash = JSON.stringify({
              currencyCode: ws.currencyCode,
              monthlyLimit: Math.max(0, Math.min(100000000, Math.round((ws.budget?.monthlyLimit ?? 0) * 100) / 100)),
              categoryLimitsJson: JSON.stringify(ws.budget?.categoryLimits ?? {}),
              savingsGoalJson: JSON.stringify(ws.savingsGoal ?? null),
              categoriesJson: JSON.stringify(ws.categories ?? DEFAULT_CATEGORIES),
              gamificationJson: JSON.stringify(ws.gamification ?? createEmptyGamification()),
            });
          }
          setCurrencyCode(ws.currencyCode);
          setBudget(ws.budget);
          setSavingsGoal(ws.savingsGoal);
          setCategories(ws.categories);
          setGamification(ws.gamification);
        },
        onExpenses: (list) => {
          if (cancelled) return;
          const tracker = cloudTrackerRef.current;
          if (tracker) {
            tracker.expenses = new Map(
              list.map((item) => {
                const payload: Record<string, unknown> = {
                  amount: Math.max(0, Math.min(100000000, Math.round(item.amount * 100) / 100)),
                  categoryId: (item.categoryId || 'other').trim().slice(0, 80) || 'other',
                  date: item.date,
                  note: (item.note || '').slice(0, 300),
                  paymentMethod: item.paymentMethod,
                  createdAtMs: item.createdAt,
                };
                if (item.recurringId) payload.recurringId = item.recurringId.slice(0, 128);
                return [toSafeDocId(item.id), JSON.stringify(payload)];
              })
            );
          }
          setExpenses(list);
        },
        onIncomes: (list) => {
          if (cancelled) return;
          const tracker = cloudTrackerRef.current;
          if (tracker) {
            tracker.incomes = new Map(
              list.map((item) => [
                toSafeDocId(item.id),
                JSON.stringify({
                  amount: Math.max(0, Math.min(100000000, Math.round(item.amount * 100) / 100)),
                  source: (item.source || 'Other').trim().slice(0, 40) || 'Other',
                  date: item.date,
                  note: (item.note || '').slice(0, 300),
                  paymentMethod: item.paymentMethod,
                  createdAtMs: item.createdAt,
                }),
              ])
            );
          }
          setIncomes(list);
        },
        onRecurring: (list) => {
          if (cancelled) return;
          const tracker = cloudTrackerRef.current;
          if (tracker) {
            tracker.recurring = new Map(
              list.map((item) => {
                const payload: Record<string, unknown> = {
                  title: (item.title || 'Fixed Bill').trim().slice(0, 120) || 'Fixed Bill',
                  amount: Math.max(0, Math.min(100000000, Math.round(item.amount * 100) / 100)),
                  categoryId: (item.categoryId || 'other').trim().slice(0, 80) || 'other',
                  paymentMethod: item.paymentMethod,
                  frequency: item.frequency,
                  startDate: item.startDate,
                  active: Boolean(item.active),
                };
                if (item.lastAppliedPeriod) {
                  payload.lastAppliedPeriod = item.lastAppliedPeriod.slice(0, 16);
                }
                return [toSafeDocId(item.id), JSON.stringify(payload)];
              })
            );
          }
          setRecurring(list);
        },
        onSplits: (list) => {
          if (cancelled) return;
          const tracker = cloudTrackerRef.current;
          if (tracker) {
            tracker.splits = new Map(
              list.map((item) => {
                const payload: Record<string, unknown> = {
                  title: (item.title || 'Split Bill').trim().slice(0, 120) || 'Split Bill',
                  totalAmount: Math.max(0, Math.min(100000000, Math.round(item.totalAmount * 100) / 100)),
                  myShare: Math.max(0, Math.min(100000000, Math.round(item.myShare * 100) / 100)),
                  date: item.date,
                  categoryId: (item.categoryId || 'other').trim().slice(0, 80) || 'other',
                  participantsJson: JSON.stringify(item.participants ?? []),
                  createdAtMs: item.createdAt,
                };
                if (item.senderExpenseId) {
                  payload.senderExpenseId = item.senderExpenseId.slice(0, 128);
                }
                return [toSafeDocId(item.id), JSON.stringify(payload)];
              })
            );
          }
          setSplits(list);
        },
        onError: (err) => {
          console.warn('StudentSpend: Live cloud sync warning.', err);
        },
      });
    };

    const bootstrapCloud = async () => {
      try {
        const cloud = await fetchCloudAccountData(firebaseUserUid);
        if (cancelled) return;

        const currentLocal = latestDataRef.current;
        const localHasData = hasMeaningfulLocalData(currentLocal);
        const cloudHasTransactions = Boolean(
          cloud.data &&
            (cloud.data.expenses.length > 0 ||
              cloud.data.incomes.length > 0 ||
              cloud.data.recurring.length > 0 ||
              cloud.data.splits.length > 0)
        );
        const userEmail = (auth.currentUser?.email || cloud.email || activeDisplayId || '').trim().toLowerCase();

        if ((!cloud.hasWorkspace || (!cloudHasTransactions && localHasData)) && localHasData && currentLocal.profile) {
          // Migrate PC's existing localStorage data up to Firestore so Phone immediately sees it
          const tracker = createCloudSyncTracker(firebaseUserUid);
          cloudTrackerRef.current = tracker;
          if (userEmail) {
            await syncGoogleUserProfileToFirestore(currentLocal.profile, userEmail).catch((err) => {
              console.warn('StudentSpend: Profile sync skipped during migration.', err);
            });
          }
          await pushFullWorkspaceToCloud(firebaseUserUid, currentLocal, tracker);
          cloudReadyUidRef.current = firebaseUserUid;
          if (cloudNotifiedForUidRef.current !== firebaseUserUid) {
            cloudNotifiedForUidRef.current = firebaseUserUid;
            notify('Your wallet data is now synced to the cloud across devices!');
          }
        } else if (cloud.data && (cloud.hasWorkspace || cloud.hasProfile)) {
          // Restore cloud data onto this device (e.g., Phone logging into PC's Google account)
          const preservedPhoto =
            !cloud.data.profile?.photoUrl && currentLocal.profile?.photoUrl?.startsWith('data:image/')
              ? currentLocal.profile.photoUrl
              : cloud.data.profile?.photoUrl;
          const mergedData = {
            ...cloud.data,
            profile: cloud.data.profile
              ? { ...cloud.data.profile, photoUrl: preservedPhoto }
              : currentLocal.profile,
          };

          const tracker = createCloudSyncTracker(firebaseUserUid, mergedData, cloud.hasWorkspace);
          cloudTrackerRef.current = tracker;
          loadedForUserIdRef.current = activeUserId;
          setProfile(mergedData.profile);
          setExpenses(mergedData.expenses);
          setIncomes(mergedData.incomes);
          setCategories(mergedData.categories);
          setBudget(mergedData.budget);
          setSavingsGoal(mergedData.savingsGoal);
          setRecurring(mergedData.recurring);
          setSplits(mergedData.splits);
          setCurrencyCode(mergedData.currencyCode);
          setGamification(mergedData.gamification);

          if (mergedData.profile) {
            saveAccountData(
              activeUserId,
              mergedData,
              userEmail || mergedData.profile.mobile || activeDisplayId,
              undefined,
              {
                email: userEmail || undefined,
                firebaseUid: firebaseUserUid,
                authProvider: 'google',
              }
            );
            setAccounts(readAccountsIndex());
            setSignupGoogleHint(undefined);
            pendingGoogleRef.current = undefined;
          }

          cloudReadyUidRef.current = firebaseUserUid;
          if (cloudHasTransactions && cloudNotifiedForUidRef.current !== firebaseUserUid) {
            cloudNotifiedForUidRef.current = firebaseUserUid;
            notify('Synced your saved wallet data from Google!');
          }
        } else {
          // Truly new empty Google account — prepare tracker without poisoning cloud yet
          cloudTrackerRef.current = createCloudSyncTracker(firebaseUserUid);
          cloudReadyUidRef.current = firebaseUserUid;
        }

        if (!cancelled) {
          attachListeners(firebaseUserUid);
        }
      } catch (err) {
        console.warn('StudentSpend: Could not bootstrap cloud sync.', err);
      } finally {
        if (!cancelled) {
          setCloudChecking(false);
        }
      }
    };

    void bootstrapCloud();

    return () => {
      cancelled = true;
      if (unsubscribeCloud) {
        unsubscribeCloud();
      }
    };
  }, [firebaseUserUid, activeUserId, notify]);

  // Debounced diff-based push of changes to Firestore (PC <-> Phone)
  const triggerCloudDiffSync = useCallback(async () => {
    const uid = cloudReadyUidRef.current;
    const tracker = cloudTrackerRef.current;
    if (!uid || !tracker || !auth.currentUser || auth.currentUser.uid !== uid) return;
    const current = latestDataRef.current;
    if (!current.profile) return;

    if (cloudSyncInFlightRef.current) {
      cloudSyncPendingRef.current = true;
      return;
    }

    cloudSyncInFlightRef.current = true;
    try {
      await syncWorkspaceDiffToCloud(uid, tracker, current);
    } catch (err) {
      console.warn('StudentSpend: Cloud diff sync failed.', err);
    } finally {
      cloudSyncInFlightRef.current = false;
      if (cloudSyncPendingRef.current) {
        cloudSyncPendingRef.current = false;
        void triggerCloudDiffSync();
      }
    }
  }, []);

  useEffect(() => {
    if (!firebaseUserUid || !profile) return;
    if (cloudReadyUidRef.current !== firebaseUserUid) return;
    if (!cloudTrackerRef.current) return;

    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
    }
    cloudSyncTimerRef.current = window.setTimeout(() => {
      cloudSyncTimerRef.current = null;
      void triggerCloudDiffSync();
    }, 1200);

    return () => {
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }
    };
  }, [
    firebaseUserUid,
    profile,
    expenses,
    incomes,
    categories,
    budget,
    savingsGoal,
    recurring,
    splits,
    currencyCode,
    gamification,
    triggerCloudDiffSync,
  ]);

  // Per-user startup sanitation + real streak validation + fixed auto-cut expense processing
  useEffect(() => {
    if (!activeUserId) return;
    if (loadedForUserIdRef.current !== activeUserId) return;
    if (startupSyncedForUserRef.current === activeUserId) return;
    startupSyncedForUserRef.current = activeUserId;

    const todayISO = getTodayISO();
    const yesterdayISO = getYesterdayISO();

    let cleanExpenses = expenses;
    let cleanIncomes = incomes;
    let cleanRecurring = recurring;

    try {
      if (!localStorage.getItem('studentspend_clean_v4')) {
        cleanExpenses = expenses.filter((e) => !e.id.startsWith('sample-exp-'));
        cleanIncomes = incomes.filter((i) => !i.id.startsWith('sample-inc-'));
        cleanRecurring = recurring.filter(
          (r) => r.id !== 'rec-rent' && r.id !== 'rec-wifi'
        );
        const cleanSplits = splits.filter(
          (s) => s.id !== 'split-1' && s.id !== 'split-2'
        );

        if (cleanExpenses.length !== expenses.length) setExpenses(cleanExpenses);
        if (cleanIncomes.length !== incomes.length) setIncomes(cleanIncomes);
        if (cleanSplits.length !== splits.length) setSplits(cleanSplits);

        // Unconditionally clear legacy demo "New Laptop" savings goal from earlier versions
        if (
          savingsGoal &&
          (savingsGoal.id === 'goal-laptop' ||
            (savingsGoal.name === 'New Laptop' && savingsGoal.targetAmount === 40000))
        ) {
          setSavingsGoal(null);
        }

        localStorage.removeItem('studentspend_sample_active');
        localStorage.setItem('studentspend_clean_v4', '1');
      }
    } catch {
      // Ignore storage error
    }

    // Normalize gamification shape & validate real streak
    setGamification((prev) => {
      const safeUnlocked = (prev.unlockedBadges ?? []).filter((id) => VALID_BADGE_IDS.has(id));
      let nextStreak = prev.currentStreak ?? 0;
      if (
        prev.lastActiveDate &&
        prev.lastActiveDate !== todayISO &&
        prev.lastActiveDate !== yesterdayISO &&
        nextStreak > 0
      ) {
        nextStreak = 0;
      }

      return {
        currentStreak: nextStreak,
        longestStreak: prev.longestStreak ?? 0,
        lastActiveDate: prev.lastActiveDate ?? null,
        unlockedBadges: safeUnlocked,
        badgeRecords: prev.badgeRecords ?? {},
        monthlyTrophies: prev.monthlyTrophies ?? [],
      };
    });

    // Process due Daily / Monthly / Yearly fixed expenses automatically
    const { updatedItems, createdExpenses } = processDueFixedExpenses(
      cleanRecurring,
      todayISO
    );
    if (createdExpenses.length > 0) {
      setRecurring(updatedItems);
      setExpenses((prev) => [...createdExpenses, ...prev]);
      setTimeout(() => {
        notify(
          `Auto-deducted ${createdExpenses.length} fixed ${
            createdExpenses.length === 1 ? 'expense' : 'expenses'
          } from wallet.`,
          'info'
        );
      }, 300);
    } else if (cleanRecurring.length !== recurring.length) {
      setRecurring(cleanRecurring);
    }
  }, [
    activeUserId,
    expenses,
    incomes,
    recurring,
    splits,
    savingsGoal,
    setExpenses,
    setIncomes,
    setRecurring,
    setSplits,
    setSavingsGoal,
    setGamification,
    notify,
  ]);

  const ownerName = profile?.name?.trim() || 'Student';

  const awardProgress = useCallback(
    (opts: {
      touchStreak?: boolean;
      extraBadges?: { id: BadgeId; detail?: string }[];
    }) => {
      const todayISO = getTodayISO();
      const yesterdayISO = getYesterdayISO();
      const currentMonthKey = getMonthKey();

      setGamification((prev) => {
        let nextStreak = prev.currentStreak ?? 0;
        let nextLastDate = prev.lastActiveDate ?? null;

        if (opts.touchStreak) {
          if (prev.lastActiveDate === todayISO) {
            nextStreak = Math.max(1, nextStreak);
          } else if (prev.lastActiveDate === yesterdayISO) {
            nextStreak = nextStreak + 1;
          } else {
            nextStreak = 1;
          }
          nextLastDate = todayISO;
        }

        const nextLongest = Math.max(prev.longestStreak ?? 0, nextStreak);
        const candidates = new Set<BadgeId>(prev.unlockedBadges ?? []);
        const nextRecords: Record<string, EarnedBadgeRecord> = {
          ...(prev.badgeRecords ?? {}),
        };
        const now = Date.now();

        const registerBadge = (id: BadgeId, detail: string) => {
          candidates.add(id);
          if (!nextRecords[id]) {
            nextRecords[id] = {
              id,
              earnedAt: now,
              earnedMonth: currentMonthKey,
              earnedBy: ownerName,
              detail,
            };
          }
        };

        if (nextStreak >= 3) registerBadge('streak_3', '3-day real tracking streak');
        if (nextStreak >= 7) registerBadge('streak_7', '7-day real tracking streak');

        if (opts.extraBadges) {
          for (const b of opts.extraBadges) {
            const def = BADGE_DEFINITIONS.find((d) => d.id === b.id);
            registerBadge(b.id, b.detail || def?.title || 'Achievement unlocked');
          }
        }

        const newlyUnlocked: string[] = [];
        for (const id of candidates) {
          if (!(prev.unlockedBadges ?? []).includes(id)) {
            const def = BADGE_DEFINITIONS.find((d) => d.id === id);
            if (def) newlyUnlocked.push(def.title);
          }
        }

        if (newlyUnlocked.length > 0) {
          setTimeout(() => {
            notify(`3D Badge unlocked: ${newlyUnlocked.join(', ')}!`);
          }, 150);
        }

        return {
          ...prev,
          currentStreak: nextStreak,
          longestStreak: nextLongest,
          lastActiveDate: nextLastDate,
          unlockedBadges: [...candidates],
          badgeRecords: nextRecords,
        };
      });
    },
    [notify, ownerName, setGamification]
  );

  // Passive real achievement badges & automatic Monthly Goal 3D Badge Gifting
  useEffect(() => {
    if (!profile) return;

    const currentMonthKey = getMonthKey();
    const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthKey));
    const monthSpend = monthExpenses.reduce((s, e) => s + e.amount, 0);

    const toUnlock: { id: BadgeId; detail?: string }[] = [];
    if (!gamification.unlockedBadges.includes('welcome_join')) {
      toUnlock.push({
        id: 'welcome_join',
        detail: 'Free welcome gift for joining StudentSpend',
      });
    }
    if (expenses.length >= 1 && !gamification.unlockedBadges.includes('first_step')) {
      toUnlock.push({
        id: 'first_step',
        detail: 'Free starter badge for adding 1 expense',
      });
    }
    if (
      budget.monthlyLimit > 0 &&
      monthExpenses.length >= 3 &&
      monthSpend > 0 &&
      monthSpend <= budget.monthlyLimit * 0.75 &&
      !gamification.unlockedBadges.includes('budget_guardian')
    ) {
      toUnlock.push({ id: 'budget_guardian', detail: `Under 75% in ${formatMonthLabel(currentMonthKey)}` });
    }
    if (
      savingsGoal &&
      savingsGoal.savedAmount > 0 &&
      !gamification.unlockedBadges.includes('goal_getter')
    ) {
      toUnlock.push({ id: 'goal_getter', detail: `Started saving for ${savingsGoal.name}` });
    }

    if (toUnlock.length > 0) {
      awardProgress({ extraBadges: toUnlock });
    }

    // 1. Gift Monthly Goal 3D Badge when Savings Goal hits 100%
    if (
      savingsGoal &&
      savingsGoal.targetAmount > 0 &&
      savingsGoal.savedAmount >= savingsGoal.targetAmount
    ) {
      const trophyDetail = `Completed goal: ${savingsGoal.name}`;
      const alreadyGiftedThisMonth = (gamification.monthlyTrophies ?? []).some(
        (t) => t.earnedMonth === currentMonthKey && t.detail === trophyDetail
      );
      if (!alreadyGiftedThisMonth) {
        const record: EarnedBadgeRecord = {
          id: 'monthly_goal',
          earnedAt: Date.now(),
          earnedMonth: currentMonthKey,
          earnedBy: profile.name.trim(),
          detail: trophyDetail,
        };
        setGamification((prev) => ({
          ...prev,
          unlockedBadges: prev.unlockedBadges.includes('monthly_goal')
            ? prev.unlockedBadges
            : [...prev.unlockedBadges, 'monthly_goal'],
          badgeRecords: {
            ...(prev.badgeRecords ?? {}),
            monthly_goal: prev.badgeRecords?.monthly_goal ?? record,
          },
          monthlyTrophies: [record, ...(prev.monthlyTrophies ?? [])],
        }));
        setGiftedBadgeRecord(record);
      }
    }

    // 2. Gift Monthly Goal 3D Badge for any completed past month (monthKey < currentMonthKey) within budget
    if (budget.monthlyLimit > 0) {
      const pastMonthTotals = new Map<string, number>();
      for (const e of expenses) {
        const mKey = e.date.slice(0, 7);
        if (mKey && mKey < currentMonthKey) {
          pastMonthTotals.set(mKey, (pastMonthTotals.get(mKey) ?? 0) + e.amount);
        }
      }

      const newlyCompletedMonths: EarnedBadgeRecord[] = [];
      for (const [mKey, total] of pastMonthTotals.entries()) {
        if (total > 0 && total <= budget.monthlyLimit) {
          const detail = `Stayed within ${formatMonthLabel(mKey)} budget`;
          const exists = (gamification.monthlyTrophies ?? []).some(
            (t) => t.earnedMonth === mKey && t.detail === detail
          );
          if (!exists) {
            newlyCompletedMonths.push({
              id: 'monthly_goal',
              earnedAt: Date.now(),
              earnedMonth: mKey,
              earnedBy: profile.name.trim(),
              detail,
            });
          }
        }
      }

      if (newlyCompletedMonths.length > 0) {
        setGamification((prev) => ({
          ...prev,
          unlockedBadges: prev.unlockedBadges.includes('monthly_goal')
            ? prev.unlockedBadges
            : [...prev.unlockedBadges, 'monthly_goal'],
          badgeRecords: {
            ...(prev.badgeRecords ?? {}),
            monthly_goal: prev.badgeRecords?.monthly_goal ?? newlyCompletedMonths[0],
          },
          monthlyTrophies: [...newlyCompletedMonths, ...(prev.monthlyTrophies ?? [])],
        }));
        setGiftedBadgeRecord((curr) => curr ?? newlyCompletedMonths[0]);
      }
    }
  }, [
    profile,
    expenses,
    budget.monthlyLimit,
    savingsGoal,
    gamification.unlockedBadges,
    gamification.monthlyTrophies,
    awardProgress,
    setGamification,
  ]);

  // Real-time Alerts & Reminders (Monthly Red Line, Category Limits, Low/Empty Wallet)
  const alerts = useMemo<AppAlert[]>(() => {
    const list: AppAlert[] = [];
    const currentMonthKey = getMonthKey();
    const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthKey));
    const monthTotal = monthExpenses.reduce((s, e) => s + e.amount, 0);

    const totalInward = incomes.reduce((s, i) => s + i.amount, 0);
    const totalOutward = expenses.reduce((s, e) => s + e.amount, 0);
    const walletBalance = totalInward - totalOutward;

    if (budget.monthlyLimit > 0) {
      const pct = Math.round((monthTotal / budget.monthlyLimit) * 100);
      if (pct >= 100) {
        list.push({
          id: 'monthly-over',
          severity: 'danger',
          title: 'Monthly Red Limit Crossed!',
          message: `Spent ${formatCurrency(monthTotal, currencyCode)} of ${formatCurrency(
            budget.monthlyLimit,
            currencyCode
          )} (${pct}%).`,
          actionTab: 'budget',
        });
      } else if (pct >= 75) {
        list.push({
          id: 'monthly-warn',
          severity: 'warning',
          title: 'Approaching Monthly Budget',
          message: `You have used ${pct}% (${formatCurrency(
            monthTotal,
            currencyCode
          )}) of your ${formatCurrency(budget.monthlyLimit, currencyCode)} budget.`,
          actionTab: 'budget',
        });
      }
    }

    const monthByCat = new Map<string, number>();
    for (const e of monthExpenses) {
      monthByCat.set(e.categoryId, (monthByCat.get(e.categoryId) ?? 0) + e.amount);
    }

    for (const cat of categories) {
      const limit = budget.categoryLimits[cat.id] ?? 0;
      if (limit <= 0) continue;
      const spent = monthByCat.get(cat.id) ?? 0;
      const pct = Math.round((spent / limit) * 100);
      if (pct >= 100) {
        list.push({
          id: `cat-over-${cat.id}`,
          severity: 'danger',
          title: `${cat.name} Limit Exceeded`,
          message: `Spent ${formatCurrency(spent, currencyCode)} of ${formatCurrency(
            limit,
            currencyCode
          )} (${pct}%).`,
          actionTab: 'budget',
        });
      } else if (pct >= 75) {
        list.push({
          id: `cat-warn-${cat.id}`,
          severity: 'warning',
          title: `${cat.name} Nearing Limit`,
          message: `${pct}% used (${formatCurrency(spent, currencyCode)} / ${formatCurrency(
            limit,
            currencyCode
          )}).`,
          actionTab: 'budget',
        });
      }
    }

    if (expenses.length > 0 && walletBalance <= 0) {
      list.push({
        id: 'wallet-empty',
        severity: 'danger',
        title: walletBalance < 0 ? 'Wallet Balance Negative' : 'Wallet Balance Empty',
        message: `Your wallet is at ${formatCurrency(
          walletBalance,
          currencyCode
        )}. Add inward money to stay positive.`,
        actionTab: 'transactions',
      });
    } else if (incomes.length > 0 && walletBalance > 0 && walletBalance < 100) {
      list.push({
        id: 'wallet-low',
        severity: 'warning',
        title: 'Low Wallet Balance',
        message: `Only ${formatCurrency(walletBalance, currencyCode)} left in your wallet.`,
        actionTab: 'transactions',
      });
    }

    return list;
  }, [expenses, incomes, categories, budget, currencyCode]);

  const activeFixedCount = useMemo(
    () => recurring.filter((r) => r.active).length,
    [recurring]
  );

  const incomingSplitRequests = useMemo(
    () => getIncomingPendingRequests(splitRequests, activeUserId),
    [splitRequests, activeUserId]
  );

  const senderSplitUpdates = useMemo(
    () => getSenderSplitUpdates(splitRequests, activeUserId),
    [splitRequests, activeUserId]
  );

  const availableFriends = useMemo(
    () => accounts.filter((a) => a.id !== activeUserId),
    [accounts, activeUserId]
  );

  const handleCompleteOnboarding = (
    newProfile: UserProfile,
    monthlyBudget: number,
    startingWalletAmount?: number
  ) => {
    const nextIncomes: IncomeEntry[] =
      startingWalletAmount && startingWalletAmount > 0
        ? [
            {
              id: `inc-init-${Date.now()}`,
              amount: startingWalletAmount,
              source: 'Pocket Money',
              date: getTodayISO(),
              note: 'Starting wallet balance',
              paymentMethod: 'UPI',
              createdAt: Date.now(),
            },
            ...incomes,
          ]
        : incomes;

    const currentMonthKey = getMonthKey();
    const joinNow = Date.now();
    const joinOwner = newProfile.name.trim() || 'Student';
    const nextGamification: GamificationState = {
      ...gamification,
      unlockedBadges: (gamification.unlockedBadges ?? []).includes('welcome_join')
        ? gamification.unlockedBadges
        : (['welcome_join', ...(gamification.unlockedBadges ?? [])] as BadgeId[]),
      badgeRecords: {
        ...(gamification.badgeRecords ?? {}),
        welcome_join: gamification.badgeRecords?.welcome_join ?? {
          id: 'welcome_join',
          earnedAt: joinNow,
          earnedMonth: currentMonthKey,
          earnedBy: joinOwner,
          detail: 'Free welcome gift for joining StudentSpend',
        },
      },
    };

    const nextBudget: BudgetConfig = { ...budget, monthlyLimit: monthlyBudget };

    setProfile(newProfile);
    setBudget(nextBudget);
    setIncomes(nextIncomes);
    setGamification(nextGamification);

    if (activeUserId) {
      const googleMeta = pendingGoogleRef.current;
      saveAccountData(
        activeUserId,
        {
          profile: newProfile,
          expenses,
          incomes: nextIncomes,
          categories,
          budget: nextBudget,
          savingsGoal,
          recurring,
          splits,
          currencyCode,
          gamification: nextGamification,
        },
        newProfile.mobile || googleMeta?.email || activeDisplayId,
        pendingAuthRef.current,
        googleMeta
      );
      if (googleMeta?.authProvider === 'google' && googleMeta.email && auth.currentUser) {
        const uid = auth.currentUser.uid;
        const fullOnboardingData = {
          profile: newProfile,
          expenses,
          incomes: nextIncomes,
          categories,
          budget: nextBudget,
          savingsGoal,
          recurring,
          splits,
          currencyCode,
          gamification: nextGamification,
        };
        const tracker = cloudTrackerRef.current ?? createCloudSyncTracker(uid);
        cloudTrackerRef.current = tracker;
        void syncGoogleUserProfileToFirestore(newProfile, googleMeta.email)
          .then(() => pushFullWorkspaceToCloud(uid, fullOnboardingData, tracker))
          .catch((err) => {
            console.warn('StudentSpend: Firestore onboarding sync skipped.', err);
          });
      }
      pendingAuthRef.current = undefined;
      pendingGoogleRef.current = undefined;
      setAccounts(readAccountsIndex());
    }

    setSignupMobileHint(undefined);
    setSignupGoogleHint(undefined);
    setActiveTab('dashboard');
    notify(`Welcome, ${newProfile.name}! Free 3D Welcome Badge unlocked!`);
  };

  const applyAccountDataToState = (data: ReturnType<typeof createEmptyAccountData>) => {
    setProfile(data.profile);
    setExpenses(data.expenses);
    setIncomes(data.incomes);
    setCategories(data.categories);
    setBudget(data.budget);
    setSavingsGoal(data.savingsGoal);
    setRecurring(data.recurring);
    setSplits(data.splits);
    setCurrencyCode(data.currencyCode);
    setGamification(data.gamification);
  };

  const clearTransientUi = () => {
    setFormOpen(false);
    setEditingExpense(null);
    setEditingIncome(null);
    setDeletingExpense(null);
    setDeletingIncome(null);
    setResetConfirmOpen(false);
    setLogoutConfirmOpen(false);
    setAlertsOpen(false);
    setGiftedBadgeRecord(null);
    setActiveTab('dashboard');
  };

  const handleLoginAuthenticated = (result: LoginAuthResult) => {
    const existing = result.isNewAccount ? null : readAccountData(result.accountId);
    const nextData = existing ?? createEmptyAccountData();

    loadedForUserIdRef.current = result.accountId;
    startupSyncedForUserRef.current = null;
    pendingAuthRef.current = result.isNewAccount ? result.authCredentials : undefined;

    const googleOverride = result.googleHint
      ? {
          email: result.googleHint.email,
          firebaseUid: result.googleHint.firebaseUid,
          authProvider: 'google' as const,
        }
      : undefined;
    pendingGoogleRef.current = result.isNewAccount ? googleOverride : undefined;
    setSignupMobileHint(result.isNewAccount ? result.mobileHint : undefined);
    setSignupGoogleHint(result.isNewAccount ? result.googleHint : undefined);

    writeActiveUserId(result.accountId);
    setActiveUserId(result.accountId);
    setActiveDisplayId(
      result.googleHint?.email ||
        existing?.profile?.mobile ||
        result.mobileHint ||
        result.displayId ||
        result.accountId
    );
    applyAccountDataToState(nextData);

    // If an existing account didn't have a password yet, persist the newly set password without touching its saved data
    if (!result.isNewAccount && result.authCredentials) {
      const updatedAccounts = setAccountPassword(
        result.accountId,
        result.authCredentials.passwordSalt,
        result.authCredentials.passwordHash
      );
      setAccounts(updatedAccounts);
    } else if (!result.isNewAccount && googleOverride && existing && existing.profile) {
      saveAccountData(
        result.accountId,
        existing,
        googleOverride.email || existing.profile.mobile || result.displayId,
        undefined,
        googleOverride
      );
      setAccounts(readAccountsIndex());
      if (googleOverride.email) {
        void syncGoogleUserProfileToFirestore(existing.profile, googleOverride.email).catch(
          (err) => {
            console.warn('StudentSpend: Firestore profile sync skipped.', err);
          }
        );
      }
    } else {
      setAccounts(readAccountsIndex());
    }

    const freshRequests = readSplitRequests();
    setSplitRequests(freshRequests);
    clearTransientUi();

    const pendingCount = getIncomingPendingRequests(freshRequests, result.accountId).length;
    const updatesCount = getSenderSplitUpdates(freshRequests, result.accountId).length;

    if (result.googleHint && result.isNewAccount && !existing?.profile) {
      // Hold onboarding briefly while checking Firestore for existing PC data under this Google account
      setCloudChecking(true);
      cloudNotifiedForUidRef.current = null;
    }

    if (existing && existing.profile) {
      notify(
        result.authCredentials
          ? `Password saved! Welcome back, ${existing.profile.name} — previous data restored.`
          : `Welcome back, ${existing.profile.name}! Previous data restored.`
      );
      if (pendingCount > 0) {
        setTimeout(() => {
          notify(
            `You have ${pendingCount} pending split ${
              pendingCount === 1 ? 'request' : 'requests'
            } in Alerts!`,
            'info'
          );
        }, 700);
      } else if (updatesCount > 0) {
        setTimeout(() => {
          notify(
            `You have ${updatesCount} split ${
              updatesCount === 1 ? 'update' : 'updates'
            } in Alerts!`,
            'info'
          );
        }, 700);
      }
    } else if (!result.googleHint) {
      notify(`New account ready for ${result.displayId} — start fresh!`, 'info');
    }
  };

  const handleSetCurrentPassword = async (newPassword: string) => {
    if (!activeUserId) return;
    const salt = generateSalt();
    const hash = await hashPassword(newPassword, salt);
    const updatedAccounts = setAccountPassword(activeUserId, salt, hash);
    setAccounts(updatedAccounts);
    notify('Password updated for your account!');
  };

  const handleConfirmLogout = () => {
    if (activeUserId && loadedForUserIdRef.current === activeUserId && profile) {
      saveAccountData(
        activeUserId,
        {
          profile,
          expenses,
          incomes,
          categories,
          budget,
          savingsGoal,
          recurring,
          splits,
          currencyCode,
          gamification,
        },
        profile.mobile || activeDisplayId
      );
    }

    const previousName = profile?.name;
    const wasGoogleUser = accounts.find((a) => a.id === activeUserId)?.authProvider === 'google';
    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
      cloudSyncTimerRef.current = null;
    }

    const activeUid = cloudReadyUidRef.current;
    const activeTracker = cloudTrackerRef.current;
    const snapshotBeforeLogout = latestDataRef.current;

    loadedForUserIdRef.current = null;
    startupSyncedForUserRef.current = null;
    pendingAuthRef.current = undefined;
    pendingGoogleRef.current = undefined;
    cloudReadyUidRef.current = null;
    cloudTrackerRef.current = null;
    cloudNotifiedForUidRef.current = null;
    setCloudChecking(false);
    setSignupMobileHint(undefined);
    setSignupGoogleHint(undefined);
    writeActiveUserId(null);
    setActiveUserId(null);
    setActiveDisplayId('');
    applyAccountDataToState(createEmptyAccountData());
    setAccounts(readAccountsIndex());
    clearTransientUi();

    const finishSignOut = async () => {
      if (wasGoogleUser && activeUid && activeTracker && snapshotBeforeLogout.profile && auth.currentUser?.uid === activeUid) {
        try {
          await syncWorkspaceDiffToCloud(activeUid, activeTracker, snapshotBeforeLogout);
        } catch (err) {
          console.warn('StudentSpend: Final logout sync skipped.', err);
        }
      }
      await signOut(auth).catch(() => {});
    };
    void finishSignOut();

    if (previousName) {
      notify(
        wasGoogleUser
          ? `Logged out ${previousName}. Sign in with Google again anytime to restore your data.`
          : `Logged out ${previousName}. Sign in with your same number & password to restore your data.`,
        'info'
      );
    }
  };

  const handleDeleteSavedAccount = (userId: string) => {
    const nextAccounts = deleteSavedAccount(userId);
    setAccounts(nextAccounts);
    notify('Saved account removed from this device.', 'info');
  };

  const toastOverlay = (
    <div
      aria-live="polite"
      className="fixed top-18 md:top-6 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold backdrop-blur-xl shadow-lg border transition-all ${
            toast.type === 'error'
              ? 'bg-rose-600/90 text-white border-rose-300/60'
              : toast.type === 'info'
              ? 'bg-slate-900/85 text-white border-white/25'
              : 'bg-violet-600/90 text-white border-white/40'
          }`}
        >
          {toast.text}
        </div>
      ))}
    </div>
  );

  if (!activeUserId) {
    return (
      <>
        {!preloaderDone && <Preloader onDone={handlePreloaderDone} />}
        <LoginScreen
          accounts={accounts}
          onAuthenticated={handleLoginAuthenticated}
          onDeleteAccount={handleDeleteSavedAccount}
        />
        {toastOverlay}
      </>
    );
  }

  if (!profile) {
    if (cloudChecking) {
      return (
        <div className="min-h-dvh liquid-bg-mesh flex items-center justify-center p-4">
          {!preloaderDone && <Preloader onDone={handlePreloaderDone} />}
          <div className="w-full max-w-sm rounded-3xl liquid-glass-modal p-8 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-violet-100 flex items-center justify-center">
              <BrandLogo className="w-10 h-10 rounded-xl shadow-sm" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-slate-900">Syncing your wallet…</p>
              <p className="text-xs text-slate-600">
                Checking your Google account for saved data from your other devices.
              </p>
            </div>
            <div className="mx-auto w-6 h-6 rounded-full border-2 border-violet-200 border-t-violet-600 animate-spin" />
          </div>
          {toastOverlay}
        </div>
      );
    }
    return (
      <>
        {!preloaderDone && <Preloader onDone={handlePreloaderDone} />}
        <OnboardingForm
          key={activeUserId}
          userId={activeDisplayId || activeUserId}
          initialMobile={signupMobileHint}
          initialName={signupGoogleHint?.name}
          initialPhotoUrl={signupGoogleHint?.photoUrl}
          initialEmail={signupGoogleHint?.email}
          initialBudget={budget.monthlyLimit}
          currencyCode={currencyCode}
          onChangeCurrency={setCurrencyCode}
          onSwitchAccount={handleConfirmLogout}
          onSaveProfile={handleCompleteOnboarding}
        />
        {toastOverlay}
      </>
    );
  }

  const activeAccountSummary = accounts.find((a) => a.id === activeUserId);
  const currentUserHasPassword = Boolean(
    activeAccountSummary?.passwordHash && activeAccountSummary?.passwordSalt
  );

  const handleVerifyCurrentPassword = async (password: string): Promise<boolean> => {
    if (!activeAccountSummary) return false;
    return verifyPassword(password, activeAccountSummary);
  };

  const handleAcceptSplitRequest = (req: SplitRequest) => {
    const deductionExpense = buildFriendDeductionExpense(req);
    setExpenses((prev) => [deductionExpense, ...prev]);

    const { updated, list } = updateSplitRequest(req.id, {
      status: 'accepted',
      respondedAt: Date.now(),
      deductedExpenseId: deductionExpense.id,
      senderNotified: false,
    });
    setSplitRequests(list);
    if (updated) {
      syncStatusToSenderVault(updated);
    }
    awardProgress({
      touchStreak: true,
      extraBadges: [
        { id: 'first_step', detail: 'Free starter badge for adding 1 expense' },
      ],
    });
    notify(
      `Split accepted! ${formatCurrency(req.shareAmount, currencyCode)} deducted from your wallet.`
    );
    checkThresholdAlertAfterExpense(req.shareAmount, req.categoryId, req.date);
  };

  const handleDeclineSplitRequest = (req: SplitRequest) => {
    const { updated, list } = updateSplitRequest(req.id, {
      status: 'declined',
      respondedAt: Date.now(),
      senderNotified: false,
    });
    setSplitRequests(list);
    if (updated) {
      syncStatusToSenderVault(updated);
    }
    notify('Split declined — no money was deducted from your wallet.', 'info');
  };

  const handleDismissSenderUpdate = (req: SplitRequest) => {
    const { list } = updateSplitRequest(req.id, { senderNotified: true });
    setSplitRequests(list);
  };

  const handleCancelDeclinedSplit = (req: SplitRequest) => {
    const targetSplit = splits.find((s) => s.id === req.splitId);
    if (targetSplit?.senderExpenseId) {
      setExpenses((prev) => prev.filter((e) => e.id !== targetSplit.senderExpenseId));
    }
    setSplits((prev) => prev.filter((s) => s.id !== req.splitId));
    setSplitRequests(removeSplitRequestsBySplitId(req.splitId));
    notify('Split removed & not applied.', 'info');
  };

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

  const checkThresholdAlertAfterExpense = (addedAmount: number, categoryId: string, date: string) => {
    const currentMonthKey = getMonthKey();
    const totalInward = incomes.reduce((s, i) => s + i.amount, 0);
    const totalOutward = expenses.reduce((s, e) => s + e.amount, 0) + addedAmount;
    const nextWallet = totalInward - totalOutward;

    if (date.startsWith(currentMonthKey) && budget.monthlyLimit > 0) {
      const nextMonthTotal =
        expenses
          .filter((e) => e.date.startsWith(currentMonthKey))
          .reduce((s, e) => s + e.amount, 0) + addedAmount;
      if (nextMonthTotal >= budget.monthlyLimit) {
        setTimeout(() => {
          notify('Alert: Monthly red budget limit exceeded!', 'error');
        }, 250);
        return;
      }
      if (nextMonthTotal >= budget.monthlyLimit * 0.75) {
        setTimeout(() => {
          notify('Reminder: You reached 75%+ of your monthly budget.', 'error');
        }, 250);
        return;
      }
    }

    const catLimit = budget.categoryLimits[categoryId] ?? 0;
    if (catLimit > 0 && date.startsWith(currentMonthKey)) {
      const nextCatSpend =
        expenses
          .filter((e) => e.date.startsWith(currentMonthKey) && e.categoryId === categoryId)
          .reduce((s, e) => s + e.amount, 0) + addedAmount;
      if (nextCatSpend >= catLimit) {
        const catName = categories.find((c) => c.id === categoryId)?.name ?? 'Category';
        setTimeout(() => {
          notify(`Alert: ${catName} budget limit exceeded!`, 'error');
        }, 250);
        return;
      }
    }

    if (nextWallet <= 0) {
      setTimeout(() => {
        notify('Alert: Your wallet balance is now empty/negative!', 'error');
      }, 250);
    }
  };

  const handleSaveExpense = (data: {
    amount: number;
    categoryId: string;
    date: string;
    note: string;
    paymentMethod: PaymentMethod;
    splitFriendNames?: string[];
    splitRecipients?: SplitRecipientInput[];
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
    } else if (
      (data.splitRecipients && data.splitRecipients.length > 0) ||
      (data.splitFriendNames && data.splitFriendNames.length > 0)
    ) {
      const recipients: SplitRecipientInput[] =
        data.splitRecipients && data.splitRecipients.length > 0
          ? data.splitRecipients
          : (data.splitFriendNames ?? []).map((name) => ({ name }));
      const headcount = recipients.length + 1;
      const share = Math.round((data.amount / headcount) * 100) / 100;
      const now = Date.now();
      const catName = categories.find((c) => c.id === data.categoryId)?.name ?? 'Split';
      const title = data.note || `${catName} split`;
      const splitId = `split-${now}`;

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
        id: splitId,
        title,
        totalAmount: data.amount,
        myShare: share,
        date: data.date,
        categoryId: data.categoryId,
        senderExpenseId: newExpense.id,
        participants: recipients.map((r) => ({
          name: r.name,
          share,
          settled: false,
          accountId: r.accountId,
          status: r.accountId ? 'pending' : undefined,
        })),
        createdAt: now,
      };

      setExpenses((prev) => [newExpense, ...prev]);
      setSplits((prev) => [newSplit, ...prev]);

      // Send real Accept/Decline alert requests to any registered friend accounts
      const accountRecipients = recipients.filter(
        (r): r is { name: string; accountId: string } => Boolean(r.accountId)
      );
      if (accountRecipients.length > 0) {
        const newRequests: SplitRequest[] = accountRecipients.map((r, idx) => ({
          id: `sreq-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          splitId,
          title,
          totalAmount: data.amount,
          shareAmount: share,
          categoryId: data.categoryId,
          categoryName: catName,
          paymentMethod: data.paymentMethod,
          date: data.date,
          senderAccountId: activeUserId,
          senderName: profile.name,
          senderAvatarId: profile.avatarId,
          senderPhotoUrl: profile.photoUrl,
          recipientAccountId: r.accountId,
          recipientName: r.name,
          status: 'pending',
          createdAt: now,
        }));
        setSplitRequests(addSplitRequests(newRequests));
      }

      awardProgress({
        touchStreak: true,
        extraBadges: [
          { id: 'first_step', detail: 'Free starter badge for adding 1 expense' },
          { id: 'bill_splitter', detail: `Split "${title}"` },
        ],
      });

      if (accountRecipients.length > 0) {
        notify(
          `Split request sent to ${accountRecipients.map((r) => r.name).join(', ')}! Money deducts once they accept.`
        );
      } else {
        notify('Split logged & your share deducted from wallet!');
      }
      checkThresholdAlertAfterExpense(share, data.categoryId, data.date);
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
      awardProgress({
        touchStreak: true,
        extraBadges: [
          { id: 'first_step', detail: 'Free starter badge for adding 1 expense' },
        ],
      });
      notify('Expense saved & deducted from wallet!');
      checkThresholdAlertAfterExpense(data.amount, data.categoryId, data.date);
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
      awardProgress({ touchStreak: true });
      notify('Money added to your wallet!');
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

  const handleResetAllData = () => {
    setExpenses([]);
    setIncomes([]);
    setCategories(DEFAULT_CATEGORIES);
    setBudget(EMPTY_BUDGET);
    setSavingsGoal(null);
    setRecurring([]);
    setSplits([]);
    setGamification(createEmptyGamification());
    setResetConfirmOpen(false);
    notify('All StudentSpend data has been reset.', 'info');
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
    setSplitRequests(removeSplitRequestsBySplitId(splitId));
    notify('Split bill removed.', 'info');
  };

  const handleAddRecurring = (item: Omit<RecurringExpense, 'id'>) => {
    const todayISO = getTodayISO();
    const newItem: RecurringExpense = {
      ...item,
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    const { updatedItems, createdExpenses } = processDueFixedExpenses([newItem], todayISO);
    setRecurring((prev) => [...prev, ...updatedItems]);
    if (createdExpenses.length > 0) {
      setExpenses((prev) => [...createdExpenses, ...prev]);
      awardProgress({
        touchStreak: true,
        extraBadges: [
          { id: 'first_step', detail: 'Free starter badge for adding 1 expense' },
        ],
      });
      notify(
        `Fixed expense saved & auto-deducted ${formatCurrency(
          createdExpenses[0].amount,
          currencyCode
        )}!`
      );
      checkThresholdAlertAfterExpense(
        createdExpenses.reduce((s, e) => s + e.amount, 0),
        item.categoryId,
        todayISO
      );
    } else {
      notify('Fixed expense scheduled.');
    }
  };

  const handleToggleRecurring = (id: string) => {
    const todayISO = getTodayISO();
    const nextList = recurring.map((r) => (r.id === id ? { ...r, active: !r.active } : r));
    const toggled = nextList.find((r) => r.id === id);
    if (toggled?.active) {
      const { updatedItems, createdExpenses } = processDueFixedExpenses(nextList, todayISO);
      setRecurring(updatedItems);
      if (createdExpenses.length > 0) {
        setExpenses((prev) => [...createdExpenses, ...prev]);
        notify(`Resumed & auto-deducted ${toggled.title}.`, 'info');
      }
    } else {
      setRecurring(nextList);
    }
  };

  const handleDeleteRecurring = (id: string) => {
    setRecurring((prev) => prev.filter((r) => r.id !== id));
    notify('Fixed expense removed.', 'info');
  };

  const pageMeta = PAGE_TITLES[activeTab];

  const hasDangerAlerts = alerts.some((a) => a.severity === 'danger');
  const giftedBadgeDef = giftedBadgeRecord
    ? BADGE_DEFINITIONS.find((b) => b.id === giftedBadgeRecord.id) ?? BADGE_DEFINITIONS[0]
    : null;

  return (
    <div className="min-h-[100dvh] w-full max-w-full overflow-x-clip touch-pan-y liquid-bg-mesh text-slate-900 flex">
      {!preloaderDone && <Preloader onDone={handlePreloaderDone} />}
      {/* Desktop iOS Liquid Glass Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-3 md:left-3 md:rounded-[28px] liquid-glass-strong z-30 overflow-hidden">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-white/60">
          <BrandLogo size={26} withTile />
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            StudentSpend
          </span>
        </div>

        <div className="px-4 pt-4 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="w-full rounded-2xl liquid-glass-subtle p-3 flex items-center gap-3 text-left hover:bg-white/75 transition-colors"
          >
            <ProfileAvatar
              name={profile.name}
              avatarId={profile.avatarId}
              photoUrl={profile.photoUrl}
              className="w-10 h-10 rounded-full border border-white/80 shadow-sm"
              textClassName="text-xs font-bold"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900 truncate">{profile.name}</p>
              <p className="text-[11px] text-slate-600 truncate">
                ID: {activeDisplayId || activeUserId} · {gamification.unlockedBadges.length} badges
              </p>
            </div>
          </button>
        </div>

        <div className="px-4 py-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleOpenQuickAdd('expense')}
            className="min-h-[44px] rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] hover:brightness-105 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-[0_6px_16px_-4px_rgba(124,58,237,0.45),inset_0_1px_1px_rgba(255,255,255,0.4)] border border-white/30 transition-all"
          >
            <Plus className="w-4 h-4" />
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleOpenQuickAdd('income')}
            className="min-h-[44px] rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-105 text-white text-xs font-bold flex items-center justify-center gap-1 shadow-[0_6px_16px_-4px_rgba(16,185,129,0.45),inset_0_1px_1px_rgba(255,255,255,0.4)] border border-white/30 transition-all"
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
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-white/85 text-violet-700 shadow-[0_4px_14px_-4px_rgba(124,58,237,0.18),inset_0_1px_1px_rgba(255,255,255,0.95)] border border-white'
                    : 'text-slate-600 hover:bg-white/50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/60 space-y-2.5">
          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            className="w-full min-h-[42px] rounded-2xl liquid-glass-pill hover:bg-white/85 border border-white/80 text-xs font-bold text-slate-700 hover:text-violet-700 flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out / Switch User</span>
          </button>
          <PWAInstallButton />
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 md:pl-[17rem] flex flex-col min-h-[100dvh] w-full max-w-full overflow-x-clip">
        {/* Mobile Fixed/Sticky iOS Liquid Glass Top App Bar */}
        <header className="sticky top-0 z-20 md:hidden px-3 pt-2">
          <div className="h-13 px-3.5 rounded-2xl liquid-glass flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <BrandLogo size={24} withTile className="!rounded-xl !w-8 !h-8" />
              <span className="text-base font-bold tracking-tight text-slate-900 truncate">
                {activeTab === 'dashboard' ? 'StudentSpend' : pageMeta.title}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAlertsOpen(true)}
                aria-label="Notifications and budget alerts"
                className="relative min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-700 hover:bg-white/60 transition-colors"
              >
                <Bell className="w-5 h-5" />
                {alerts.length + incomingSplitRequests.length + senderSplitUpdates.length > 0 && (
                  <span
                    className={`absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center shadow-sm ${
                      hasDangerAlerts
                        ? 'bg-rose-600'
                        : incomingSplitRequests.length > 0
                        ? 'bg-violet-600'
                        : 'bg-amber-500'
                    }`}
                  >
                    {alerts.length + incomingSplitRequests.length + senderSplitUpdates.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('insights')}
                aria-label="Report and insights"
                className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors ${
                  activeTab === 'insights'
                    ? 'bg-white/85 text-violet-700 shadow-sm'
                    : 'text-slate-700 hover:bg-white/60'
                }`}
              >
                <BarChart3 className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                aria-label="Settings and profile"
                className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors ${
                  activeTab === 'settings'
                    ? 'bg-white/85 shadow-sm'
                    : 'hover:bg-white/60'
                }`}
              >
                <ProfileAvatar
                  name={profile.name}
                  avatarId={profile.avatarId}
                  photoUrl={profile.photoUrl}
                  className={`w-7 h-7 rounded-full border-2 shadow-sm ${
                    activeTab === 'settings' ? 'border-violet-600' : 'border-white/90'
                  }`}
                  textClassName="text-[10px] font-bold"
                />
              </button>
            </div>
          </div>
        </header>

        {/* Desktop Page Header */}
        <div className="hidden md:flex items-center justify-between px-8 pt-7 pb-2 max-w-6xl w-full mx-auto">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {pageMeta.title}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">{pageMeta.subtitle}</p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              aria-label="Notifications and budget alerts"
              className={`relative min-h-[40px] min-w-[40px] px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                alerts.length + incomingSplitRequests.length + senderSplitUpdates.length > 0
                  ? hasDangerAlerts
                    ? 'bg-rose-500/15 backdrop-blur-xl border border-rose-300/80 text-rose-800 hover:bg-rose-500/25'
                    : incomingSplitRequests.length > 0
                    ? 'bg-violet-500/15 backdrop-blur-xl border border-violet-300/80 text-violet-900 hover:bg-violet-500/25'
                    : 'bg-amber-500/15 backdrop-blur-xl border border-amber-300/80 text-amber-900 hover:bg-amber-500/25'
                  : 'liquid-glass-pill text-slate-700 hover:bg-white/75'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>
                {(() => {
                  const total = alerts.length + incomingSplitRequests.length + senderSplitUpdates.length;
                  return total > 0 ? `${total} Alert${total > 1 ? 's' : ''}` : 'Alerts';
                })()}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('badges')}
              className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-glass-pill text-xs font-bold text-violet-700 hover:bg-white/75 transition-all"
            >
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="tabular-nums">
                {gamification.currentStreak}d streak · {gamification.unlockedBadges.length} badges
              </span>
            </button>
          </div>
        </div>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 px-4 sm:px-6 md:px-8 pt-4 md:pt-4 pb-28 md:pb-12 max-w-6xl w-full mx-auto overflow-x-clip">
          {activeTab === 'dashboard' && (
            <Dashboard
              profile={profile}
              expenses={expenses}
              incomes={incomes}
              categories={categories}
              budget={budget}
              gamification={gamification}
              currencyCode={currencyCode}
              alerts={alerts}
              activeFixedCount={activeFixedCount}
              onOpenAlerts={() => setAlertsOpen(true)}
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
              onViewBadges={() => setActiveTab('badges')}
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

          {activeTab === 'badges' && (
            <BadgesPage
              userName={profile.name}
              gamification={gamification}
              savingsGoal={savingsGoal}
              budget={budget}
              expenses={expenses}
              currencyCode={currencyCode}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsPage
              key={activeUserId}
              userId={activeDisplayId || activeUserId}
              hasPassword={currentUserHasPassword}
              profile={profile}
              currencyCode={currencyCode}
              categories={categories}
              expenses={expenses}
              onUpdateProfile={(nextProfile) => {
                setProfile(nextProfile);
                if (
                  activeAccountSummary?.authProvider === 'google' &&
                  activeAccountSummary.email &&
                  auth.currentUser
                ) {
                  void syncGoogleUserProfileToFirestore(
                    nextProfile,
                    activeAccountSummary.email
                  ).catch((err) => {
                    console.warn('StudentSpend: Firestore profile sync skipped.', err);
                  });
                }
              }}
              onSetPassword={handleSetCurrentPassword}
              onChangeCurrency={setCurrencyCode}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onImportExpenses={handleImportExpenses}
              onRequestLogout={() => setLogoutConfirmOpen(true)}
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
        className="hidden md:flex fixed z-30 right-8 bottom-8 w-14 h-14 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#A855F7] hover:scale-105 active:scale-95 text-white shadow-[0_14px_30px_-4px_rgba(124,58,237,0.45),inset_0_1.5px_1px_rgba(255,255,255,0.5)] border border-white/40 items-center justify-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Fixed Floating iOS Liquid Glass Mobile Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-2.5 inset-x-3 z-40 md:hidden rounded-[28px] liquid-glass-dock pb-safe transform-gpu select-none touch-manipulation"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-2xl transition-all ${
              activeTab === 'dashboard'
                ? 'bg-white/70 text-violet-700 font-bold shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]'
                : 'text-slate-500'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[10px] leading-tight whitespace-nowrap">Home</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('transactions')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-2xl transition-all ${
              activeTab === 'transactions'
                ? 'bg-white/70 text-violet-700 font-bold shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]'
                : 'text-slate-500'
            }`}
          >
            <ArrowLeftRight className="w-5 h-5" />
            <span className="text-[10px] leading-tight whitespace-nowrap">History</span>
          </button>

          {/* Center Floating Liquid Glass "+" Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => handleOpenQuickAdd('expense')}
              aria-label="Add expense or money"
              className="-mt-6 w-14 h-14 rounded-full bg-gradient-to-br from-[#6D28D9] via-[#8B5CF6] to-[#A855F7] active:scale-95 text-white shadow-[0_12px_26px_-4px_rgba(124,58,237,0.5),inset_0_1.5px_1.5px_rgba(255,255,255,0.65)] border-2 border-white/80 flex items-center justify-center transition-transform"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('budget')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-2xl transition-all ${
              activeTab === 'budget'
                ? 'bg-white/70 text-violet-700 font-bold shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]'
                : 'text-slate-500'
            }`}
          >
            <PiggyBank className="w-5 h-5" />
            <span className="text-[10px] leading-tight whitespace-nowrap">Plan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('badges')}
            className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-2xl transition-all ${
              activeTab === 'badges'
                ? 'bg-white/70 text-violet-700 font-bold shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]'
                : 'text-slate-500'
            }`}
          >
            <Award className="w-5 h-5" />
            <span className="text-[10px] leading-tight whitespace-nowrap">Badges</span>
          </button>
        </div>
      </nav>

      {/* Budget & Wallet Alerts Modal */}
      {alertsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/35 backdrop-blur-md sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="alerts-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAlertsOpen(false);
          }}
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl liquid-glass-modal max-h-[85dvh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-white/60">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-violet-600" />
                <h2 id="alerts-modal-title" className="text-base font-bold text-slate-900">
                  Alerts &amp; Split Requests
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAlertsOpen(false)}
                aria-label="Close alerts"
                className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-white/60"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-3 pb-safe">
              <SplitAlertsSection
                incomingRequests={incomingSplitRequests}
                senderUpdates={senderSplitUpdates}
                currencyCode={currencyCode}
                hasPassword={currentUserHasPassword}
                onVerifyPassword={handleVerifyCurrentPassword}
                onAcceptRequest={handleAcceptSplitRequest}
                onDeclineRequest={handleDeclineSplitRequest}
                onDismissSenderUpdate={handleDismissSenderUpdate}
                onCancelDeclinedSplit={handleCancelDeclinedSplit}
              />

              {alerts.length === 0 &&
              incomingSplitRequests.length === 0 &&
              senderSplitUpdates.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <div className="mx-auto w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-900">All clear!</p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    You have no pending split requests and are safely within your budget limits.
                  </p>
                </div>
              ) : (
                alerts.map((alert) => {
                  const isDanger = alert.severity === 'danger';
                  return (
                    <div
                      key={alert.id}
                      className={`rounded-2xl border p-4 space-y-2 ${
                        isDanger
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {isDanger ? (
                          <AlertCircle className="w-4 h-4 mt-0.5 text-rose-600 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 mt-0.5 text-amber-600 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold">{alert.title}</p>
                          <p className="text-xs mt-0.5 opacity-90">{alert.message}</p>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        {alert.id.startsWith('wallet-') ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAlertsOpen(false);
                              handleOpenQuickAdd('income');
                            }}
                            className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            + Add Money
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setAlertsOpen(false);
                              setActiveTab(alert.actionTab ?? 'budget');
                            }}
                            className={`min-h-[34px] px-3 py-1 rounded-xl text-white text-xs font-bold ${
                              isDanger
                                ? 'bg-rose-600 hover:bg-rose-700'
                                : 'bg-amber-600 hover:bg-amber-700'
                            }`}
                          >
                            Review Limits
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Celebratory 3D Badge Gift Modal (triggered on monthly goal completion) */}
      <BadgeGiftModal
        record={giftedBadgeRecord}
        badgeDef={giftedBadgeDef}
        userName={profile.name}
        onClose={() => setGiftedBadgeRecord(null)}
        onViewAllBadges={() => setActiveTab('badges')}
      />

      {/* Quick Add / Edit Expense & Inward Money Modal */}
      <ExpenseForm
        open={formOpen}
        initialMode={formInitialMode}
        categories={categories}
        currencyCode={currencyCode}
        initialExpense={editingExpense}
        initialIncome={editingIncome}
        availableFriends={availableFriends}
        hasPassword={currentUserHasPassword}
        onVerifyPassword={handleVerifyCurrentPassword}
        onSetPassword={handleSetCurrentPassword}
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
        description={`This will permanently erase the wallet money, expenses, budgets, savings goals, streaks, 3D badges, custom categories, and split bills for User ID "${activeDisplayId || activeUserId}".`}
        confirmLabel="Reset everything"
        destructive
        onConfirm={handleResetAllData}
        onCancel={() => setResetConfirmOpen(false)}
      />

      {/* Log Out / Switch User Confirmation Modal */}
      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Log Out?"
        description={`All data for ${profile.name} will stay saved under "${activeDisplayId || activeUserId}". Sign back in anytime with the same number & password to restore your previous data, or enter a new number to start fresh.`}
        confirmLabel="Log Out"
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />

      {/* Toast Notifications */}
      {toastOverlay}

      {/* Offline Indicator */}
      <OfflineIndicator />
    </div>
  );
}
