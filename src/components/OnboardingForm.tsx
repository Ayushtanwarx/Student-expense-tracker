import { ArrowRight, GraduationCap, Phone, Sparkles, User, Wallet } from 'lucide-react';
import React, { useState } from 'react';
import { AVATAR_PRESETS, CURRENCIES } from '../constants/defaults';
import { CurrencyCode, UserProfile } from '../types/expense';

interface OnboardingFormProps {
  initialProfile?: UserProfile | null;
  initialBudget: number;
  currencyCode: CurrencyCode;
  onChangeCurrency: (code: CurrencyCode) => void;
  onSaveProfile: (
    profile: UserProfile,
    monthlyBudget: number,
    startingWalletAmount?: number
  ) => void;
}

/**
 * First-run Student Profile & Onboarding screen.
 * Captures Name, Mobile Number, College/School, Course/Grade, Monthly Budget,
 * and optional Starting Wallet Money, then redirects into the main dashboard.
 */
export const OnboardingForm: React.FC<OnboardingFormProps> = ({
  initialProfile,
  initialBudget,
  currencyCode,
  onChangeCurrency,
  onSaveProfile,
}) => {
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [mobile, setMobile] = useState(initialProfile?.mobile ?? '');
  const [institution, setInstitution] = useState(initialProfile?.institution ?? '');
  const [courseOrGrade, setCourseOrGrade] = useState(initialProfile?.courseOrGrade ?? '');
  const [monthlyBudgetStr, setMonthlyBudgetStr] = useState(String(initialBudget || 12000));
  const [walletTopUpStr, setWalletTopUpStr] = useState('');
  const [avatarId, setAvatarId] = useState(initialProfile?.avatarId ?? AVATAR_PRESETS[0].id);
  const [error, setError] = useState<string | null>(null);

  const symbol = CURRENCIES[currencyCode]?.symbol ?? '₹';

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'ST';

  const selectedAvatar =
    AVATAR_PRESETS.find((a) => a.id === avatarId) ?? AVATAR_PRESETS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanMobile = mobile.replace(/[^\d+]/g, '').trim();
    const digitCount = cleanMobile.replace(/\D/g, '').length;
    const budgetNum = Number(monthlyBudgetStr);
    const walletNum = walletTopUpStr.trim() ? Number(walletTopUpStr) : 0;

    if (cleanName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }

    if (digitCount < 10 || digitCount > 15) {
      setError('Please enter a valid mobile number (10 to 15 digits).');
      return;
    }

    if (!monthlyBudgetStr.trim() || !Number.isFinite(budgetNum) || budgetNum <= 0) {
      setError('Please enter a positive monthly budget amount (e.g., 20000).');
      return;
    }

    if (walletTopUpStr.trim() && (!Number.isFinite(walletNum) || walletNum < 0)) {
      setError('Starting wallet balance cannot be negative.');
      return;
    }

    onSaveProfile(
      {
        name: cleanName,
        mobile: cleanMobile,
        institution: institution.trim() || 'Campus Student',
        courseOrGrade: courseOrGrade.trim() || 'Full-time Student',
        avatarId,
        createdAt: initialProfile?.createdAt ?? Date.now(),
      },
      Math.round(budgetNum),
      walletNum > 0 ? Math.round(walletNum * 100) / 100 : undefined
    );
  };

  return (
    <div className="min-h-[100dvh] bg-[#F5F3FF] flex items-center justify-center p-4 sm:p-6 overflow-x-hidden">
      <div className="w-full max-w-lg rounded-[32px] bg-white border border-purple-100 shadow-2xl shadow-violet-500/10 overflow-hidden">
        {/* Vibrant Purple Gradient Hero Banner */}
        <div className="bg-gradient-to-br from-[#6D28D9] via-[#8B5CF6] to-[#A78BFA] px-6 pt-7 pb-8 text-white">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight">StudentSpend</span>
            </div>

            <select
              value={currencyCode}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              aria-label="Select currency"
              className="min-h-[36px] rounded-full bg-white/20 backdrop-blur-md border border-white/25 px-3 py-1 text-xs font-semibold text-white focus:outline-none"
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code} className="text-slate-900">
                  {c.symbol} {c.code}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <div
              className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${selectedAvatar.bg} border-2 border-white/60 shadow-lg flex items-center justify-center text-xl font-bold text-white shrink-0`}
            >
              {initials}
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-100 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Welcome to StudentSpend</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold leading-snug">
                Set up your student profile
              </h1>
              <p className="text-xs sm:text-sm text-purple-100/90 mt-0.5">
                Personalize your wallet, expense dashboard, and streaks.
              </p>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {/* Avatar Color Picker */}
          <div className="flex items-center justify-between gap-3 pb-1">
            <span className="text-xs font-semibold text-slate-500">
              Pick your avatar style
            </span>
            <div className="flex items-center gap-2">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAvatarId(preset.id)}
                  aria-label={`Select ${preset.label} avatar`}
                  className={`w-7 h-7 rounded-full bg-gradient-to-br ${preset.bg} transition-transform ${
                    avatarId === preset.id
                      ? 'ring-2 ring-offset-2 ring-violet-600 scale-110'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Name & Mobile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-name"
                  type="text"
                  maxLength={50}
                  placeholder="e.g., Aarav Sharma"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-mobile"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Mobile Number *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-mobile"
                  type="tel"
                  inputMode="tel"
                  maxLength={16}
                  placeholder="e.g., 9876543210"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>
          </div>

          {/* College / School & Course */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="profile-institution"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                College / School
              </label>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-institution"
                  type="text"
                  maxLength={70}
                  placeholder="e.g., IIT Delhi / DPS"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-course"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Course / Class
              </label>
              <input
                id="profile-course"
                type="text"
                maxLength={50}
                placeholder="e.g., B.Tech 2nd Year"
                value={courseOrGrade}
                onChange={(e) => setCourseOrGrade(e.target.value)}
                className="w-full min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          {/* Monthly Budget & Optional Starting Wallet Money */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="profile-budget"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Monthly Budget ({symbol}) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-600">
                  {symbol}
                </span>
                <input
                  id="profile-budget"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="1"
                  placeholder="20000"
                  value={monthlyBudgetStr}
                  onChange={(e) => {
                    setMonthlyBudgetStr(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50 pl-8 pr-3.5 py-2.5 text-sm font-bold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-wallet"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Add to Wallet Now ({symbol})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-emerald-600">
                  {symbol}
                </span>
                <input
                  id="profile-wallet"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min="0"
                  placeholder="Optional (e.g., 500)"
                  value={walletTopUpStr}
                  onChange={(e) => {
                    setWalletTopUpStr(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50 pl-8 pr-3.5 py-2.5 text-sm font-bold tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#8B5CF6] hover:from-[#6D28D9] hover:to-[#7C3AED] active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-violet-500/25 transition-all"
          >
            <span>Save &amp; Go to Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-center text-slate-400">
            Saved privately on your device · No login or password required
          </p>
        </form>
      </div>
    </div>
  );
};
