import { ArrowRight, CheckCircle2, Sparkles, Trash2, UserCheck, UserPlus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  isValidUserId,
  normalizeUserId,
  StoredAccountSummary,
} from '../utils/accountStorage';
import { BrandLogo } from './BrandLogo';
import { ConfirmDialog } from './ConfirmDialog';
import { ProfileAvatar } from './ProfileAvatar';

interface LoginScreenProps {
  accounts: StoredAccountSummary[];
  onContinueWithId: (rawUserId: string) => void;
  onDeleteAccount: (userId: string) => void;
}

function formatLastActive(ts: number): string {
  if (!ts) return 'Saved locally';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Active just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  accounts,
  onContinueWithId,
  onDeleteAccount,
}) => {
  const [userIdInput, setUserIdInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<StoredAccountSummary | null>(null);

  const normalizedInput = useMemo(() => normalizeUserId(userIdInput), [userIdInput]);
  const matchedAccount = useMemo(
    () => (normalizedInput ? accounts.find((a) => a.id === normalizedInput) ?? null : null),
    [accounts, normalizedInput]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidUserId(userIdInput)) {
      setError('Enter a valid User ID (2–40 letters, numbers, or mobile number).');
      return;
    }
    setError(null);
    onContinueWithId(userIdInput.trim());
  };

  return (
    <div className="min-h-[100dvh] w-full max-w-full liquid-bg-mesh flex items-center justify-center p-4 sm:p-6 overflow-x-clip touch-pan-y">
      <div className="w-full max-w-md rounded-[34px] liquid-glass-strong overflow-hidden">
        {/* Refractive Hero Header */}
        <div className="liquid-glass-hero px-6 pt-7 pb-7 text-white">
          <div className="relative z-10 flex items-center gap-2.5">
            <BrandLogo size={28} withTile />
            <span className="text-lg font-bold tracking-tight drop-shadow-sm">StudentSpend</span>
          </div>
          <div className="relative z-10 mt-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-100 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              <span>Multi-User Wallet</span>
            </div>
            <h1 className="text-2xl font-bold leading-snug">
              Enter your User ID
            </h1>
            <p className="text-xs sm:text-sm text-purple-100/95 mt-1">
              Return to your saved wallet or start a fresh workspace with a new ID.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            <div>
              <label
                htmlFor="login-user-id"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                User ID (Username or Mobile)
              </label>
              <input
                id="login-user-id"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={40}
                placeholder="e.g., ayush, rahul22, or 9876543210"
                value={userIdInput}
                onChange={(e) => {
                  setUserIdInput(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full min-h-[48px] rounded-2xl liquid-glass-input px-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            {normalizedInput.length >= 2 && (
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
                  matchedAccount
                    ? 'bg-emerald-500/12 border-emerald-300/70 text-emerald-800'
                    : 'bg-violet-500/10 border-violet-300/60 text-violet-800'
                }`}
              >
                {matchedAccount ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span className="truncate">
                      Welcome back, {matchedAccount.name} — saved data will restore
                    </span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 shrink-0 text-violet-600" />
                    <span>New ID — starts with a clean, empty workspace</span>
                  </>
                )}
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-semibold text-rose-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#8B5CF6] hover:brightness-105 active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_12px_28px_-6px_rgba(124,58,237,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] border border-white/30 transition-all"
            >
              {matchedAccount ? (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Continue as {matchedAccount.name}</span>
                </>
              ) : (
                <>
                  <span>{normalizedInput.length >= 2 ? 'Start New Wallet' : 'Continue'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {accounts.length > 0 && (
            <div className="pt-2 border-t border-white/70 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Saved on this device
                </h2>
                <span className="text-[11px] font-semibold text-slate-500">
                  Tap to switch
                </span>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center gap-2.5 rounded-2xl liquid-glass-subtle p-2.5 hover:bg-white/80 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onContinueWithId(acc.displayId || acc.id)}
                      className="flex-1 min-w-0 flex items-center gap-3 text-left"
                    >
                      <ProfileAvatar
                        name={acc.name}
                        avatarId={acc.avatarId}
                        photoUrl={acc.photoUrl}
                        className="w-10 h-10 rounded-full border border-white/90 shadow-sm shrink-0"
                        textClassName="text-xs font-bold"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {acc.name}
                        </p>
                        <p className="text-[11px] text-slate-600 truncate">
                          ID: <span className="font-semibold text-violet-700">{acc.displayId}</span> · {formatLastActive(acc.lastActiveAt)}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingAccount(acc)}
                      aria-label={`Remove saved account ${acc.displayId}`}
                      className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-500/10 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-center text-slate-500 leading-relaxed">
            Each User ID keeps its own separate wallet, expenses, budgets, and 3D badges saved privately on this device.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={!!deletingAccount}
        title="Remove Saved Account?"
        description={
          deletingAccount
            ? `Permanently delete saved data for "${deletingAccount.name}" (ID: ${deletingAccount.displayId}) from this device?`
            : ''
        }
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (deletingAccount) onDeleteAccount(deletingAccount.id);
          setDeletingAccount(null);
        }}
        onCancel={() => setDeletingAccount(null)}
      />
    </div>
  );
};
