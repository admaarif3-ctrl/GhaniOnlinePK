import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FIREBASE_PROJECT_ID } from '../lib/firebase';
import { OfficialLogoMark } from './ProductVisual';

interface AuthCardProps {
  title?: string;
  subtitle?: string;
  isAdminMode?: boolean;
  onBackToStore?: () => void;
}

type AuthTabMode = 'signin' | 'signup' | 'reset';

export function AuthCard({
  title,
  subtitle,
  isAdminMode = false,
  onBackToStore,
}: AuthCardProps) {
  const {
    settings,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    authError,
    clearAuthError,
    t,
  } = useStore();

  const [mode, setMode] = useState<AuthTabMode>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const switchMode = (next: AuthTabMode) => {
    clearAuthError();
    setResetSent(false);
    setMode(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setResetSent(false);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
      } else if (mode === 'signup') {
        await signUpWithEmail(fullName, email, password);
      } else {
        const ok = await sendPasswordReset(email);
        if (ok) setResetSent(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
    } finally {
      setBusy(false);
    }
  };

  const storeName = settings.storeName || 'GHANI-ONLINE STORE';
  const headingText =
    title ||
    (mode === 'signup'
      ? 'Create Customer Account'
      : mode === 'reset'
        ? 'Reset Your Password'
        : isAdminMode
          ? `${storeName} ${t('adminDashboardTitle')}`
          : t('signInHeading'));

  const subText =
    subtitle ||
    (mode === 'signup'
      ? 'Register with your email and password to track orders, save favorites, and manage delivery addresses.'
      : mode === 'reset'
        ? 'Enter your account email address to receive a Firebase password reset link.'
        : isAdminMode
          ? 'Sign in with your authorized Super Admin, Manager, or Staff Google or Email/Password account.'
          : t('signInSub'));

  return (
    <div className="bg-white border border-[#E4E4E7] rounded-2xl p-6 sm:p-8 shadow-sm text-start">
      <div className="text-center mb-6">
        <OfficialLogoMark sizeClass="w-20 h-20 sm:w-24 sm:h-24" className="mx-auto mb-4" />
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#DC2626] font-semibold mb-1">
          {storeName}
        </p>
        <h1 className="font-display text-2xl font-semibold text-[#09090B] mb-1.5">
          {headingText}
        </h1>
        <p className="text-xs sm:text-sm text-[#71717A] leading-relaxed">{subText}</p>
      </div>

      {/* Auth Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F4F5] border border-[#E4E4E7] mb-5">
        <button
          type="button"
          onClick={() => switchMode('signin')}
          className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'signin'
              ? 'bg-[#09090B] text-white shadow-xs'
              : 'text-[#52525B] hover:text-[#09090B]'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => switchMode('signup')}
          className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            mode === 'signup'
              ? 'bg-[#09090B] text-white shadow-xs'
              : 'text-[#52525B] hover:text-[#09090B]'
          }`}
        >
          Create Account
        </button>
      </div>

      {authError && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] space-y-1.5">
          <div className="flex items-start gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
            <span>{authError.message}</span>
          </div>
          {authError.isUnauthorizedDomain && authError.hostname && (
            <p className="text-[11px] text-[#7F1D1D] ps-6">
              Add <span className="font-mono font-semibold">{authError.hostname}</span> in Firebase Console ({FIREBASE_PROJECT_ID}) &rarr; Authentication &rarr; Settings &rarr; Authorized domains, or sign in with Email &amp; Password below.
            </p>
          )}
        </div>
      )}

      {resetSent && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>Password reset email sent. Check your inbox and spam folder.</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
        {mode === 'signup' && (
          <div>
            <label className="block text-xs font-semibold text-[#09090B] mb-1">Full Name</label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-[#71717A] absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Muhammad Ghani"
                className="w-full ps-9 pe-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B]"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#09090B] mb-1">Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#71717A] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full ps-9 pe-3.5 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B]"
            />
          </div>
        </div>

        {mode !== 'reset' && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-[#09090B]">Password</label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-[11px] font-medium text-[#DC2626] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#71717A] absolute start-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full ps-9 pe-10 py-2.5 rounded-lg border border-[#E4E4E7] text-sm focus:outline-none focus:border-[#09090B]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#09090B] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 rounded-lg bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {busy
            ? 'Please wait...'
            : mode === 'signup'
              ? 'Create Account with Email'
              : mode === 'reset'
                ? 'Send Password Reset Link'
                : 'Sign In with Email & Password'}
        </button>

        {mode === 'reset' && (
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className="w-full py-2 text-xs font-medium text-[#52525B] hover:text-[#09090B] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Back to Sign In
          </button>
        )}
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#E4E4E7]" />
        <span className="text-[11px] uppercase tracking-wider text-[#71717A] font-medium">or</span>
        <div className="h-px flex-1 bg-[#E4E4E7]" />
      </div>

      <button
        type="button"
        disabled={busy}
        onClick={() => void handleGoogle()}
        className="w-full py-3 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#18181B] disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.31 0 3.26 2.69 1.28 6.62l3.67 2.85C5.82 6.86 8.66 5 12 5z"
          />
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.51-1.14 2.79-2.4 3.65l3.73 2.89c2.18-2.01 3.69-4.97 3.69-8.78z"
          />
          <path
            fill="#FBBC05"
            d="M4.95 14.53A7.08 7.08 0 0 1 4.58 12c0-.88.15-1.73.37-2.53L1.28 6.62A11.96 11.96 0 0 0 0 12c0 1.93.46 3.75 1.28 5.38l3.67-2.85z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.73-2.89c-1.07.72-2.45 1.15-4.21 1.15-3.34 0-6.18-1.86-7.05-4.47l-3.67 2.85C3.26 21.31 7.31 24 12 24z"
          />
        </svg>
        <span>{isAdminMode ? 'Sign In with Google as Administrator' : t('continueWithGoogle')}</span>
      </button>

      {onBackToStore && (
        <button
          type="button"
          onClick={onBackToStore}
          className="w-full mt-3 py-2.5 rounded-lg border border-[#E4E4E7] text-xs font-medium text-[#52525B] hover:text-[#09090B] cursor-pointer"
        >
          {t('backToStorefront')}
        </button>
      )}
    </div>
  );
}
