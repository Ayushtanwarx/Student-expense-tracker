import { CheckCircle2, Eye, EyeOff, Lock, Users, XCircle } from 'lucide-react';
import React, { useState } from 'react';
import { CurrencyCode, SplitRequest } from '../types/expense';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import { ProfileAvatar } from './ProfileAvatar';

interface SplitAlertsSectionProps {
  incomingRequests: SplitRequest[];
  senderUpdates: SplitRequest[];
  currencyCode: CurrencyCode;
  hasPassword: boolean;
  onVerifyPassword: (password: string) => Promise<boolean>;
  onAcceptRequest: (req: SplitRequest) => void;
  onDeclineRequest: (req: SplitRequest) => void;
  onDismissSenderUpdate: (req: SplitRequest) => void;
  onCancelDeclinedSplit: (req: SplitRequest) => void;
}

export const SplitAlertsSection: React.FC<SplitAlertsSectionProps> = ({
  incomingRequests,
  senderUpdates,
  currencyCode,
  hasPassword,
  onVerifyPassword,
  onAcceptRequest,
  onDeclineRequest,
  onDismissSenderUpdate,
  onCancelDeclinedSplit,
}) => {
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [visiblePw, setVisiblePw] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  if (incomingRequests.length === 0 && senderUpdates.length === 0) {
    return null;
  }

  const handleAccept = async (req: SplitRequest) => {
    if (busyId) return;
    if (hasPassword) {
      const pw = passwords[req.id] || '';
      if (pw.length < 4) {
        setErrors((prev) => ({
          ...prev,
          [req.id]: 'Enter your password to accept and deduct this share.',
        }));
        return;
      }
      setBusyId(req.id);
      try {
        const ok = await onVerifyPassword(pw);
        if (!ok) {
          setErrors((prev) => ({
            ...prev,
            [req.id]: 'Incorrect password. No money was deducted.',
          }));
          setBusyId(null);
          return;
        }
      } finally {
        setBusyId(null);
      }
    }
    setErrors((prev) => ({ ...prev, [req.id]: '' }));
    onAcceptRequest(req);
  };

  return (
    <div className="space-y-3">
      {/* Incoming Split Requests awaiting Accept / Decline */}
      {incomingRequests.map((req) => {
        const err = errors[req.id];
        const showPw = Boolean(visiblePw[req.id]);
        const isBusy = busyId === req.id;

        return (
          <div
            key={req.id}
            className="rounded-2xl border border-violet-300/80 bg-violet-50/90 p-4 space-y-3 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <ProfileAvatar
                name={req.senderName}
                avatarId={req.senderAvatarId}
                photoUrl={req.senderPhotoUrl}
                className="w-10 h-10 rounded-full border border-white shadow-sm shrink-0"
                textClassName="text-xs font-bold"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-violet-700">
                  <Users className="w-3.5 h-3.5" />
                  <span>Split Request</span>
                </div>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {req.senderName} wants to split &ldquo;{req.title}&rdquo;
                </p>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  Your share:{' '}
                  <span className="font-bold text-violet-800">
                    {formatCurrency(req.shareAmount, currencyCode)}
                  </span>{' '}
                  of {formatCurrency(req.totalAmount, currencyCode)} · {formatShortDate(req.date)}
                </p>
              </div>
            </div>

            {hasPassword && (
              <div className="space-y-1">
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-violet-600 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password to accept"
                    value={passwords[req.id] || ''}
                    onChange={(e) => {
                      setPasswords((prev) => ({ ...prev, [req.id]: e.target.value }));
                      if (err) setErrors((prev) => ({ ...prev, [req.id]: '' }));
                    }}
                    className="w-full min-h-[40px] rounded-xl bg-white/90 border border-violet-200 pl-8 pr-9 py-1.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setVisiblePw((prev) => ({ ...prev, [req.id]: !prev[req.id] }))
                    }
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-violet-100/70"
                  >
                    {showPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {err && (
                  <p role="alert" className="text-[11px] font-semibold text-rose-600">
                    {err}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onDeclineRequest(req)}
                className="flex-1 min-h-[40px] rounded-xl border border-rose-300 bg-white/80 hover:bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
              >
                <XCircle className="w-4 h-4" />
                Decline
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleAccept(req)}
                className="flex-[1.4] min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isBusy ? 'Checking…' : `Accept & Pay ${formatCurrency(req.shareAmount, currencyCode)}`}
              </button>
            </div>
          </div>
        );
      })}

      {/* Sender Notifications (Friend Accepted or Declined) */}
      {senderUpdates.map((req) => {
        const accepted = req.status === 'accepted';
        return (
          <div
            key={`upd-${req.id}`}
            className={`rounded-2xl border p-4 space-y-2.5 ${
              accepted
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-rose-50 border-rose-200 text-rose-950'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {accepted ? (
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 mt-0.5 text-rose-600 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">
                  {accepted
                    ? `${req.recipientName} accepted your split!`
                    : `${req.recipientName} declined your split`}
                </p>
                <p className="text-xs mt-0.5 opacity-90">
                  {accepted
                    ? `"${req.title}" — ${formatCurrency(req.shareAmount, currencyCode)} was deducted from ${req.recipientName}'s wallet.`
                    : `"${req.title}" — No money was deducted from ${req.recipientName}'s wallet and the split was not applied.`}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              {!accepted && (
                <button
                  type="button"
                  onClick={() => onCancelDeclinedSplit(req)}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-rose-300 bg-white/80 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                >
                  Remove Split
                </button>
              )}
              <button
                type="button"
                onClick={() => onDismissSenderUpdate(req)}
                className={`min-h-[34px] px-3 py-1 rounded-xl text-white text-xs font-bold ${
                  accepted
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-slate-700 hover:bg-slate-800'
                }`}
              >
                {accepted ? 'Dismiss' : 'Got it'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
