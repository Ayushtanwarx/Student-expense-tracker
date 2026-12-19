import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  createEmptyGamification,
  DEFAULT_CATEGORIES,
  EMPTY_BUDGET,
} from '../constants/defaults';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  BudgetConfig,
  Category,
  CurrencyCode,
  Expense,
  FixedFrequency,
  GamificationState,
  IncomeEntry,
  IncomeSource,
  PaymentMethod,
  RecurringExpense,
  SavingsGoal,
  SplitExpense,
  SplitParticipant,
  UserProfile,
} from '../types/expense';
import { UserAccountData } from './accountStorage';

const MAX_AMOUNT = 100000000;
const COLLECTION_LIMIT = 500;
const VALID_CURRENCIES = new Set<CurrencyCode>(['INR', 'USD', 'EUR', 'GBP', 'JPY']);
const VALID_PAYMENTS = new Set<PaymentMethod>(['UPI', 'Cash', 'Card']);
const VALID_FREQUENCIES = new Set<FixedFrequency>(['daily', 'monthly', 'yearly']);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function toSafeDocId(rawId: string): string {
  const safe = (rawId || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return safe || `item_${Date.now()}`;
}

function clampAmount(val: unknown): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : 0;
  return Math.max(0, Math.min(MAX_AMOUNT, Math.round(n * 100) / 100));
}

