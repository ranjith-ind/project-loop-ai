'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center relative overflow-hidden">
      {/* Subtle dot grid background */}
      <div 
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle at center, #2A2A2A 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />
      
      {/* Large background text */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[180px] font-display font-bold text-[#1A1A1A] leading-none select-none z-0">
        500
      </div>
      
      {/* Foreground content */}
      <div className="relative z-10 flex flex-col items-center text-center px-4">
        <h2 className="text-2xl font-display font-semibold text-[#FAFAFA] mb-3 tracking-tight">
          Something went wrong
        </h2>
        <p className="text-sm text-[#71717A] max-w-sm mb-8">
          An unexpected error occurred. Our team has been notified.
        </p>
        
        <div className="flex items-center gap-4">
          <button
            onClick={() => reset()}
            className="border border-[#2A2A2A] text-[#A1A1AA] text-sm font-medium px-5 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
          >
            Try again
          </button>
          <Link 
            href="/dashboard"
            className="bg-[#FAFAFA] text-[#0A0A0A] text-sm font-medium px-5 py-2.5 rounded-[10px] hover:opacity-90 transition-all duration-200"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
