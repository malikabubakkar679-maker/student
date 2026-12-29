import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { BrandMark } from '../ui/Primitives';

interface AdminLoginScreenProps {
  onBackToWebsite: () => void;
  accessDeniedMessage?: string | null;
}

export function AdminLoginScreen({ onBackToWebsite, accessDeniedMessage }: AdminLoginScreenProps) {
  const { loginAdminWithEmailPassword, loginAdminWithGoogle, logout, account } = useCampus();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(accessDeniedMessage || null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter your admin email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginAdminWithEmailPassword(email, password);
      if (!res.ok) {
        setErrorMsg(res.error || 'Access denied.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FC] text-[#0F274A] selection:bg-[#2563EB]/25">
      <header className="h-16 px-5 sm:px-8 flex items-center justify-between bg-white/95 border-b border-[#DCE7F7]">
        <button
          type="button"
          onClick={onBackToWebsite}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#39557D] hover:text-[#1D4ED8] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to SMIT Edu</span>
        </button>

        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#526F99]">
          SMIT Edu · Faculty
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-[440px]">
          <div className="mb-7 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#1D4ED8] text-white shadow-md mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#1D4ED8] font-semibold">
              Restricted Access · /admin
            </div>
            <h1 className="mt-2 font-display text-[28px] font-bold tracking-tight text-[#0F274A]">
              Admin Portal{' '}
              <span className="font-serif-editorial italic font-normal text-[#1D4ED8]">
                Sign In
              </span>
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#476285]">
              Authorized Batch 5 instructors and management administrators only.
            </p>
          </div>

          <div className="rounded-2xl bg-white text-[#0F274A] border border-[#DCE7F7] p-6 sm:p-8 shadow-xl shadow-[#1D4ED8]/8">
            {account && account.role !== 'teacher' && (
              <div className="mb-5 p-3.5 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-xs text-[#92400E] space-y-2">
                <p>
                  You are currently signed in as a student (<strong>{account.email}</strong>). Admin routes require an authorized administrator account.
                </p>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="font-semibold underline cursor-pointer"
                >
                  Sign out to switch account
                </button>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs leading-relaxed text-[#991B1B]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-[#1E3A6B] mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6B82A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@smit.edu"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg bg-[#F8FBFF] border border-[#C7D7EE] text-[#0F274A] placeholder:text-[#7D95B5] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-[#1E3A6B] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6B82A3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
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
                disabled={submitting}
                className="w-full mt-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60 cursor-pointer shadow-sm"
              >
                {submitting ? 'Verifying Admin Access…' : 'Sign In to Admin Panel'}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs text-[#6B82A3]">
              <div className="flex-1 h-px bg-[#DCE7F7]" />
              <span>or</span>
              <div className="flex-1 h-px bg-[#DCE7F7]" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setErrorMsg(null);
                setSubmitting(true);
                try {
                  const res = await loginAdminWithGoogle();
                  if (!res.ok) setErrorMsg(res.error || 'Access denied.');
                } finally {
                  setSubmitting(false);
                }
              }}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#0F274A] bg-white hover:bg-[#EFF6FF] border border-[#C7D7EE] rounded-lg transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span>Sign in with Google (Authorized Staff)</span>
            </button>

            <p className="mt-5 text-[11.5px] leading-relaxed text-[#6B82A3] text-center">
              Credentials are verified server-side against Firebase Authentication and Firestore role rules. Student accounts cannot access this panel.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-center">
            <BrandMark />
          </div>
        </div>
      </main>

      <footer className="py-4 px-5 text-center text-[11.5px] text-[#6B82A3] border-t border-[#DCE7F7]">
        © 2026 SMIT Edu · Saylani Mass IT Training · Batch 5 Administration
      </footer>
    </div>
  );
}
