import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center relative overflow-hidden">
      {/* Subtle dot grid */}
      <div 
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(circle, #2A2A2A 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />
      
      {/* 404 enormous text */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[200px] font-bold text-[#111111] leading-none z-0 pointer-events-none select-none">
        404
      </div>
      
      {/* Foreground */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="w-12 h-12 bg-[#FAFAFA] rounded-xl flex items-center justify-center mb-6">
          <span className="text-[#0A0A0A] text-xl font-bold">L</span>
        </div>
        <h2 className="text-2xl font-semibold text-[#FAFAFA] mb-2">Page not found</h2>
        <p className="text-[#71717A] max-w-sm mb-8">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link 
          href="/dashboard"
          className="bg-[#FAFAFA] text-[#0A0A0A] font-medium px-4 py-2.5 rounded-[10px] hover:opacity-90 transition-all"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