function safeDateStr(val: unknown): string {
  if (typeof val === 'string' && DATE_REGEX.test(val)) return val;
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function safePayment(val: unknown): PaymentMethod {
  return typeof val === 'string' && VALID_PAYMENTS.has(val as PaymentMethod)
    ? (val as PaymentMethod)
    : 'UPI';
}

function safeCurrency(val: unknown): CurrencyCode {
  return typeof val === 'string' && VALID_CURRENCIES.has(val as CurrencyCode)
    ? (val as CurrencyCode)
    : 'INR';
}

function safeFrequency(val: unknown): FixedFrequency {
  return typeof val === 'string' && VALID_FREQUENCIES.has(val as FixedFrequency)
    ? (val as FixedFrequency)
    : 'monthly';
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function truncateJson(obj: unknown, maxLen: number, fallback: string): string {
  try {
    const s = JSON.stringify(obj);
    return s.length <= maxLen ? s : fallback;
  } catch {
    return fallback;
  }
}

function serializeExpenseMutable(item: Expense) {
  const base: Record<string, unknown> = {
    amount: clampAmount(item.amount),
    categoryId: (item.categoryId || 'other').trim().slice(0, 80) || 'other',
    date: safeDateStr(item.date),
    note: (item.note || '').slice(0, 300),
    paymentMethod: safePayment(item.paymentMethod),
    createdAtMs: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? Math.max(0, item.createdAt) : Date.now(),
  };
  if (item.recurringId) {
    base.recurringId = item.recurringId.slice(0, 128);
  }
  return base;
}

function serializeIncomeMutable(item: IncomeEntry) {
  return {
    amount: clampAmount(item.amount),
    source: (item.source || 'Other').trim().slice(0, 40) || 'Other',
    date: safeDateStr(item.date),
    note: (item.note || '').slice(0, 300),
    paymentMethod: safePayment(item.paymentMethod),
    createdAtMs: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? Math.max(0, item.createdAt) : Date.now(),
  };
}

function serializeRecurringMutable(item: RecurringExpense) {
  const base: Record<string, unknown> = {
    title: (item.title || 'Fixed Bill').trim().slice(0, 120) || 'Fixed Bill',
    amount: clampAmount(item.amount),
    categoryId: (item.categoryId || 'other').trim().slice(0, 80) || 'other',
    paymentMethod: safePayment(item.paymentMethod),
    frequency: safeFrequency(item.frequency),
    startDate: safeDateStr(item.startDate),
    active: Boolean(item.active),
  };
  if (item.lastAppliedPeriod) {
    base.lastAppliedPeriod = item.lastAppliedPeriod.slice(0, 16);
  }
  return base;
}

function serializeSplitMutable(item: SplitExpense) {
  const base: Record<string, unknown> = {
    title: (item.title || 'Split Bill').trim().slice(0, 120) || 'Split Bill',
    totalAmount: clampAmount(item.totalAmount),
    myShare: clampAmount(item.myShare),
    date: safeDateStr(item.date),
    categoryId: (item.categoryId || 'other').trim().slice(0, 80) || 'other',
    participantsJson: truncateJson(item.participants ?? [], 16000, '[]'),
    createdAtMs: typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? Math.max(0, item.createdAt) : Date.now(),
  };
  if (item.senderExpenseId) {
    base.senderExpenseId = item.senderExpenseId.slice(0, 128);
  }
  return base;
}

function serializeWorkspaceMutable(data: UserAccountData) {
  return {
    currencyCode: safeCurrency(data.currencyCode),
    monthlyLimit: clampAmount(data.budget?.monthlyLimit ?? 0),
    categoryLimitsJson: truncateJson(data.budget?.categoryLimits ?? {}, 16000, '{}'),
    savingsGoalJson: truncateJson(data.savingsGoal ?? null, 2000, 'null'),
    categoriesJson: truncateJson(data.categories ?? DEFAULT_CATEGORIES, 32000, JSON.stringify(DEFAULT_CATEGORIES)),
    gamificationJson: truncateJson(
      data.gamification ?? createEmptyGamification(),
      64000,
      JSON.stringify(createEmptyGamification())
    ),
  };
}

function deserializeProfile(d: Record<string, unknown>): UserProfile | null {
  if (!d || typeof d.name !== 'string' || !d.name.trim()) return null;
  const createdMs =
    d.createdAt && typeof (d.createdAt as { toMillis?: () => number }).toMillis === 'function'
      ? (d.createdAt as { toMillis: () => number }).toMillis()
      : Date.now();
  return {
    name: d.name.trim(),
    mobile: typeof d.mobile === 'string' ? d.mobile : '',
    institution: typeof d.institution === 'string' ? d.institution : '',
    courseOrGrade: typeof d.courseOrGrade === 'string' ? d.courseOrGrade : '',
    avatarId: typeof d.avatarId === 'string' && d.avatarId ? d.avatarId : 'violet',
    photoUrl: typeof d.photoUrl === 'string' && d.photoUrl ? d.photoUrl : undefined,
    createdAt: createdMs,
  };
}

function deserializeWorkspace(d: Record<string, unknown>): {
  currencyCode: CurrencyCode;
  budget: BudgetConfig;
  savingsGoal: SavingsGoal | null;
  categories: Category[];
  gamification: GamificationState;
} {
  const categoryLimits = safeJsonParse<Record<string, number>>(d.categoryLimitsJson, {});
  const savingsGoal = safeJsonParse<SavingsGoal | null>(d.savingsGoalJson, null);
  const categories = safeJsonParse<Category[]>(d.categoriesJson, DEFAULT_CATEGORIES);
  const gamification = safeJsonParse<GamificationState>(
    d.gamificationJson,
    createEmptyGamification()
  );

  return {
    currencyCode: safeCurrency(d.currencyCode),
    budget: {
      monthlyLimit: clampAmount(d.monthlyLimit),
      categoryLimits: categoryLimits && typeof categoryLimits === 'object' ? categoryLimits : {},
    },
    savingsGoal: savingsGoal && typeof savingsGoal === 'object' ? savingsGoal : null,
    categories: Array.isArray(categories) && categories.length > 0 ? categories : DEFAULT_CATEGORIES,
    gamification:
      gamification && typeof gamification === 'object'
        ? {
            currentStreak: Number(gamification.currentStreak) || 0,
            longestStreak: Number(gamification.longestStreak) || 0,
            lastActiveDate:
              typeof gamification.lastActiveDate === 'string' ? gamification.lastActiveDate : null,
            unlockedBadges: Array.isArray(gamification.unlockedBadges)
              ? gamification.unlockedBadges
              : [],
            badgeRecords:
              gamification.badgeRecords && typeof gamification.badgeRecords === 'object'
                ? gamification.badgeRecords
                : {},
            monthlyTrophies: Array.isArray(gamification.monthlyTrophies)
              ? gamification.monthlyTrophies
              : [],
          }
        : createEmptyGamification(),
  };
}

function deserializeExpense(d: Record<string, unknown>, fallbackId: string): Expense {
  return {
    id: typeof d.id === 'string' && d.id ? d.id : fallbackId,
    amount: clampAmount(d.amount),
    categoryId: typeof d.categoryId === 'string' && d.categoryId ? d.categoryId : 'other',
    date: safeDateStr(d.date),
    note: typeof d.note === 'string' ? d.note : '',
    paymentMethod: safePayment(d.paymentMethod),
    createdAt: typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now(),
    recurringId: typeof d.recurringId === 'string' ? d.recurringId : undefined,
  };
}

function deserializeIncome(d: Record<string, unknown>, fallbackId: string): IncomeEntry {
  return {
    id: typeof d.id === 'string' && d.id ? d.id : fallbackId,
    amount: clampAmount(d.amount),
    source: (typeof d.source === 'string' && d.source ? d.source : 'Other') as IncomeSource,
    date: safeDateStr(d.date),
    note: typeof d.note === 'string' ? d.note : '',
    paymentMethod: safePayment(d.paymentMethod),
    createdAt: typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now(),
  };
}

function deserializeRecurring(d: Record<string, unknown>, fallbackId: string): RecurringExpense {
  return {
    id: typeof d.id === 'string' && d.id ? d.id : fallbackId,
    title: typeof d.title === 'string' && d.title ? d.title : 'Fixed Bill',
    amount: clampAmount(d.amount),
    categoryId: typeof d.categoryId === 'string' && d.categoryId ? d.categoryId : 'other',
    paymentMethod: safePayment(d.paymentMethod),
    frequency: safeFrequency(d.frequency),
    startDate: safeDateStr(d.startDate),
    lastAppliedPeriod:
      typeof d.lastAppliedPeriod === 'string' ? d.lastAppliedPeriod : undefined,
    active: Boolean(d.active),
  };
}

function deserializeSplit(d: Record<string, unknown>, fallbackId: string): SplitExpense {
  const participants = safeJsonParse<SplitParticipant[]>(d.participantsJson, []);
  return {
    id: typeof d.id === 'string' && d.id ? d.id : fallbackId,
    title: typeof d.title === 'string' && d.title ? d.title : 'Split Bill',
    totalAmount: clampAmount(d.totalAmount),
    myShare: clampAmount(d.myShare),
    date: safeDateStr(d.date),
    categoryId: typeof d.categoryId === 'string' && d.categoryId ? d.categoryId : 'other',
    participants: Array.isArray(participants) ? participants : [],
    createdAt: typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now(),
    senderExpenseId: typeof d.senderExpenseId === 'string' ? d.senderExpenseId : undefined,
  };
}

export interface CloudSyncTracker {
  uid: string;
  workspaceDocExists: boolean;
  workspaceHash: string;
  expenses: Map<string, string>;
  incomes: Map<string, string>;
  recurring: Map<string, string>;
  splits: Map<string, string>;
}

export function createCloudSyncTracker(
  uid: string,
  data?: UserAccountData,
  workspaceDocExists = false
): CloudSyncTracker {
  const tracker: CloudSyncTracker = {
    uid,
    workspaceDocExists,
    workspaceHash: '',
    expenses: new Map(),
    incomes: new Map(),
    recurring: new Map(),
    splits: new Map(),
  };
  if (data) {
    seedCloudSyncTracker(tracker, data, workspaceDocExists);
  }
  return tracker;
}

export function seedCloudSyncTracker(
  tracker: CloudSyncTracker,
  data: UserAccountData,
  workspaceDocExists: boolean
): void {
  tracker.workspaceDocExists = workspaceDocExists;
  tracker.workspaceHash = JSON.stringify(serializeWorkspaceMutable(data));
  tracker.expenses = new Map(
    (data.expenses ?? []).map((item) => [
      toSafeDocId(item.id),
      JSON.stringify(serializeExpenseMutable(item)),
    ])
  );
  tracker.incomes = new Map(
    (data.incomes ?? []).map((item) => [
      toSafeDocId(item.id),
      JSON.stringify(serializeIncomeMutable(item)),
    ])
  );
  tracker.recurring = new Map(
    (data.recurring ?? []).map((item) => [
      toSafeDocId(item.id),
      JSON.stringify(serializeRecurringMutable(item)),
    ])
  );
  tracker.splits = new Map(
    (data.splits ?? []).map((item) => [
      toSafeDocId(item.id),
      JSON.stringify(serializeSplitMutable(item)),
    ])
  );
}

export interface CloudFetchResult {
  hasProfile: boolean;
  hasWorkspace: boolean;
  data: UserAccountData | null;
  email?: string;
}

export async function fetchCloudAccountData(uid: string): Promise<CloudFetchResult> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return { hasProfile: false, hasWorkspace: false, data: null };
  }

  let profileData: Record<string, unknown> | null = null;
  let workspaceData: Record<string, unknown> | null = null;

  try {
    const [profileSnap, workspaceSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDoc(doc(db, 'users', uid, 'settings', 'workspace')),
    ]);
    if (profileSnap.exists()) {
      profileData = profileSnap.data() as Record<string, unknown>;
    }
    if (workspaceSnap.exists()) {
      workspaceData = workspaceSnap.data() as Record<string, unknown>;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const profile = profileData ? deserializeProfile(profileData) : null;
  if (!profile && !workspaceData) {
    return { hasProfile: false, hasWorkspace: false, data: null };
  }

  const [expSnap, incSnap, recSnap, splitSnap] = await Promise.all([
    getDocs(query(collection(db, 'users', uid, 'expenses'), limit(COLLECTION_LIMIT))).catch(
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/expenses`)
    ),
    getDocs(query(collection(db, 'users', uid, 'incomes'), limit(COLLECTION_LIMIT))).catch(
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/incomes`)
    ),
    getDocs(query(collection(db, 'users', uid, 'recurring'), limit(COLLECTION_LIMIT))).catch(
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/recurring`)
    ),
    getDocs(query(collection(db, 'users', uid, 'splits'), limit(COLLECTION_LIMIT))).catch(
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/splits`)
    ),
  ]);

  const expenses = expSnap.docs
    .map((d) => deserializeExpense(d.data() as Record<string, unknown>, d.id))
    .sort((a, b) => b.createdAt - a.createdAt);
  const incomes = incSnap.docs
    .map((d) => deserializeIncome(d.data() as Record<string, unknown>, d.id))
    .sort((a, b) => b.createdAt - a.createdAt);
  const recurring = recSnap.docs.map((d) =>
    deserializeRecurring(d.data() as Record<string, unknown>, d.id)
  );
  const splits = splitSnap.docs
    .map((d) => deserializeSplit(d.data() as Record<string, unknown>, d.id))
    .sort((a, b) => b.createdAt - a.createdAt);

  const ws = workspaceData
    ? deserializeWorkspace(workspaceData)
    : {
        currencyCode: 'INR' as CurrencyCode,
        budget: EMPTY_BUDGET,
        savingsGoal: null,
        categories: DEFAULT_CATEGORIES,
        gamification: createEmptyGamification(),
      };

  return {
    hasProfile: Boolean(profile),
    hasWorkspace: Boolean(workspaceData),
    email: typeof profileData?.email === 'string' ? profileData.email : undefined,
    data: {
      profile,
      expenses,
      incomes,
      categories: ws.categories,
      budget: ws.budget,
      savingsGoal: ws.savingsGoal,
      recurring,
      splits,
      currencyCode: ws.currencyCode,
      gamification: ws.gamification,
    },
  };
}

