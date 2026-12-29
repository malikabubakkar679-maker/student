import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { CAMPUS_HERO_IMAGE } from '../../data/seedData';
import { useCampus } from '../../context/CampusContext';

interface SignInScreenProps {
  onBackToWebsite?: () => void;
  onOpenAdminLogin?: () => void;
}

export function SignInScreen({ onBackToWebsite, onOpenAdminLogin }: SignInScreenProps) {
  const {
    loginWithGoogle,
    loginWithEmailPassword,
    registerStudentWithEmailPassword,
    requestPasswordReset,
  } = useCampus();

  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    if (authTab === 'signup' && fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name to register your student account.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (authTab === 'signin') {
        const res = await loginWithEmailPassword(email, password);
        if (!res.ok) setErrorMsg(res.error || 'Could not sign in.');
      } else {
        const res = await registerStudentWithEmailPassword(fullName, email, password);
        if (!res.ok) {
          setErrorMsg(res.error || 'Could not create account.');
        } else {
          setInfoMsg('Account created! Please check your email inbox to verify your address.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your email address above first, then click Forgot password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await requestPasswordReset(email);
      if (res.ok) {
        setInfoMsg('Password reset instructions have been sent to your email address.');
      } else {
        setErrorMsg(res.error || 'Could not send password reset email.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F7FC] text-[#0F274A]">
      {/* Left Architectural Campus Panel */}
      <div className="relative lg:w-[50%] min-h-[240px] lg:min-h-screen flex flex-col justify-between overflow-hidden bg-[#1D4ED8]">
        <img
          src={CAMPUS_HERO_IMAGE}
          alt="SMIT Edu modern sunlit campus atrium and library"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#081A45]/92 via-[#10306E]/70 to-[#0C2558]/55" />

        <div className="relative z-10 p-6 sm:p-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-white text-[#1D4ED8] flex items-center justify-center shrink-0 shadow-sm">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3L3 8l9 5 9-5-9-5z" />
                <path d="M6 10.5v5.2c0 .6.4 1.2 1 1.5 3.1 1.7 6.9 1.7 10 0 .6-.3 1-.9 1-1.5v-5.2" />
              </svg>
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-white">SMIT Edu</span>
          </div>
          <span className="hidden sm:inline text-xs font-medium text-white/85">
            Batch 5 · Sir Tatheer
          </span>
        </div>

        <div className="relative z-10 p-6 sm:p-10 lg:p-14 max-w-xl">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[40px] font-bold leading-[1.12] tracking-tight text-white text-balance">
            Batch 5 Student Portal &amp;{' '}
            <span className="font-serif-editorial italic font-normal text-[#BFDBFE]">
              Academic Hub.
            </span>
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-white/85 max-w-md">
            Sign in with your Google account or registered email and password to view assignments, submit projects, fill class forms, and track grades from Sir Tatheer.
          </p>

          <div className="mt-8 hidden sm:grid grid-cols-3 gap-6 pt-6 border-t border-white/20">
            <div>
              <div className="flex items-center gap-1.5 text-white text-sm font-semibold">
                <ClipboardList className="w-4 h-4 text-[#93C5FD]" />
                Assignments
              </div>
              <p className="mt-1 text-xs text-white/75 leading-snug">Versioned submissions &amp; history</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-white text-sm font-semibold">
                <CheckSquare className="w-4 h-4 text-[#93C5FD]" />
                Forms &amp; Surveys
              </div>
              <p className="mt-1 text-xs text-white/75 leading-snug">Check-ins &amp; project intake</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-white text-sm font-semibold">
                <Award className="w-4 h-4 text-[#93C5FD]" />
                Results &amp; Grades
              </div>
              <p className="mt-1 text-xs text-white/75 leading-snug">Marks &amp; instructor feedback</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-14 bg-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            {onBackToWebsite ? (
              <button
                type="button"
                onClick={onBackToWebsite}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#39557D] hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Back to SMIT Edu</span>
              </button>
            ) : (
              <div className="hidden lg:block text-xs font-medium text-[#476285]">
                Student Authentication Portal
              </div>
            )}
          </div>
          <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#526F99] whitespace-nowrap">
            Batch 5 Portal
          </span>
        </div>

        <div className="my-8 w-full max-w-md mx-auto">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F274A]">
              {authTab === 'signin' ? 'Sign in to SMIT Edu' : 'Create Student Account'}
            </h2>
            <p className="mt-1.5 text-sm text-[#476285] leading-relaxed">
              {authTab === 'signin'
                ? 'Continue with Google or enter your Batch 5 email and password.'
                : 'Register your student account using your email address to join Batch 5.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mb-6 grid grid-cols-2 p-1 rounded-lg bg-[#EFF6FF] border border-[#DCE7F7]"
          >
            <button
              role="tab"
              aria-selected={authTab === 'signin'}
              type="button"
              onClick={() => {
                setAuthTab('signin');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                authTab === 'signin'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-[#476285] hover:text-[#0F274A]'
              }`}
            >
              Sign In
            </button>
            <button
              role="tab"
              aria-selected={authTab === 'signup'}
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                authTab === 'signup'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-[#476285] hover:text-[#0F274A]'
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs leading-relaxed text-[#991B1B]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 p-3.5 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs leading-relaxed text-[#1E40AF]"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {authTab === 'signup' && (
              <div>
                <label htmlFor="auth-full-name" className="block text-xs font-semibold text-[#1E3A6B] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#6B82A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-full-name"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Muhammad Bilal Ahmed"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg bg-[#F8FBFF] border border-[#C7D7EE] text-[#0F274A] placeholder:text-[#7D95B5] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-[#1E3A6B] mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6B82A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg bg-[#F8FBFF] border border-[#C7D7EE] text-[#0F274A] placeholder:text-[#7D95B5] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#1E3A6B]">
                  Password
                </label>
                {authTab === 'signin' && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[11.5px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B82A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={authTab === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={authTab === 'signin' ? 'Enter your password' : 'Minimum 6 characters'}
                  className="w-full pl-10 pr-10 py-2.5 text-sm rounded-lg bg-[#F8FBFF] border border-[#C7D7EE] text-[#0F274A] placeholder:text-[#7D95B5] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B82A3] hover:text-[#0F274A] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
            >
              {submitting
                ? authTab === 'signin'
                  ? 'Signing in…'
                  : 'Creating account…'
                : authTab === 'signin'
                  ? 'Sign In'
                  : 'Create Student Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-[#6B82A3]">
            <div className="flex-1 h-px bg-[#DCE7F7]" />
            <span>or</span>
            <div className="flex-1 h-px bg-[#DCE7F7]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading || submitting}
            className="w-full flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-semibold text-[#0F274A] bg-white hover:bg-[#EFF6FF] border border-[#C7D7EE] rounded-lg transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 shrink-0" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            <span>{googleLoading ? 'Opening Google Sign-In…' : 'Continue with Google'}</span>
          </button>

          <p className="mt-5 text-[11.5px] text-[#6B82A3] leading-relaxed">
            Roles are strictly verified through Firebase Authentication and Firestore security rules. New accounts receive student access by default.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B82A3]">
          <span>© 2026 SMIT Edu · Batch 5</span>
          {onOpenAdminLogin ? (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
            >
              Admin Sign-In (/admin)
            </button>
          ) : (
            <span>Secure academic platform</span>
          )}
        </div>
      </div>
    </div>
  );
}
