'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { Eye, EyeOff, CheckCircle2, ChevronLeft, AlertCircle } from 'lucide-react';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!token) {
      setError('Invalid or missing password reset token.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset password.');
      }

      setSuccess(true);

      // Redirect to Login page after 2 seconds
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-full min-h-screen bg-[#0A0A0A] items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <Link href="/login" className="inline-flex items-center text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors mb-8">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to login
        </Link>

        {!success ? (
          <>
            <h2 className="text-[28px] font-display font-semibold text-[#FAFAFA] tracking-tight leading-tight">
              Reset your password
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA] mb-8">
              Enter your new password below
            </p>

            {!token && (
              <div className="bg-[#DC2626]/10 border border-[#DC2626]/20 text-[#DC2626] rounded-[10px] p-3.5 text-sm mb-6 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>Invalid or missing reset token. Please check your email link.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-[#FAFAFA] mb-1.5" htmlFor="password">
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] placeholder:text-[#71717A] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-[#3B3B3B] focus:outline-none w-full pr-10 transition-all"
                    placeholder="At least 8 characters"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-[#A1A1AA] transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {password.length > 0 && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1 bg-[#222222] rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-300 ${
                          password.length >= 8 ? 'bg-[#16A34A] w-full' : 'bg-[#D97706] w-1/2'
                        }`} 
                      />
                    </div>
                    <span className="text-[11px] text-[#71717A]">
                      {password.length >= 8 ? 'Strong' : 'Min 8 chars'}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-[#FAFAFA] mb-1.5" htmlFor="confirmPassword">
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] placeholder:text-[#71717A] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-[#3B3B3B] focus:outline-none w-full transition-all"
                  placeholder="Re-enter new password"
                />
              </div>

              {error && (
                <div className="text-[#DC2626] text-sm bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-[10px] p-3">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !token}
                className="w-full bg-[#FAFAFA] text-[#0A0A0A] font-medium text-sm rounded-[10px] py-2.5 hover:opacity-90 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Updating password...' : 'Reset password'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#111111] border border-[#2A2A2A] mb-4">
              <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
            </div>
            <h2 className="text-[24px] font-display font-semibold text-[#FAFAFA] tracking-tight mb-2">
              Password updated!
            </h2>
            <p className="text-sm text-[#A1A1AA] mb-8">
              Your password has been reset successfully. You can now log in with your new credentials.
            </p>
            <Link
              href="/login"
              className="inline-block w-full bg-[#FAFAFA] text-[#0A0A0A] font-medium text-sm rounded-[10px] py-2.5 hover:opacity-90 transition-all duration-200 text-center"
            >
              Sign in to LOOP
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="flex w-full min-h-screen bg-[#0A0A0A] items-center justify-center p-4">
        <div className="w-8 h-8 rounded-full border-2 border-[#2A2A2A] border-t-[#FAFAFA] animate-spin" />
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}
