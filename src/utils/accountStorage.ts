import {
  createEmptyGamification,
  DEFAULT_CATEGORIES,
  EMPTY_BUDGET,
} from '../constants/defaults';
import {
  BudgetConfig,
  Category,
  CurrencyCode,
  Expense,
  GamificationState,
  IncomeEntry,
  RecurringExpense,
  SavingsGoal,
  SplitExpense,
  UserProfile,
} from '../types/expense';

export const ACTIVE_USER_KEY = 'studentspend_active_user_id';
export const ACCOUNTS_INDEX_KEY = 'studentspend_accounts';
const VAULT_PREFIX = 'studentspend_vault_';

// Legacy single-user keys (used once for automatic migration)
const LEGACY_KEYS = {
  profile: 'studentspend_profile',
  expenses: 'studentspend_expenses',
  incomes: 'studentspend_incomes',
  categories: 'studentspend_categories',
  budget: 'studentspend_budget',
  savingsGoal: 'studentspend_savings_goal',
  recurring: 'studentspend_recurring',
  splits: 'studentspend_splits',
  currency: 'studentspend_currency',
  gamification: 'studentspend_gamification',
};

export interface StoredAccountSummary {
  id: string;
  displayId: string;
  name: string;
  avatarId: string;
  photoUrl?: string;
  lastActiveAt: number;
}

export interface UserAccountData {
  profile: UserProfile | null;
  expenses: Expense[];
  incomes: IncomeEntry[];
  categories: Category[];
  budget: BudgetConfig;
  savingsGoal: SavingsGoal | null;
  recurring: RecurringExpense[];
  splits: SplitExpense[];
  currencyCode: CurrencyCode;
  gamification: GamificationState;
}

export function normalizeUserId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9._@+-]/g, '');
}

export function isValidUserId(raw: string): boolean {
  const normalized = normalizeUserId(raw);
  return normalized.length >= 2 && normalized.length <= 40;
}

export function getVaultKey(userId: string): string {
  return `${VAULT_PREFIX}${normalizeUserId(userId)}`;
}

export function createEmptyAccountData(): UserAccountData {
  return {
    profile: null,
    expenses: [],
    incomes: [],
    categories: DEFAULT_CATEGORIES,
    budget: EMPTY_BUDGET,
    savingsGoal: null,
    recurring: [],
    splits: [],
    currencyCode: 'INR',
    gamification: createEmptyGamification(),
  };
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function readAccountsIndex(): StoredAccountSummary[] {
  if (typeof window === 'undefined') return [];
  const list = safeParse<StoredAccountSummary[]>(
    window.localStorage.getItem(ACCOUNTS_INDEX_KEY),
    []
  );
  return Array.isArray(list)
    ? list.sort((a, b) => (b.lastActiveAt || 0) - (a.lastActiveAt || 0))
    : [];
}

function writeAccountsIndex(accounts: StoredAccountSummary[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACCOUNTS_INDEX_KEY, JSON.stringify(accounts));
  } catch (error) {
    console.warn('StudentSpend: Failed to save accounts index.', error);
  }
}

export function readActiveUserId(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(ACTIVE_USER_KEY);
  if (!raw) return null;
  const normalized = normalizeUserId(raw);
  return normalized || null;
}

export function writeActiveUserId(userId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!userId) {
      window.localStorage.removeItem(ACTIVE_USER_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_USER_KEY, normalizeUserId(userId));
    }
  } catch (error) {
    console.warn('StudentSpend: Failed to update active user id.', error);
  }
}

export function accountExists(userId: string): boolean {
  if (typeof window === 'undefined') return false;
  const normalized = normalizeUserId(userId);
  if (!normalized) return false;
  return window.localStorage.getItem(getVaultKey(normalized)) !== null;
}

export function readAccountData(userId: string): UserAccountData | null {
  if (typeof window === 'undefined') return null;
  const normalized = normalizeUserId(userId);
  if (!normalized) return null;
  const raw = window.localStorage.getItem(getVaultKey(normalized));
  if (raw === null) return null;
  const parsed = safeParse<Partial<UserAccountData> | null>(raw, null);
  if (!parsed || typeof parsed !== 'object') return null;

  const fallback = createEmptyAccountData();
  return {
    profile: parsed.profile ?? fallback.profile,
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : fallback.expenses,
    incomes: Array.isArray(parsed.incomes) ? parsed.incomes : fallback.incomes,
    categories:
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : fallback.categories,
    budget: parsed.budget ?? fallback.budget,
    savingsGoal: parsed.savingsGoal ?? fallback.savingsGoal,
    recurring: Array.isArray(parsed.recurring) ? parsed.recurring : fallback.recurring,
    splits: Array.isArray(parsed.splits) ? parsed.splits : fallback.splits,
    currencyCode: parsed.currencyCode ?? fallback.currencyCode,
    gamification: parsed.gamification ?? fallback.gamification,
  };
}

