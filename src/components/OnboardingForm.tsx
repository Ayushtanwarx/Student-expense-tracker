import { ArrowRight, Camera, GraduationCap, Phone, Sparkles, User } from 'lucide-react';
import React, { useState } from 'react';
import { AVATAR_PRESETS, CURRENCIES } from '../constants/defaults';
import { CurrencyCode, UserProfile } from '../types/expense';
import { BrandLogo } from './BrandLogo';
import { ProfileAvatar, ProfilePhotoModal } from './ProfileAvatar';

interface OnboardingFormProps {
  userId?: string;
  initialMobile?: string;
  initialName?: string;
  initialPhotoUrl?: string;
  initialEmail?: string;
  initialProfile?: UserProfile | null;
  initialBudget: number;
  currencyCode: CurrencyCode;
  onChangeCurrency: (code: CurrencyCode) => void;
  onSwitchAccount?: () => void;
  onSaveProfile: (
    profile: UserProfile,
    monthlyBudget: number,
    startingWalletAmount?: number
  ) => void;
}

/**
 * First-run Student Profile & Onboarding screen with iOS Liquid Glass styling.
 */
export const OnboardingForm: React.FC<OnboardingFormProps> = ({
  userId,
  initialMobile,
  initialName,
  initialPhotoUrl,
  initialEmail,
  initialProfile,
  initialBudget,
  currencyCode,
  onChangeCurrency,
  onSwitchAccount,
  onSaveProfile,
}) => {
  const [name, setName] = useState(initialProfile?.name ?? initialName ?? '');
  const [mobile, setMobile] = useState(initialProfile?.mobile ?? initialMobile ?? '');
  const [institution, setInstitution] = useState(initialProfile?.institution ?? '');
  const [courseOrGrade, setCourseOrGrade] = useState(initialProfile?.courseOrGrade ?? '');
  const [monthlyBudgetStr, setMonthlyBudgetStr] = useState(String(initialBudget || 12000));
  const [walletTopUpStr, setWalletTopUpStr] = useState('');
  const [avatarId, setAvatarId] = useState(initialProfile?.avatarId ?? AVATAR_PRESETS[0].id);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(initialProfile?.photoUrl ?? initialPhotoUrl);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const symbol = CURRENCIES[currencyCode]?.symbol ?? '₹';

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
        photoUrl,
        createdAt: initialProfile?.createdAt ?? Date.now(),
      },
      Math.round(budgetNum),
      walletNum > 0 ? Math.round(walletNum * 100) / 100 : undefined
    );
  };

  return (
    <div className="min-h-[100dvh] w-full max-w-full liquid-bg-mesh flex items-center justify-center p-4 sm:p-6 overflow-x-clip touch-pan-y">
      <div className="w-full max-w-lg rounded-[34px] liquid-glass-strong overflow-hidden">
        {/* Refractive Liquid Glass Hero Banner */}
        <div className="liquid-glass-hero px-6 pt-7 pb-8 text-white">
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <BrandLogo size={28} withTile />
              <span className="text-lg font-bold tracking-tight drop-shadow-sm">StudentSpend</span>
            </div>

            <select
              value={currencyCode}
              onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
              aria-label="Select currency"
              className="min-h-[36px] rounded-full bg-white/22 backdrop-blur-xl border border-white/40 px-3 py-1 text-xs font-semibold text-white shadow-inner focus:outline-none"
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code} className="text-slate-900">
                  {c.symbol} {c.code}
                </option>
              ))}
            </select>
          </div>

          <div className="relative z-10 mt-6 flex items-center gap-4">
            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              aria-label={photoUrl ? 'Edit profile photo' : 'Add profile photo'}
              className="relative group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white shrink-0"
            >
              <ProfileAvatar
                name={name}
                avatarId={avatarId}
                photoUrl={photoUrl}
                className="w-16 h-16 rounded-2xl border-2 border-white/85 shadow-lg"
                textClassName="text-xl font-bold"
              />
              <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-white text-violet-700 border border-violet-100 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <Camera className="w-3.5 h-3.5" />
              </span>
            </button>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-100 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                <span>Welcome to StudentSpend</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold leading-snug">
                Set up your student profile
              </h1>
              <p className="text-xs sm:text-sm text-purple-100/95 mt-0.5">
                Personalize your wallet, profile photo, and streaks.
              </p>
              {userId && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/20 border border-white/35 text-[11px] font-bold text-white">
                    {initialEmail ? initialEmail : `ID: ${userId}`}
                  </span>
                  {onSwitchAccount && (
                    <button
                      type="button"
                      onClick={onSwitchAccount}
                      className="text-[11px] font-semibold text-purple-100 underline underline-offset-2 hover:text-white"
                    >
                      Change Account
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {/* Avatar Color Picker + Photo Upload Trigger */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-1">
            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-glass-pill text-xs font-bold text-violet-700 hover:bg-white/85 transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              {photoUrl ? 'Change Photo' : 'Add Photo'}
            </button>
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
                      : 'opacity-80 hover:opacity-100'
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
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Full Name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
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
                  className="w-full min-h-[46px] rounded-2xl liquid-glass-input pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-mobile"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Mobile Number *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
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
                  className="w-full min-h-[46px] rounded-2xl liquid-glass-input pl-10 pr-3.5 py-2.5 text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>
          </div>

          {/* College / School & Course */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="profile-institution"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                College / School
              </label>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                <input
                  id="profile-institution"
                  type="text"
                  maxLength={70}
                  placeholder="e.g., IIT Delhi / DPS"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full min-h-[46px] rounded-2xl liquid-glass-input pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-course"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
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
                className="w-full min-h-[46px] rounded-2xl liquid-glass-input px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          {/* Monthly Budget & Optional Starting Wallet Money */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="profile-budget"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Monthly Budget ({symbol}) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-violet-600 z-10">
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
                  className="w-full min-h-[46px] rounded-2xl liquid-glass-input pl-8 pr-3.5 py-2.5 text-sm font-bold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-wallet"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Add to Wallet Now ({symbol})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-emerald-600 z-10">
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
                  className="w-full min-h-[46px] rounded-2xl liquid-glass-input pl-8 pr-3.5 py-2.5 text-sm font-bold tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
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
            className="w-full min-h-[52px] rounded-2xl bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#8B5CF6] hover:brightness-105 active:scale-[0.99] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_12px_28px_-6px_rgba(124,58,237,0.45),inset_0_1px_1px_rgba(255,255,255,0.45)] border border-white/30 transition-all"
          >
            <span>Save &amp; Go to Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-center text-slate-500">
            Saved privately on your device · Includes a free 3D Welcome Badge
          </p>
        </form>
      </div>

      <ProfilePhotoModal
        open={photoModalOpen}
        name={name}
        avatarId={avatarId}
        photoUrl={photoUrl}
        onSelectPhoto={setPhotoUrl}
        onClose={() => setPhotoModalOpen(false)}
      />
    </div>
  );
};
