import {
  Camera,
  Check,
  Download,
  Lock,
  LogOut,
  Plus,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import {
  AVATAR_PRESETS,
  CURRENCIES,
  CUSTOM_COLOR_SWATCHES,
  CUSTOM_ICON_OPTIONS,
} from '../constants/defaults';
import { Category, CategoryIconKey, CurrencyCode, Expense, UserProfile } from '../types/expense';
import { CategoryIcon } from '../utils/categoryIcons';
import { exportExpensesToCSV, parseExpensesCSV } from '../utils/formatters';
import { ProfileAvatar, ProfilePhotoModal } from './ProfileAvatar';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPageProps {
  userId: string;
  hasPassword: boolean;
  profile: UserProfile;
  currencyCode: CurrencyCode;
  categories: Category[];
  expenses: Expense[];
  onUpdateProfile: (next: UserProfile) => void;
  onSetPassword: (newPassword: string) => Promise<void>;
  onChangeCurrency: (code: CurrencyCode) => void;
  onAddCategory: (category: Omit<Category, 'id' | 'isCustom'>) => void;
  onDeleteCategory: (id: string) => void;
  onImportExpenses: (expenses: Expense[]) => void;
  onRequestLogout: () => void;
  onRequestResetAll: () => void;
  onNotify: (text: string, type?: 'success' | 'info' | 'error') => void;
}

/**
 * Settings screen (Light theme only):
 * - Student Profile editor
 * - Currency selector
 * - Custom Category creator & manager
 * - CSV Export/Import, Reset All Data, and PWA Install
 */
export const SettingsPage: React.FC<SettingsPageProps> = ({
  userId,
  hasPassword,
  profile,
  currencyCode,
  categories,
  expenses,
  onUpdateProfile,
  onSetPassword,
  onChangeCurrency,
  onAddCategory,
  onDeleteCategory,
  onImportExpenses,
  onRequestLogout,
  onRequestResetAll,
  onNotify,
}) => {
  const [name, setName] = useState(profile.name);
  const [mobile, setMobile] = useState(profile.mobile);
  const [institution, setInstitution] = useState(profile.institution);
  const [courseOrGrade, setCourseOrGrade] = useState(profile.courseOrGrade);
  const [avatarId, setAvatarId] = useState(profile.avatarId);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(profile.photoUrl);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [passwordFormOpen, setPasswordFormOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState<CategoryIconKey>('coffee');
  const [catColor, setCatColor] = useState(CUSTOM_COLOR_SWATCHES[0]);
  const [importSummary, setImportSummary] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const customCategories = categories.filter((c) => c.isCustom);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const digits = mobile.replace(/\D/g, '').length;
    if (cleanName.length < 2) {
      onNotify('Name must be at least 2 characters.', 'error');
      return;
    }
    if (digits < 10 || digits > 15) {
      onNotify('Please enter a valid 10–15 digit mobile number.', 'error');
      return;
    }
    onUpdateProfile({
      ...profile,
      name: cleanName,
      mobile: mobile.trim(),
      institution: institution.trim() || 'Campus Student',
      courseOrGrade: courseOrGrade.trim() || 'Full-time Student',
      avatarId,
      photoUrl,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 1800);
    onNotify('Profile updated.');
  };

  const handlePhotoUpdated = (nextPhoto: string | undefined) => {
    setPhotoUrl(nextPhoto);
    onUpdateProfile({
      ...profile,
      name: name.trim() || profile.name,
      mobile: mobile.trim() || profile.mobile,
      institution: institution.trim() || profile.institution,
      courseOrGrade: courseOrGrade.trim() || profile.courseOrGrade,
      avatarId,
      photoUrl: nextPhoto,
    });
    onNotify(nextPhoto ? 'Profile photo updated!' : 'Profile photo removed.', 'info');
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catName.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      onNotify(`Category "${trimmed}" already exists.`, 'error');
      return;
    }
    onAddCategory({
      name: trimmed,
      icon: catIcon,
      color: catColor,
    });
    setCatName('');
    onNotify(`Added category "${trimmed}".`, 'success');
  };

  const handleExportCSV = () => {
    if (expenses.length === 0) {
      onNotify('There are no transactions to export yet.', 'info');
      return;
    }
    const csv = exportExpensesToCSV(expenses, categories);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `studentspend-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(`Exported ${expenses.length} expenses to CSV.`, 'success');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseExpensesCSV(text, categories);
      if (result.error) {
        setImportSummary(result.error);
        onNotify(result.error, 'error');
      } else if (result.imported.length === 0) {
        const msg = 'No valid expense rows found. Expected columns: Date, Category, Amount, Payment Method, Note.';
        setImportSummary(msg);
        onNotify(msg, 'error');
      } else {
        onImportExpenses(result.imported);
        const msg = `Imported ${result.imported.length} expense(s)${
          result.skippedCount > 0 ? ` (${result.skippedCount} invalid rows skipped)` : ''
        }.`;
        setImportSummary(msg);
        onNotify(msg, 'success');
      }
    } catch {
      onNotify('Could not read the selected file.', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Account & Session (Log Out / Switch User + Password) */}
      <div className="rounded-3xl liquid-glass p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <ProfileAvatar
              name={profile.name}
              avatarId={profile.avatarId}
              photoUrl={profile.photoUrl}
              className="w-11 h-11 rounded-2xl border border-white/90 shadow-sm shrink-0"
              textClassName="text-sm font-bold"
            />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {profile.name}
              </h3>
              <p className="text-xs text-slate-600 truncate">
                Signed in as:{' '}
                <span className="font-bold text-violet-700">{userId}</span>
                {' · '}
                <span className={hasPassword ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                  {hasPassword ? 'Password set' : 'No password yet'}
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPasswordFormOpen((prev) => !prev)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl liquid-glass-pill hover:bg-white/90 text-xs font-bold text-slate-700 transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-violet-600" />
              {hasPassword ? 'Change Password' : 'Set Password'}
            </button>
            <button
              type="button"
              onClick={onRequestLogout}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl liquid-glass-pill hover:bg-white/90 border border-violet-200/80 text-xs sm:text-sm font-bold text-violet-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Log Out
            </button>
          </div>
        </div>

        {passwordFormOpen && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (newPassword.length < 4) {
                onNotify('Password must be at least 4 characters.', 'error');
                return;
              }
              if (newPassword !== confirmNewPassword) {
                onNotify('Passwords do not match.', 'error');
                return;
              }
              setSavingPassword(true);
              try {
                await onSetPassword(newPassword);
                setNewPassword('');
                setConfirmNewPassword('');
                setPasswordFormOpen(false);
              } finally {
                setSavingPassword(false);
              }
            }}
            className="pt-3 border-t border-white/60 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                New Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                minLength={4}
                maxLength={64}
                placeholder="At least 4 chars"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full min-h-[42px] rounded-2xl liquid-glass-input px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                autoComplete="new-password"
                minLength={4}
                maxLength={64}
                placeholder="Re-enter password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full min-h-[42px] rounded-2xl liquid-glass-input px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <button
              type="submit"
              disabled={savingPassword}
              className="min-h-[42px] px-4 py-2 rounded-2xl bg-violet-600 hover:bg-violet-700 disabled:opacity-70 text-white text-xs sm:text-sm font-bold transition-colors"
            >
              {savingPassword ? 'Saving…' : 'Save Password'}
            </button>
          </form>
        )}
      </div>

      {/* Student Profile Details */}
      <form
        onSubmit={handleSaveProfile}
        noValidate
        className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPhotoModalOpen(true)}
              aria-label={photoUrl ? 'Edit profile photo' : 'Add profile photo'}
              className="relative group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
            >
              <ProfileAvatar
                name={name}
                avatarId={avatarId}
                photoUrl={photoUrl}
                className="w-14 h-14 rounded-2xl border-2 border-white/90 shadow-md"
                textClassName="text-lg font-bold"
              />
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-violet-600 text-white border-2 border-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                <Camera className="w-3 h-3" />
              </span>
            </button>
            <div>
              <h3 className="text-base font-bold text-slate-900">Your Student Profile</h3>
              <p className="text-xs text-slate-600">Shown across your wallet &amp; header</p>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                className="mt-1.5 min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-glass-pill text-xs font-bold text-violet-700 hover:bg-white/85 transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                {photoUrl ? 'Edit Photo' : 'Add Photo (Gallery / Camera / Drive)'}
              </button>
            </div>
          </div>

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Mobile Number
            </label>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              College / School
            </label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Course / Class
            </label>
            <input
              type="text"
              value={courseOrGrade}
              onChange={(e) => setCourseOrGrade(e.target.value)}
              className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm transition-colors"
          >
            {profileSaved ? (
              <>
                <Check className="w-4 h-4" />
                Saved
              </>
            ) : (
              'Save Profile'
            )}
          </button>
        </div>
      </form>

      {/* Currency Preference */}
      <div className="rounded-3xl liquid-glass p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <label
            htmlFor="currency-select"
            className="block text-base font-bold text-slate-900"
          >
            Display Currency
          </label>
          <p className="text-xs text-slate-600 mt-0.5">
            Applies to wallet balance, expenses, budgets, and charts
          </p>
        </div>
        <select
          id="currency-select"
          value={currencyCode}
          onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
          className="min-h-[44px] rounded-2xl liquid-glass-input px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
          {Object.values(CURRENCIES).map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Custom Categories */}
      <div className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Custom Categories</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Add your own categories alongside the 9 built-in student defaults
          </p>
        </div>

        <form onSubmit={handleCreateCategory} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="custom-category-name"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Category Name
              </label>
              <input
                id="custom-category-name"
                type="text"
                maxLength={28}
                placeholder="e.g., Campus Cafe, Laundry, Club Dues"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label
                htmlFor="custom-category-icon"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Icon
              </label>
              <select
                id="custom-category-icon"
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value as CategoryIconKey)}
                className="w-full min-h-[44px] rounded-2xl liquid-glass-input px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {CUSTOM_ICON_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-600 mr-1">Color:</span>
              {CUSTOM_COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setCatColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    catColor === hex
                      ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            <button
              type="submit"
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-bold shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Category
            </button>
          </div>
        </form>

        {customCategories.length > 0 && (
          <div className="pt-2 border-t border-white/60 divide-y divide-white/60">
            {customCategories.map((cat) => (
              <div key={cat.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-semibold text-slate-900">{cat.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteCategory(cat.id)}
                  aria-label={`Delete custom category ${cat.name}`}
                  className="min-h-[38px] min-w-[38px] rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Data Tools */}
      <div className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Data Backup &amp; Tools</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            All your data stays privately in this browser&apos;s localStorage
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportCSV}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl liquid-glass-pill hover:bg-white/80 text-sm font-semibold text-slate-800 transition-colors"
          >
            <Download className="w-4 h-4 text-violet-600" />
            Export CSV
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Import expenses from CSV"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl liquid-glass-pill hover:bg-white/80 text-sm font-semibold text-slate-800 transition-colors"
          >
            <Upload className="w-4 h-4 text-sky-600" />
            Import CSV
          </button>

          <button
            type="button"
            onClick={onRequestResetAll}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl border border-rose-300/80 bg-rose-500/12 backdrop-blur-xl hover:bg-rose-500/20 text-sm font-semibold text-rose-700 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Reset all data
          </button>
        </div>

        {importSummary && <p className="text-xs text-slate-700">{importSummary}</p>}

        <p className="text-xs text-slate-500">
          CSV format: Date (YYYY-MM-DD), Category, Amount, Payment Method (UPI/Cash/Card), Note
        </p>
      </div>

      {/* PWA Install */}
      <div className="rounded-3xl liquid-glass p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-200/70 text-violet-600 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Install StudentSpend</h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Add to your phone home screen for quick 3-tap logging offline
            </p>
          </div>
        </div>
        <PWAInstallButton variant="card" />
      </div>

      <ProfilePhotoModal
        open={photoModalOpen}
        name={name}
        avatarId={avatarId}
        photoUrl={photoUrl}
        onSelectPhoto={handlePhotoUpdated}
        onClose={() => setPhotoModalOpen(false)}
      />
    </div>
  );
};
