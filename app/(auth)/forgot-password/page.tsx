'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, CheckCircle2 } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to send reset link');
      }

      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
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

        {!submitted ? (
          <>
            <h2 className="text-[28px] font-display font-semibold text-[#FAFAFA] tracking-tight leading-tight">
              Forgot password
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA] mb-8">
              Enter your email and we'll send a reset link
            </p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-[#FAFAFA] mb-1.5" htmlFor="email">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] placeholder:text-[#71717A] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-[#3B3B3B] focus:outline-none w-full transition-all"
                  placeholder="name@company.com"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#FAFAFA] text-[#0A0A0A] font-medium text-sm rounded-[10px] py-2.5 hover:opacity-90 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending...' : 'Send reset link'}
              </button>
            </form>
          </>
        ) : (
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#111111] border border-[#2A2A2A] mb-4">
              <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
            </div>
            <h2 className="text-[24px] font-display font-semibold text-[#FAFAFA] tracking-tight mb-2">
              Check your email
            </h2>
            <p className="text-sm text-[#A1A1AA]">
              We sent a reset link to <span className="text-[#FAFAFA] font-medium">{email}</span>. 
              Please check your inbox.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
