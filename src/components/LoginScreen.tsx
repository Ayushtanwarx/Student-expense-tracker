import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  User,
} from 'firebase/auth';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { auth, googleProvider } from '../firebase';
import {
  extractDigits,
  findExistingAccount,
  generateSalt,
  getCanonicalAccountKey,
  hashPassword,
  isValidUserId,
  readAccountData,
  StoredAccountSummary,
  verifyPassword,
} from '../utils/accountStorage';
import { BrandLogo } from './BrandLogo';
import { ConfirmDialog } from './ConfirmDialog';
import { ProfileAvatar } from './ProfileAvatar';

export interface LoginAuthResult {
  accountId: string;
  displayId: string;
  isNewAccount: boolean;
  mobileHint?: string;
  googleHint?: {
    firebaseUid: string;
    email: string;
    name?: string;
    photoUrl?: string;
  };
  authCredentials?: { passwordSalt: string; passwordHash: string };
}

const GoogleMark: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.58-5.15 3.58-8.83z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.11z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4 3.11C6.22 6.87 8.87 4.76 12 4.76z"
    />
  </svg>
);

interface LoginScreenProps {
  accounts: StoredAccountSummary[];
  onAuthenticated: (result: LoginAuthResult) => void;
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
  onAuthenticated,
  onDeleteAccount,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<StoredAccountSummary | null>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const isInIframe = useMemo(() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  const trimmedId = identifier.trim();
  const matchedAccount = useMemo(
    () => (trimmedId.length >= 2 ? findExistingAccount(trimmedId, accounts) : null),
    [accounts, trimmedId]
  );

  const hasPassword = Boolean(matchedAccount?.passwordHash && matchedAccount?.passwordSalt);
  const needsNewPassword = !matchedAccount || !hasPassword;

  const completeGoogleUserLogin = useCallback(
    (user: User) => {
      const email = (user.email || '').trim().toLowerCase();
      const googleAccountId = `google_${user.uid.toLowerCase()}`;

      // Match existing account by google_<uid> OR email so returning Google users always restore saved data
      const existing =
        findExistingAccount(googleAccountId, accounts) ||
        (email ? findExistingAccount(email, accounts) : null);
      const existingData = existing ? readAccountData(existing.id) : null;
      const safePhoto =
        user.photoURL && /^https:\/\//.test(user.photoURL) ? user.photoURL : undefined;

      if (existing && existingData?.profile) {
        onAuthenticated({
          accountId: existing.id,
          displayId: email || existing.displayId || existing.id,
          isNewAccount: false,
          mobileHint: existingData.profile.mobile,
          googleHint: {
            firebaseUid: user.uid,
            email,
            name: user.displayName || existingData.profile.name,
            photoUrl: safePhoto || existingData.profile.photoUrl,
          },
        });
      } else {
        onAuthenticated({
          accountId: existing?.id || googleAccountId,
          displayId: email || user.displayName || googleAccountId,
          isNewAccount: true,
          googleHint: {
            firebaseUid: user.uid,
            email,
            name: user.displayName || undefined,
            photoUrl: safePhoto,
          },
        });
      }
    },
    [accounts, onAuthenticated]
  );

  const handleGoogleError = useCallback(
    (err: unknown) => {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      setUnauthorizedHost(null);
      setCopiedHost(false);
      setShowRedirectFallback(false);

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setGoogleError(null);
        return;
      }

      console.error('StudentSpend Google Sign-In error:', code, err);

      if (code === 'auth/unauthorized-domain') {
        setUnauthorizedHost(host || 'this domain');
        setGoogleError(
          `This domain (${host || 'current site'}) is not authorized for Google Sign-In in Firebase yet. Add it in Firebase Console → Authentication → Settings → Authorized domains, or sign in with your mobile number & password below.`
        );
      } else if (code === 'auth/popup-blocked') {
        setShowRedirectFallback(!isInIframe);
        setGoogleError(
          isInIframe
            ? 'Pop-up was blocked by your browser. Allow pop-ups for this site and try again.'
            : 'Pop-up was blocked on your browser. Allow pop-ups or tap "Try redirect sign-in" below.'
        );
      } else if (code === 'auth/operation-not-supported-in-this-environment') {
        setShowRedirectFallback(!isInIframe);
        setGoogleError(
          'This browser blocked the Google pop-up. Open the link in Safari or Chrome, or try redirect sign-in below.'
        );
      } else if (code === 'auth/web-storage-unsupported') {
        setGoogleError(
          'Browser storage or cookies are blocked (such as in strict Private mode). Allow cookies/storage and try again.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setGoogleError(
          'Google Sign-In is not enabled in Firebase Authentication yet. Enable Google under Sign-in method in Firebase Console.'
        );
      } else if (code === 'auth/network-request-failed') {
        setGoogleError(
          'Could not reach Google Sign-In. Check your internet connection or disable any VPN/ad-blocker and try again.'
        );
      } else if (code === 'auth/user-disabled') {
        setGoogleError('This Google account has been disabled.');
      } else if (code === 'auth/account-exists-with-different-credential') {
        setGoogleError('An account already exists with this email using a different sign-in method.');
      } else if (code === 'auth/internal-error') {
        setShowRedirectFallback(!isInIframe);
        setGoogleError(
          `Google Sign-In hit a browser error (${code}). Try opening in Safari/Chrome or use redirect sign-in below.`
        );
      } else {
        setGoogleError(
          `Google Sign-In failed${code ? ` (${code})` : ''}. Please try again or use mobile number & password below.`
        );
      }
    },
    [isInIframe]
  );

