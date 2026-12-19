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
  mobile?: string;
  email?: string;
  authProvider?: 'local' | 'google';
  firebaseUid?: string;
  name: string;
  avatarId: string;
  photoUrl?: string;
  passwordSalt?: string;
  passwordHash?: string;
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

export function extractDigits(raw: string): string {
  return (raw || '').replace(/\D/g, '');
}

export function phoneDigitsMatch(a: string, b: string): boolean {
  const da = extractDigits(a);
  const db = extractDigits(b);
  if (!da || !db) return false;
  if (da === db) return true;
  // Match country-code variants like +91 9876543210 vs 9876543210
  if (da.length >= 10 && db.length >= 10 && da.slice(-10) === db.slice(-10)) {
    return true;
  }
  return false;
}

export function getCanonicalAccountKey(raw: string): string {
  const digits = extractDigits(raw);
  const strippedLetters = raw.replace(/[a-zA-Z]/g, '');
  // If input looks like a mobile/phone number (no letters, 10+ digits), key by last 10 digits
  if (strippedLetters === raw && digits.length >= 10) {
    return digits.slice(-10);
  }
  return normalizeUserId(raw);
}

export function isValidUserId(raw: string): boolean {
  const normalized = normalizeUserId(raw);
  const digits = extractDigits(raw);
  return (digits.length >= 10 && digits.length <= 15) || (normalized.length >= 2 && normalized.length <= 40);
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

export function generateSalt(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}_${Math.random().toString(16).slice(2, 14)}`;
}

function fallbackHash(input: string): string {
  // Deterministic non-crypto fallback only when SubtleCrypto is unavailable
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const payload = `${salt}::studentspend::${password}`;
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoder = new TextEncoder();
      const digest = await window.crypto.subtle.digest('SHA-256', encoder.encode(payload));
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fall through to deterministic fallback
  }
  return fallbackHash(payload);
}

export async function verifyPassword(
  password: string,
  summary: StoredAccountSummary
): Promise<boolean> {
  if (!summary.passwordHash || !summary.passwordSalt) return false;
  const computed = await hashPassword(password, summary.passwordSalt);
  return computed === summary.passwordHash;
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

/**
 * Matches an existing saved account by exact ID, displayId, or phone number digits
 * (including country-code variants like +91 9876543210 vs 9876543210).
 * Scans raw localStorage vaults as a fallback so previous data is never missed.
 */
export function findExistingAccount(
  rawInput: string,
  accountsList?: StoredAccountSummary[]
): StoredAccountSummary | null {
  const input = rawInput.trim();
  if (!input) return null;
  const normalized = normalizeUserId(input);
  const inputDigits = extractDigits(input);
  const isPhoneLike = input.replace(/[a-zA-Z]/g, '') === input && inputDigits.length >= 10;

  const accounts = accountsList ?? readAccountsIndex();

  // 1. Direct index match by id / displayId / email / mobile
  const matchedSummary = accounts.find((acc) => {
    if (acc.id === normalized) return true;
    if (normalizeUserId(acc.displayId || '') === normalized) return true;
    if (acc.email && acc.email.trim().toLowerCase() === input.toLowerCase()) return true;
    if (isPhoneLike) {
      if (acc.mobile && phoneDigitsMatch(acc.mobile, input)) return true;
      if (phoneDigitsMatch(acc.id, input)) return true;
      if (phoneDigitsMatch(acc.displayId || '', input)) return true;
    }
    return false;
  });
  if (matchedSummary) return matchedSummary;

  // 2. Deep scan vaults directly (recovers any vault missing from index or matched via profile.mobile)
  if (typeof window !== 'undefined') {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(VAULT_PREFIX)) continue;
      const vaultId = key.slice(VAULT_PREFIX.length);
      const data = readAccountData(vaultId);
      if (!data?.profile) continue;

      const idMatch =
        vaultId === normalized ||
        (isPhoneLike && phoneDigitsMatch(vaultId, input));
      const mobileMatch =
        isPhoneLike && data.profile.mobile && phoneDigitsMatch(data.profile.mobile, input);

      if (idMatch || mobileMatch) {
        const existingIndexEntry = accounts.find((a) => a.id === vaultId);
        return {
          id: vaultId,
          displayId: existingIndexEntry?.displayId || data.profile.mobile || vaultId,
          mobile: data.profile.mobile,
          name: data.profile.name,
          avatarId: data.profile.avatarId,
          photoUrl: data.profile.photoUrl,
          passwordSalt: existingIndexEntry?.passwordSalt,
          passwordHash: existingIndexEntry?.passwordHash,
          lastActiveAt: existingIndexEntry?.lastActiveAt || Date.now(),
        };
      }
    }
  }

  return null;
}

export function saveAccountData(
  userId: string,
  data: UserAccountData,
  displayIdOverride?: string,
  authOverride?: { passwordSalt: string; passwordHash: string },
  googleOverride?: { email?: string; firebaseUid?: string; authProvider?: 'google' | 'local' }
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

  // Update saved account summary only once profile exists (or when explicitly setting credentials)
  if (data.profile || authOverride || googleOverride) {
    const existing = readAccountsIndex();
    const prevSummary = existing.find((a) => a.id === normalized);
    const nextSummary: StoredAccountSummary = {
      id: normalized,
      displayId: displayIdOverride?.trim() || prevSummary?.displayId || data.profile?.mobile || normalized,
      mobile: data.profile?.mobile || prevSummary?.mobile,
      email: googleOverride?.email ?? prevSummary?.email,
      authProvider: googleOverride?.authProvider ?? prevSummary?.authProvider ?? 'local',
      firebaseUid: googleOverride?.firebaseUid ?? prevSummary?.firebaseUid,
      name: data.profile?.name || prevSummary?.name || 'Student',
      avatarId: data.profile?.avatarId || prevSummary?.avatarId || 'violet',
      photoUrl: data.profile?.photoUrl ?? prevSummary?.photoUrl,
      passwordSalt: authOverride?.passwordSalt ?? prevSummary?.passwordSalt,
      passwordHash: authOverride?.passwordHash ?? prevSummary?.passwordHash,
      lastActiveAt: Date.now(),
    };
    const nextList = [nextSummary, ...existing.filter((a) => a.id !== normalized)];
    writeAccountsIndex(nextList);
  }

  return true;
}

export function setAccountPassword(
  userId: string,
  passwordSalt: string,
  passwordHash: string
): StoredAccountSummary[] {
  const normalized = normalizeUserId(userId);
  const existing = readAccountsIndex();
  const idx = existing.findIndex((a) => a.id === normalized);
  if (idx >= 0) {
    const updated = {
      ...existing[idx],
      passwordSalt,
      passwordHash,
      lastActiveAt: Date.now(),
    };
    const nextList = [updated, ...existing.filter((a) => a.id !== normalized)];
    writeAccountsIndex(nextList);
    return nextList;
  }
  return existing;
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
      const mobileDigits = extractDigits(legacyProfile.mobile || '');
      const fallbackId =
        mobileDigits.length >= 10
          ? mobileDigits.slice(-10)
          : mobileDigits.length >= 6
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

      saveAccountData(fallbackId, migratedData, legacyProfile.mobile || fallbackId);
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
        activeDisplayId: legacyProfile.mobile || fallbackId,
        accountData: migratedData,
        accounts,
      };
    }
  }

  // Ensure any existing accounts index has mobile synced from its vault profile
  if (accounts.some((a) => !a.mobile)) {
    const hydrated = accounts.map((acc) => {
      if (acc.mobile) return acc;
      const d = readAccountData(acc.id);
      if (d?.profile?.mobile) {
        return { ...acc, mobile: d.profile.mobile };
      }
      return acc;
    });
    writeAccountsIndex(hydrated);
    accounts = hydrated;
  }

  if (activeId) {
    const existingData = readAccountData(activeId);
    const summary = accounts.find((a) => a.id === activeId);
    if (existingData) {
      return {
        activeUserId: activeId,
        activeDisplayId: summary?.displayId || existingData.profile?.mobile || activeId,
        accountData: existingData,
        accounts,
      };
    }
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
