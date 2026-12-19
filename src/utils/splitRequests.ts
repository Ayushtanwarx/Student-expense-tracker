import { Expense, SplitRequest } from '../types/expense';
import { readAccountData, saveAccountData } from './accountStorage';

export const SPLIT_REQUESTS_KEY = 'studentspend_split_requests';

export function readSplitRequests(): SplitRequest[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SPLIT_REQUESTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SplitRequest[]) : [];
  } catch {
    return [];
  }
}

export function writeSplitRequests(list: SplitRequest[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPLIT_REQUESTS_KEY, JSON.stringify(list));
  } catch (error) {
    console.warn('StudentSpend: Failed to save split requests.', error);
  }
}

export function addSplitRequests(newRequests: SplitRequest[]): SplitRequest[] {
  const next = [...newRequests, ...readSplitRequests()];
  writeSplitRequests(next);
  return next;
}

export function updateSplitRequest(
  requestId: string,
  patch: Partial<SplitRequest>
): { updated: SplitRequest | null; list: SplitRequest[] } {
  const current = readSplitRequests();
  let updated: SplitRequest | null = null;
  const next = current.map((req) => {
    if (req.id !== requestId) return req;
    updated = { ...req, ...patch };
    return updated;
  });
  writeSplitRequests(next);
  return { updated, list: next };
}

export function removeSplitRequestsBySplitId(splitId: string): SplitRequest[] {
  const next = readSplitRequests().filter((req) => req.splitId !== splitId);
  writeSplitRequests(next);
  return next;
}

export function getIncomingPendingRequests(
  list: SplitRequest[],
  accountId: string | null
): SplitRequest[] {
  if (!accountId) return [];
  return list
    .filter((r) => r.recipientAccountId === accountId && r.status === 'pending')
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function getSenderSplitUpdates(
  list: SplitRequest[],
  accountId: string | null
): SplitRequest[] {
  if (!accountId) return [];
  return list
    .filter(
      (r) =>
        r.senderAccountId === accountId &&
        (r.status === 'accepted' || r.status === 'declined') &&
        !r.senderNotified
    )
    .sort((a, b) => (b.respondedAt || b.createdAt) - (a.respondedAt || a.createdAt));
}

/**
 * Updates the sender's saved SplitExpense participant status directly in localStorage
 * so whether the sender is online now or logs in later, the exact Accepted/Declined status shows.
 */
export function syncStatusToSenderVault(req: SplitRequest): void {
  const senderData = readAccountData(req.senderAccountId);
  if (!senderData) return;

  const nextSplits = senderData.splits.map((s) => {
    if (s.id !== req.splitId) return s;
    return {
      ...s,
      participants: s.participants.map((p) => {
        const match =
          (p.accountId && p.accountId === req.recipientAccountId) ||
          p.name === req.recipientName;
        if (!match) return p;
        return {
          ...p,
          status: req.status,
          settled: req.status === 'accepted',
        };
      }),
    };
  });

  saveAccountData(req.senderAccountId, {
    ...senderData,
    splits: nextSplits,
  });
}

/**
 * Creates the Expense deduction record for a friend who accepts a split request.
 */
export function buildFriendDeductionExpense(req: SplitRequest): Expense {
  const now = Date.now();
  return {
    id: `exp-split-${now}-${Math.random().toString(36).slice(2, 6)}`,
    amount: req.shareAmount,
    categoryId: req.categoryId || 'other',
    date: req.date,
    note: `${req.title} (split with ${req.senderName})`,
    paymentMethod: req.paymentMethod,
    createdAt: now,
  };
}
