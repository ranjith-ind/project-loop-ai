import Link from 'next/link';
import { ArrowLeft, Sparkles, LayoutGrid, Tag } from 'lucide-react';

export const metadata = {
  title: 'Interactive Demo — LOOP AI',
  description: 'Explore LOOP AI Customer Feedback Intelligence platform interactive demo.',
};

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#FAFAFA] font-sans selection:bg-[#2A2A2A]">
      {/* Nav */}
      <nav className="sticky top-0 z-50 w-full bg-[#0A0A0A]/80 backdrop-blur-md border-b border-[#181818]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-7 h-7 bg-[#FAFAFA] rounded-md flex items-center justify-center">
              <span className="text-[#0A0A0A] text-xs font-bold">L</span>
            </div>
            <span className="font-semibold text-sm">LOOP</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">
              Log in
            </Link>
            <Link href="/signup" className="bg-[#FAFAFA] text-[#0A0A0A] font-medium rounded-[10px] px-4 py-2 text-sm hover:opacity-90 transition-opacity">
              Start free
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-6 py-16 space-y-12">
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-[#1F1F1F] border border-[#2A2A2A] text-[#A1A1AA] text-xs px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-[#16A34A]" />
            Live Platform Interactive Preview
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Experience LOOP in Action</h1>
          <p className="text-[#A1A1AA] text-base leading-relaxed">
            See how LOOP processes customer feedback with AI auto-classification, thematic clustering, and grounded Q&A.
          </p>
        </div>

        {/* Demo Preview Grid */}
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-[#131313] border border-[#2A2A2A] rounded-[18px] p-6 space-y-3">
            <div className="w-10 h-10 bg-[#1F1F1F] rounded-[10px] flex items-center justify-center border border-[#2A2A2A]">
              <LayoutGrid className="w-5 h-5 text-[#FAFAFA]" />
            </div>
            <h3 className="font-semibold text-lg">Real-Time Dashboard</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Live sentiment metrics, channel breakdown, and trend lines refreshed dynamically across workspace feedback.
            </p>
          </div>

          <div className="bg-[#131313] border border-[#2A2A2A] rounded-[18px] p-6 space-y-3">
            <div className="w-10 h-10 bg-[#1F1F1F] rounded-[10px] flex items-center justify-center border border-[#2A2A2A]">
              <Tag className="w-5 h-5 text-[#FAFAFA]" />
            </div>
            <h3 className="font-semibold text-lg">AI Theme Clustering</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Google Gemini automatically clusters incoming customer signals into actionable product themes.
            </p>
          </div>

          <div className="bg-[#131313] border border-[#2A2A2A] rounded-[18px] p-6 space-y-3">
            <div className="w-10 h-10 bg-[#1F1F1F] rounded-[10px] flex items-center justify-center border border-[#2A2A2A]">
              <Sparkles className="w-5 h-5 text-[#FAFAFA]" />
            </div>
            <h3 className="font-semibold text-lg">Ask LOOP RAG Engine</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Ask natural language questions and get grounded answers with inline feedback citations.
            </p>
          </div>
        </div>

        {/* Call to Action */}
        <div className="bg-[#131313] border border-[#2A2A2A] rounded-[24px] p-10 text-center space-y-6">
          <h2 className="text-2xl font-bold">Ready to analyze your customer feedback?</h2>
          <p className="text-[#A1A1AA] text-sm max-w-md mx-auto">
            Sign up in seconds to start importing CSVs, running AI classifications, and generating VoC reports.
          </p>
          <div className="flex justify-center items-center gap-4">
            <Link href="/signup" className="bg-[#FAFAFA] text-[#0A0A0A] font-semibold text-sm px-6 py-3 rounded-[10px] hover:opacity-90 transition-opacity">
              Start Free Trial
            </Link>
            <Link href="/login" className="border border-[#2A2A2A] text-[#FAFAFA] font-medium text-sm px-6 py-3 rounded-[10px] hover:bg-[#181818] transition-colors">
              Sign In to Account
            </Link>
          </div>
        </div>

        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
        </div>
      </main>
    </div>
  );
}