  // Pick up redirect result when returning from mobile redirect sign-in outside iframes
  useEffect(() => {
    if (isInIframe) return;
    let active = true;
    getRedirectResult(auth)
      .then((cred) => {
        if (!active || !cred?.user) return;
        completeGoogleUserLogin(cred.user);
      })
      .catch((err) => {
        if (!active) return;
        handleGoogleError(err);
      });
    return () => {
      active = false;
    };
  }, [isInIframe, completeGoogleUserLogin, handleGoogleError]);

  const handleGoogleSignIn = async () => {
    if (googleLoading || submitting) return;
    setGoogleLoading(true);
    setGoogleError(null);
    setError(null);
    setUnauthorizedHost(null);
    setShowRedirectFallback(false);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      completeGoogleUserLogin(cred.user);
    } catch (err) {
      handleGoogleError(err);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleRedirectSignIn = async () => {
    if (googleLoading || submitting || isInIframe) return;
    setGoogleLoading(true);
    setGoogleError(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      handleGoogleError(err);
      setGoogleLoading(false);
    }
  };

  const handleCopyHost = async () => {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // Ignore clipboard failures on older browsers
    }
  };

  const handleSelectSavedAccount = (acc: StoredAccountSummary) => {
    if (acc.authProvider === 'google') {
      void handleGoogleSignIn();
      return;
    }
    setIdentifier(acc.mobile || acc.displayId || acc.id);
    setPassword('');
    setConfirmPassword('');
    setError(null);
    setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 60);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!isValidUserId(trimmedId)) {
      setError('Enter a valid mobile number (10 digits) or User ID.');
      return;
    }

    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Re-run lookup including raw localStorage vault scan so previous saved data is never missed
      const existing = findExistingAccount(trimmedId, accounts);

      if (existing) {
        if (existing.passwordHash && existing.passwordSalt) {
          const valid = await verifyPassword(password, existing);
          if (!valid) {
            setError('Incorrect password for this mobile number. Please try again.');
            setSubmitting(false);
            return;
          }
          onAuthenticated({
            accountId: existing.id,
            displayId: existing.mobile || existing.displayId || existing.id,
            isNewAccount: false,
            mobileHint: existing.mobile,
          });
        } else {
          // Existing account from before passwords were added — set password & keep ALL previous data
          if (confirmPassword !== password) {
            setError('Passwords do not match. Confirm your new password to unlock your saved data.');
            setSubmitting(false);
            return;
          }
          const salt = generateSalt();
          const hash = await hashPassword(password, salt);
          onAuthenticated({
            accountId: existing.id,
            displayId: existing.mobile || existing.displayId || existing.id,
            isNewAccount: false,
            mobileHint: existing.mobile,
            authCredentials: { passwordSalt: salt, passwordHash: hash },
          });
        }
      } else {
        // Truly new mobile number / ID — create password & start fresh empty workspace
        if (confirmPassword !== password) {
          setError('Passwords do not match. Please re-enter the same password.');
          setSubmitting(false);
          return;
        }
        const salt = generateSalt();
        const hash = await hashPassword(password, salt);
        const canonicalId = getCanonicalAccountKey(trimmedId);
        const digits = extractDigits(trimmedId);
        const isPhoneLike = trimmedId.replace(/[a-zA-Z]/g, '') === trimmedId && digits.length >= 10;

        onAuthenticated({
          accountId: canonicalId,
          displayId: trimmedId,
          isNewAccount: true,
          mobileHint: isPhoneLike ? trimmedId : undefined,
          authCredentials: { passwordSalt: salt, passwordHash: hash },
        });
      }
    } finally {
      setSubmitting(false);
    }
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
              <span>Secure Multi-User Wallet</span>
            </div>
            <h1 className="text-2xl font-bold leading-snug">
              Sign in with number &amp; password
            </h1>
            <p className="text-xs sm:text-sm text-purple-100/95 mt-1">
              Same number &amp; password restores all your previous saved data. A new number starts fresh.
            </p>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Primary Google Sign-In Button */}
          <button
            type="button"
            disabled={googleLoading || submitting}
            onClick={handleGoogleSignIn}
            className="w-full min-h-[50px] rounded-2xl bg-white/95 hover:bg-white active:scale-[0.99] disabled:opacity-70 text-slate-900 text-sm font-bold flex items-center justify-center gap-3 border border-slate-200/90 shadow-[0_6px_18px_-6px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,1)] transition-all"
          >
            <GoogleMark />
            <span>{googleLoading ? 'Connecting to Google…' : 'Continue with Google'}</span>
          </button>

          {googleError && (
            <div
              role="alert"
              className="rounded-2xl bg-rose-50/90 border border-rose-200/90 px-3.5 py-2.5 space-y-2"
            >
              <p className="text-xs font-semibold text-rose-700 leading-relaxed break-words">
                {googleError}
              </p>
              {(unauthorizedHost || showRedirectFallback) && (
                <div className="flex flex-wrap gap-2">
                  {unauthorizedHost && (
                    <button
                      type="button"
                      onClick={handleCopyHost}
                      className="min-h-[32px] px-2.5 py-1 rounded-xl bg-white border border-rose-200 text-[11px] font-bold text-rose-700 inline-flex items-center gap-1.5 hover:bg-rose-50 transition-colors"
                    >
                      {copiedHost ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied domain</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy {unauthorizedHost}</span>
                        </>
                      )}
                    </button>
                  )}
                  {showRedirectFallback && (
                    <button
                      type="button"
                      onClick={handleGoogleRedirectSignIn}
                      disabled={googleLoading}
                      className="min-h-[32px] px-3 py-1 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold transition-colors disabled:opacity-60"
                    >
                      Try redirect sign-in
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-300/60" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              or mobile number &amp; password
            </span>
            <div className="h-px flex-1 bg-slate-300/60" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Mobile Number or User ID
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={40}
                  placeholder="e.g., 9876543210 or username"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full min-h-[48px] rounded-2xl liquid-glass-input pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            {trimmedId.length >= 2 && (
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
                  matchedAccount
                    ? hasPassword
                      ? 'bg-emerald-500/12 border-emerald-300/70 text-emerald-800'
                      : 'bg-amber-500/14 border-amber-300/80 text-amber-900'
                    : 'bg-violet-500/10 border-violet-300/60 text-violet-800'
                }`}
              >
                {matchedAccount ? (
                  hasPassword ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span className="truncate">
                        Found {matchedAccount.name} — previous saved data will restore
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4 shrink-0 text-amber-600" />
                      <span className="truncate">
                        Found {matchedAccount.name} — set a password to unlock saved data
                      </span>
                    </>
                  )
                ) : (
                  <>
                    <UserPlus className="w-4 h-4 shrink-0 text-violet-600" />
                    <span>New number / ID — create a password to start fresh</span>
                  </>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                {matchedAccount && !hasPassword
                  ? 'Create Password for Existing Account'
                  : matchedAccount
                  ? 'Password'
                  : 'Create Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                <input
                  ref={passwordInputRef}
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={matchedAccount && hasPassword ? 'current-password' : 'new-password'}
                  maxLength={64}
                  placeholder={matchedAccount && hasPassword ? 'Enter your password' : 'At least 4 characters'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full min-h-[48px] rounded-2xl liquid-glass-input pl-10 pr-11 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-white/60"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsNewPassword && trimmedId.length >= 2 && (
              <div>
                <label
                  htmlFor="login-confirm-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input
                    id="login-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    maxLength={64}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    className="w-full min-h-[48px] rounded-2xl liquid-glass-input pl-10 pr-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-semibold text-rose-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[50px] rounded-2xl bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#8B5CF6] hover:brightness-105 active:scale-[0.99] disabled:opacity-70 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_12px_28px_-6px_rgba(124,58,237,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] border border-white/30 transition-all"
            >
              {matchedAccount && hasPassword ? (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>{submitting ? 'Verifying…' : `Log In & Restore ${matchedAccount.name}`}</span>
                </>
              ) : matchedAccount ? (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{submitting ? 'Saving…' : 'Set Password & Open Saved Data'}</span>
                </>
              ) : (
                <>
                  <span>{submitting ? 'Creating…' : trimmedId.length >= 2 ? 'Create New Account' : 'Continue'}</span>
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
                  Tap to fill ID
                </span>
              </div>

              <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
                {accounts.map((acc) => {
                  const secured = Boolean(acc.passwordHash && acc.passwordSalt);
                  return (
                    <div
                      key={acc.id}
                      className="flex items-center gap-2.5 rounded-2xl liquid-glass-subtle p-2.5 hover:bg-white/80 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectSavedAccount(acc)}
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
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {acc.name}
                            </p>
                            {acc.authProvider === 'google' ? (
                              <span className="px-1.5 py-0.5 rounded-full bg-white border border-slate-200 text-[9px] font-bold text-slate-600 shrink-0">
                                Google
                              </span>
                            ) : secured ? (
                              <Lock className="w-3 h-3 text-emerald-600 shrink-0" />
                            ) : null}
                          </div>
                          <p className="text-[11px] text-slate-600 truncate">
                            {acc.authProvider === 'google'
                              ? acc.email || acc.displayId
                              : acc.mobile || acc.displayId}{' '}
                            · {formatLastActive(acc.lastActiveAt)}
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
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-[11px] text-center text-slate-500 leading-relaxed">
            Accounts and passwords are stored locally on this device. Logging in with your same number and password always restores your saved history.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={!!deletingAccount}
        title="Remove Saved Account?"
        description={
          deletingAccount
            ? `Permanently delete saved data for "${deletingAccount.name}" (${deletingAccount.mobile || deletingAccount.displayId}) from this device?`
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