export function saveAccountData(
  userId: string,
  data: UserAccountData,
  displayIdOverride?: string
): boolean {
  if (typeof window === 'undefined') return false;
  const normalized = normalizeUserId(userId);
  if (!normalized) return false;

  try {
    window.localStorage.setItem(getVaultKey(normalized), JSON.stringify(data));
  } catch (error) {
    console.warn(`StudentSpend: Failed to save vault for "${normalized}".`, error);
    return false;
  }

  // Update saved account summary only once profile exists
  if (data.profile) {
    const existing = readAccountsIndex();
    const prevSummary = existing.find((a) => a.id === normalized);
    const nextSummary: StoredAccountSummary = {
      id: normalized,
      displayId: displayIdOverride?.trim() || prevSummary?.displayId || normalized,
      name: data.profile.name,
      avatarId: data.profile.avatarId,
      photoUrl: data.profile.photoUrl,
      lastActiveAt: Date.now(),
    };
    const nextList = [nextSummary, ...existing.filter((a) => a.id !== normalized)];
    writeAccountsIndex(nextList);
  }

  return true;
}

export function deleteSavedAccount(userId: string): StoredAccountSummary[] {
  const normalized = normalizeUserId(userId);
  if (typeof window !== 'undefined' && normalized) {
    try {
      window.localStorage.removeItem(getVaultKey(normalized));
    } catch {
      // Ignore storage error
    }
  }
  const nextList = readAccountsIndex().filter((a) => a.id !== normalized);
  writeAccountsIndex(nextList);
  if (readActiveUserId() === normalized) {
    writeActiveUserId(null);
  }
  return nextList;
}

/**
 * One-time automatic migration from the old single-user flat localStorage keys
 * into a namespaced user vault so existing users keep all their data intact.
 */
export function bootstrapInitialSession(): {
  activeUserId: string | null;
  activeDisplayId: string;
  accountData: UserAccountData;
  accounts: StoredAccountSummary[];
} {
  if (typeof window === 'undefined') {
    return {
      activeUserId: null,
      activeDisplayId: '',
      accountData: createEmptyAccountData(),
      accounts: [],
    };
  }

  let accounts = readAccountsIndex();
  let activeId = readActiveUserId();

  // Check for legacy flat-key user profile only if no accounts index exists yet
  const legacyProfileRaw = window.localStorage.getItem(LEGACY_KEYS.profile);
  if (legacyProfileRaw && accounts.length === 0 && !activeId) {
    const legacyProfile = safeParse<UserProfile | null>(legacyProfileRaw, null);
    if (legacyProfile && legacyProfile.name) {
      const mobileDigits = (legacyProfile.mobile || '').replace(/\D/g, '');
      const fallbackId =
        mobileDigits.length >= 6
          ? mobileDigits
          : normalizeUserId(legacyProfile.name) || 'student_1';

      const migratedData: UserAccountData = {
        profile: legacyProfile,
        expenses: safeParse<Expense[]>(
          window.localStorage.getItem(LEGACY_KEYS.expenses),
          []
        ),
        incomes: safeParse<IncomeEntry[]>(
          window.localStorage.getItem(LEGACY_KEYS.incomes),
          []
        ),
        categories: safeParse<Category[]>(
          window.localStorage.getItem(LEGACY_KEYS.categories),
          DEFAULT_CATEGORIES
        ),
        budget: safeParse<BudgetConfig>(
          window.localStorage.getItem(LEGACY_KEYS.budget),
          EMPTY_BUDGET
        ),
        savingsGoal: safeParse<SavingsGoal | null>(
          window.localStorage.getItem(LEGACY_KEYS.savingsGoal),
          null
        ),
        recurring: safeParse<RecurringExpense[]>(
          window.localStorage.getItem(LEGACY_KEYS.recurring),
          []
        ),
        splits: safeParse<SplitExpense[]>(
          window.localStorage.getItem(LEGACY_KEYS.splits),
          []
        ),
        currencyCode: safeParse<CurrencyCode>(
          window.localStorage.getItem(LEGACY_KEYS.currency),
          'INR'
        ),
        gamification: safeParse<GamificationState>(
          window.localStorage.getItem(LEGACY_KEYS.gamification),
          createEmptyGamification()
        ),
      };

      saveAccountData(fallbackId, migratedData, fallbackId);
      writeActiveUserId(fallbackId);

      // Remove legacy flat keys so they never bleed into a future new user
      Object.values(LEGACY_KEYS).forEach((k) => {
        try {
          window.localStorage.removeItem(k);
        } catch {
          // Ignore storage error
        }
      });

      activeId = fallbackId;
      accounts = readAccountsIndex();
      return {
        activeUserId: activeId,
        activeDisplayId: fallbackId,
        accountData: migratedData,
        accounts,
      };
    }
  }

  if (activeId) {
    const existingData = readAccountData(activeId);
    const summary = accounts.find((a) => a.id === activeId);
    if (existingData) {
      return {
        activeUserId: activeId,
        activeDisplayId: summary?.displayId || activeId,
        accountData: existingData,
        accounts,
      };
    }
    // Active ID set but vault not created yet (e.g. mid-onboarding refresh)
    return {
      activeUserId: activeId,
      activeDisplayId: summary?.displayId || activeId,
      accountData: createEmptyAccountData(),
      accounts,
    };
  }

  return {
    activeUserId: null,
    activeDisplayId: '',
    accountData: createEmptyAccountData(),
    accounts,
  };
}