/**
 * Uploads the entire local workspace to Firestore (used once when migrating an existing
 * Google user's PC localStorage vault to cloud so their phone immediately gets it).
 */
export async function pushFullWorkspaceToCloud(
  uid: string,
  data: UserAccountData,
  tracker: CloudSyncTracker
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !auth.currentUser.emailVerified) {
    return;
  }

  const wsPayload = serializeWorkspaceMutable(data);
  const wsRef = doc(db, 'users', uid, 'settings', 'workspace');
  let wsExists = tracker.workspaceDocExists;

  try {
    const snap = await getDoc(wsRef);
    wsExists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/settings/workspace`);
  }

  try {
    if (wsExists) {
      await updateDoc(wsRef, {
        ...wsPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(wsRef, {
        uid,
        ...wsPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      wsExists ? OperationType.UPDATE : OperationType.CREATE,
      `users/${uid}/settings/workspace`
    );
  }

  // Batch upload all list items (chunked safely under Firestore's 500-op batch cap)
  const ops: { refPath: string[]; payload: Record<string, unknown> }[] = [];
  for (const item of data.expenses) {
    const docId = toSafeDocId(item.id);
    ops.push({
      refPath: ['users', uid, 'expenses', docId],
      payload: { uid, id: item.id.slice(0, 128), ...serializeExpenseMutable(item), updatedAt: serverTimestamp() },
    });
  }
  for (const item of data.incomes) {
    const docId = toSafeDocId(item.id);
    ops.push({
      refPath: ['users', uid, 'incomes', docId],
      payload: { uid, id: item.id.slice(0, 128), ...serializeIncomeMutable(item), updatedAt: serverTimestamp() },
    });
  }
  for (const item of data.recurring) {
    const docId = toSafeDocId(item.id);
    ops.push({
      refPath: ['users', uid, 'recurring', docId],
      payload: { uid, id: item.id.slice(0, 128), ...serializeRecurringMutable(item), updatedAt: serverTimestamp() },
    });
  }
  for (const item of data.splits) {
    const docId = toSafeDocId(item.id);
    ops.push({
      refPath: ['users', uid, 'splits', docId],
      payload: { uid, id: item.id.slice(0, 128), ...serializeSplitMutable(item), updatedAt: serverTimestamp() },
    });
  }

  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + 400);
    for (const op of slice) {
      batch.set(doc(db, op.refPath[0], op.refPath[1], op.refPath[2], op.refPath[3]), op.payload);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }

  seedCloudSyncTracker(tracker, data, true);
}

/**
 * Diff-based cloud sync: only writes/deletes documents that actually changed since the last sync.
 */
export async function syncWorkspaceDiffToCloud(
  uid: string,
  tracker: CloudSyncTracker,
  data: UserAccountData
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid || !auth.currentUser.emailVerified) {
    return;
  }

  // 1. Workspace settings doc (budget, currency, savingsGoal, categories, gamification)
  const wsMutable = serializeWorkspaceMutable(data);
  const nextWsHash = JSON.stringify(wsMutable);
  if (nextWsHash !== tracker.workspaceHash || !tracker.workspaceDocExists) {
    const wsRef = doc(db, 'users', uid, 'settings', 'workspace');
    let exists = tracker.workspaceDocExists;
    if (!exists) {
      try {
        const snap = await getDoc(wsRef);
        exists = snap.exists();
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}/settings/workspace`);
      }
    }
    try {
      if (exists) {
        await updateDoc(wsRef, {
          ...wsMutable,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(wsRef, {
          uid,
          ...wsMutable,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      tracker.workspaceDocExists = true;
      tracker.workspaceHash = nextWsHash;
    } catch (error) {
      handleFirestoreError(
        error,
        exists ? OperationType.UPDATE : OperationType.CREATE,
        `users/${uid}/settings/workspace`
      );
    }
  }

  // 2. Sync subcollections with strict diffing
  async function syncCollection<T extends { id: string }>(
    colName: 'expenses' | 'incomes' | 'recurring' | 'splits',
    items: T[],
    trackerMap: Map<string, string>,
    serializer: (item: T) => Record<string, unknown>
  ) {
    const nextMap = new Map<string, { id: string; payload: Record<string, unknown>; hash: string }>();
    for (const item of items) {
      const docId = toSafeDocId(item.id);
      const payload = serializer(item);
      const hash = JSON.stringify(payload);
      nextMap.set(docId, { id: item.id.slice(0, 128), payload, hash });
    }

    // Deletes
    for (const oldDocId of Array.from(trackerMap.keys())) {
      if (!nextMap.has(oldDocId)) {
        const path = `users/${uid}/${colName}/${oldDocId}`;
        try {
          await deleteDoc(doc(db, 'users', uid, colName, oldDocId));
          trackerMap.delete(oldDocId);
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      }
    }

    // Creates & Updates
    for (const [docId, entry] of nextMap.entries()) {
      const prevHash = trackerMap.get(docId);
      if (prevHash === entry.hash) continue;
      const path = `users/${uid}/${colName}/${docId}`;
      const docRef = doc(db, 'users', uid, colName, docId);
      try {
        if (prevHash === undefined) {
          await setDoc(docRef, {
            uid,
            id: entry.id,
            ...entry.payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(docRef, {
            ...entry.payload,
            updatedAt: serverTimestamp(),
          });
        }
        trackerMap.set(docId, entry.hash);
      } catch (error) {
        handleFirestoreError(
          error,
          prevHash === undefined ? OperationType.CREATE : OperationType.UPDATE,
          path
        );
      }
    }
  }

  await syncCollection('expenses', data.expenses, tracker.expenses, serializeExpenseMutable);
  await syncCollection('incomes', data.incomes, tracker.incomes, serializeIncomeMutable);
  await syncCollection('recurring', data.recurring, tracker.recurring, serializeRecurringMutable);
  await syncCollection('splits', data.splits, tracker.splits, serializeSplitMutable);
}

export interface CloudListenersCallbacks {
  onProfile: (profile: UserProfile) => void;
  onWorkspace: (ws: {
    currencyCode: CurrencyCode;
    budget: BudgetConfig;
    savingsGoal: SavingsGoal | null;
    categories: Category[];
    gamification: GamificationState;
  }) => void;
  onExpenses: (expenses: Expense[]) => void;
  onIncomes: (incomes: IncomeEntry[]) => void;
  onRecurring: (recurring: RecurringExpense[]) => void;
  onSplits: (splits: SplitExpense[]) => void;
  onError?: (error: unknown) => void;
}

/**
 * Subscribes to live owner-only Firestore changes so updates made on PC immediately
 * appear on Phone (and vice versa) while both devices are signed into the same Google account.
 */
export function subscribeToCloudAccount(
  uid: string,
  callbacks: CloudListenersCallbacks
): () => void {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    return () => {};
  }

  const reportError = (op: OperationType, path: string) => (error: unknown) => {
    try {
      handleFirestoreError(error, op, path);
    } catch (wrapped) {
      callbacks.onError?.(wrapped);
    }
  };

  const unsubs = [
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        const parsed = deserializeProfile(snap.data() as Record<string, unknown>);
        if (parsed) callbacks.onProfile(parsed);
      },
      reportError(OperationType.GET, `users/${uid}`)
    ),
    onSnapshot(
      doc(db, 'users', uid, 'settings', 'workspace'),
      (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        callbacks.onWorkspace(deserializeWorkspace(snap.data() as Record<string, unknown>));
      },
      reportError(OperationType.GET, `users/${uid}/settings/workspace`)
    ),
    onSnapshot(
      query(collection(db, 'users', uid, 'expenses'), limit(COLLECTION_LIMIT)),
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        const list = snap.docs
          .map((d) => deserializeExpense(d.data() as Record<string, unknown>, d.id))
          .sort((a, b) => b.createdAt - a.createdAt);
        callbacks.onExpenses(list);
      },
      reportError(OperationType.LIST, `users/${uid}/expenses`)
    ),
    onSnapshot(
      query(collection(db, 'users', uid, 'incomes'), limit(COLLECTION_LIMIT)),
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        const list = snap.docs
          .map((d) => deserializeIncome(d.data() as Record<string, unknown>, d.id))
          .sort((a, b) => b.createdAt - a.createdAt);
        callbacks.onIncomes(list);
      },
      reportError(OperationType.LIST, `users/${uid}/incomes`)
    ),
    onSnapshot(
      query(collection(db, 'users', uid, 'recurring'), limit(COLLECTION_LIMIT)),
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        const list = snap.docs.map((d) =>
          deserializeRecurring(d.data() as Record<string, unknown>, d.id)
        );
        callbacks.onRecurring(list);
      },
      reportError(OperationType.LIST, `users/${uid}/recurring`)
    ),
    onSnapshot(
      query(collection(db, 'users', uid, 'splits'), limit(COLLECTION_LIMIT)),
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        const list = snap.docs
          .map((d) => deserializeSplit(d.data() as Record<string, unknown>, d.id))
          .sort((a, b) => b.createdAt - a.createdAt);
        callbacks.onSplits(list);
      },
      reportError(OperationType.LIST, `users/${uid}/splits`)
    ),
  ];

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}
