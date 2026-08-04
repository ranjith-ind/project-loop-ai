'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!workspaceName.trim() || workspaceName.trim().length < 2) {
      setError('Workspace name must be at least 2 characters.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (!agreed) {
      setError('You must agree to the Terms of Service to create an account.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          workspaceName: workspaceName.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create account');
      }

      // Redirect to Login page after successful signup
      router.push('/login');
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred during signup');
    } finally {
      setLoading(false);
    }
  };

  const isPasswordStrong = password.length > 8;

  return (
    <div className="flex w-full min-h-screen bg-[#0A0A0A]">
      {/* Left Column - Form Area */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-8 py-12">
        <div className="mx-auto w-full max-w-sm">
          {/* Logo */}
          <div className="flex items-center gap-2.5 mb-8">
            <div className="w-7 h-7 bg-white rounded-[6px] flex items-center justify-center">
              <span className="text-black text-sm font-bold leading-none">L</span>
            </div>
            <span className="text-lg font-semibold text-[#FAFAFA] font-display">LOOP</span>
          </div>

          <h2 className="text-[28px] font-display font-semibold text-[#FAFAFA] tracking-tight leading-tight">
            Create an account
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Set up your workspace to get started
          </p>

          <div className="mt-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#FAFAFA] mb-1.5" htmlFor="name">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] placeholder:text-[#71717A] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-[#3B3B3B] focus:outline-none w-full transition-all"
                  placeholder="Jane Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#FAFAFA] mb-1.5" htmlFor="email">
                  Work Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] placeholder:text-[#71717A] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-[#3B3B3B] focus:outline-none w-full transition-all"
                  placeholder="jane@company.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#FAFAFA] mb-1.5" htmlFor="workspaceName">
                  Workspace Name
                </label>
                <input
                  id="workspaceName"
                  type="text"
                  required
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  className="bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] placeholder:text-[#71717A] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-[#3B3B3B] focus:outline-none w-full transition-all"
                  placeholder="Acme Corp"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#FAFAFA] mb-1.5" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-[#111111] border border-[#2A2A2A] text-[#FAFAFA] placeholder:text-[#71717A] rounded-[10px] px-3.5 py-2.5 text-sm focus:border-[#3B3B3B] focus:outline-none w-full pr-10 transition-all"
                    placeholder="••••••••"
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
                  <div className="mt-2 flex justify-end">
                    <span className={`text-xs ${isPasswordStrong ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
                      {isPasswordStrong ? 'Strong password' : 'Weak password'}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center mt-2">
                <input
                  id="terms"
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="w-4 h-4 rounded border-[#2A2A2A] bg-[#111111] text-[#FAFAFA] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#FAFAFA]"
                />
                <label htmlFor="terms" className="ml-2 block text-sm text-[#A1A1AA]">
                  I agree to the <a href="#" className="text-[#FAFAFA] hover:underline">Terms of Service</a>
                </label>
              </div>

              {error && (
                <div className="text-[#DC2626] text-sm mt-2">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#FAFAFA] text-[#0A0A0A] font-medium text-sm rounded-[10px] py-2.5 hover:opacity-90 transition-all duration-200 disabled:opacity-70 disabled:cursor-not-allowed mt-4"
              >
                {loading ? 'Creating account...' : 'Create account'}
              </button>
            </form>

            <div className="mt-8 text-center text-sm">
              <span className="text-[#71717A]">Already have an account? </span>
              <Link href="/login" className="text-[#FAFAFA] font-medium hover:underline">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column - Visual Panel */}
      <div className="hidden md:flex flex-none w-[420px] bg-[#0D0D0D] border-l border-[#222222] flex-col items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(250,250,250,0.03)_0%,transparent_70%)]" />
        
        <div className="relative z-10 w-full max-w-[320px] flex flex-col items-center">
          <div className="w-20 h-20 bg-[#131313] border border-[#2A2A2A] rounded-2xl flex items-center justify-center mb-8 shadow-2xl">
            <span className="text-4xl font-bold text-[#FAFAFA]">L</span>
          </div>
          
          <p className="text-[#3B3B3B] text-lg italic text-center mb-12">
            "Every voice, every signal. Understood."
          </p>

          <div className="w-full space-y-3">
            <div className="bg-[#131313] border border-[#2A2A2A] rounded-[14px] p-4 w-full shadow-lg transform transition-transform hover:-translate-y-1">
              <p className="text-sm text-[#A1A1AA]">
                <span className="text-[#FAFAFA] font-medium">2,847</span> Feedback items analyzed
              </p>
            </div>
            <div className="bg-[#131313] border border-[#2A2A2A] rounded-[14px] p-4 w-full shadow-lg transform transition-transform hover:-translate-y-1">
              <p className="text-sm text-[#A1A1AA]">
                <span className="text-[#DC2626] font-medium">38%</span> Negative sentiment flagged
              </p>
            </div>
            <div className="bg-[#131313] border border-[#2A2A2A] rounded-[14px] p-4 w-full shadow-lg transform transition-transform hover:-translate-y-1">
              <p className="text-sm text-[#A1A1AA]">
                <span className="text-[#16A34A] font-medium">12</span> Actionable themes discovered
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
