import Link from 'next/link';
import { Sparkles, MessageCircle, FileText, Inbox, BarChart2, Tag } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#FAFAFA] font-sans selection:bg-[#2A2A2A]">
      {/* Nav */}
      <nav className="sticky top-0 z-50 w-full bg-[#0A0A0A]/80 backdrop-blur-md border-b border-[#181818]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Left */}
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-[#FAFAFA] rounded-md flex items-center justify-center">
              <span className="text-[#0A0A0A] text-xs font-bold">L</span>
            </div>
            <span className="font-semibold text-sm">LOOP</span>
          </div>
          
          {/* Center */}
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">Features</a>
            <Link href="/docs"  className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">Docs</Link>
            <Link href="/blog"  className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">Blog</Link>
          </div>

          {/* Right */}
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

      <main>
        {/* Hero Section */}
        <section className="relative pt-32 pb-24 overflow-hidden flex flex-col items-center text-center px-6">
          {/* Backgrounds */}
          <div 
            className="absolute inset-0 z-0 pointer-events-none"
            style={{
              backgroundImage: 'radial-gradient(circle, #2A2A2A 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              maskImage: 'linear-gradient(to bottom, black 40%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 40%, transparent 100%)'
            }}
          />
          <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[#FAFAFA] blur-[120px] opacity-20 rounded-full z-0 pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center w-full max-w-7xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-[#1F1F1F] border border-[#2A2A2A] text-[#A1A1AA] text-xs px-3 py-1 rounded-full mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
              Now in public beta
            </div>

            <h1 className="text-[72px] font-bold tracking-tight text-[#FAFAFA] leading-none max-w-3xl mb-6">
              Every customer voice,<br />understood.
            </h1>

            <p className="text-lg text-[#71717A] max-w-xl mb-10">
              LOOP uses AI to automatically classify, cluster, and synthesize customer feedback at scale — so your team can focus on building, not reading tickets.
            </p>

            <div className="flex items-center gap-4 mb-16">
              <Link href="/signup" className="bg-[#FAFAFA] text-[#0A0A0A] font-medium rounded-[10px] px-6 py-3 hover:opacity-90 transition-opacity text-sm">
                Start for free
              </Link>
              <Link href="/demo" className="border border-[#2A2A2A] text-[#FAFAFA] font-medium rounded-[10px] px-6 py-3 hover:bg-[#181818] transition-colors text-sm">
                View demo
              </Link>
            </div>

            <div className="flex items-center gap-4 mb-20 text-sm text-[#71717A]">
              <div className="flex -space-x-2">
                <div className="w-8 h-8 rounded-full border border-[#0A0A0A] bg-[#1F1F1F] flex items-center justify-center text-[10px] text-[#A1A1AA]">JS</div>
                <div className="w-8 h-8 rounded-full border border-[#0A0A0A] bg-[#1F1F1F] flex items-center justify-center text-[10px] text-[#A1A1AA]">AL</div>
                <div className="w-8 h-8 rounded-full border border-[#0A0A0A] bg-[#1F1F1F] flex items-center justify-center text-[10px] text-[#A1A1AA]">MK</div>
                <div className="w-8 h-8 rounded-full border border-[#0A0A0A] bg-[#1F1F1F] flex items-center justify-center text-[10px] text-[#A1A1AA]">TK</div>
              </div>
              Trusted by 400+ SaaS teams
            </div>

            {/* Dashboard Mockup */}
            <div className="w-full max-w-4xl bg-[#131313] border border-[#2A2A2A] rounded-[24px] p-8 shadow-2xl relative text-left">
              <div className="absolute top-4 left-4 flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-[#DC2626]" />
                <div className="w-2 h-2 rounded-full bg-[#D97706]" />
                <div className="w-2 h-2 rounded-full bg-[#16A34A]" />
              </div>
              <div className="mt-6">
                <h3 className="text-xl font-semibold mb-6">Dashboard</h3>
                <div className="grid grid-cols-4 gap-4 mb-8">
                  {[
                    { label: 'Feedback Items', value: '12,450' },
                    { label: 'Positive', value: '78.2%' },
                    { label: 'Negative', value: '12.4%' },
                    { label: 'Active Themes', value: '24' },
                  ].map(stat => (
                    <div key={stat.label} className="bg-[#181818] border border-[#2A2A2A] rounded-[12px] p-4">
                      <div className="text-xs text-[#71717A] mb-1">{stat.label}</div>
                      <div className="text-xl font-medium">{stat.value}</div>
                    </div>
                  ))}
                </div>
                <div className="w-full h-32 bg-[#181818] border border-[#2A2A2A] rounded-[12px] p-4 flex items-end">
                  <svg viewBox="0 0 400 100" className="w-full h-full preserve-3d" preserveAspectRatio="none">
                    <polyline 
                      points="0,80 50,75 100,50 150,60 200,30 250,45 300,20 350,35 400,10" 
                      fill="none" 
                      stroke="#3B3B3B" 
                      strokeWidth="2" 
                      strokeLinejoin="round" 
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-32 px-6 bg-[#0A0A0A]">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-semibold text-center mb-16">Built for teams who take feedback seriously</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  icon: Sparkles,
                  title: 'AI Classification',
                  desc: 'Auto-classifies every feedback item with sentiment, urgency, and feature area. Powered by Gemini.'
                },
                {
                  icon: Tag,
                  title: 'Thematic Clustering',
                  desc: 'Automatically groups similar feedback into actionable themes. Zero manual effort.'
                },
                {
                  icon: MessageCircle,
                  title: 'Ask LOOP',
                  desc: 'Chat with your data. Ask questions, get grounded answers from your actual feedback.'
                },
                {
                  icon: FileText,
                  title: 'VoC Reports',
                  desc: 'Generate executive-ready Voice of Customer reports in one click.'
                },
                {
                  icon: Inbox,
                  title: 'Smart Inbox',
                  desc: 'All feedback in one place. Filter, search, bulk-action, and prioritize.'
                },
                {
                  icon: BarChart2,
                  title: 'Analytics',
                  desc: 'Deep-dive charts: sentiment trends, channel breakdown, geographic distribution.'
                }
              ].map(feat => (
                <div key={feat.title} className="bg-[#131313] border border-[#1F1F1F] rounded-[18px] p-6 hover:border-[#2A2A2A] transition-colors">
                  <feat.icon className="w-5 h-5 text-[#FAFAFA] mb-4" />
                  <h3 className="font-medium mb-2">{feat.title}</h3>
                  <p className="text-sm text-[#71717A] leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-32 px-6 border-y border-[#181818]">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between text-center md:text-left gap-12 md:gap-0">
            <div>
              <div className="text-[56px] font-bold text-[#FAFAFA] leading-none mb-2">2.4M+</div>
              <div className="text-[#71717A]">feedback items analyzed</div>
            </div>
            <div>
              <div className="text-[56px] font-bold text-[#FAFAFA] leading-none mb-2">98%</div>
              <div className="text-[#71717A]">classification accuracy</div>
            </div>
            <div>
              <div className="text-[56px] font-bold text-[#FAFAFA] leading-none mb-2">10x</div>
              <div className="text-[#71717A]">faster than manual review</div>
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="bg-[#0A0A0A] border-t border-[#181818] py-16 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-12 md:gap-0">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-6 h-6 bg-[#FAFAFA] rounded flex items-center justify-center">
                <span className="text-[#0A0A0A] text-[10px] font-bold">L</span>
              </div>
              <span className="font-semibold text-sm">LOOP</span>
            </div>
            <p className="text-[#71717A] text-sm mb-6">AI Customer Feedback Intelligence</p>
            <p className="text-[#71717A] text-xs">© {new Date().getFullYear()} LOOP. All rights reserved.</p>
          </div>
          
          <div className="grid grid-cols-3 gap-16 text-sm">
            <div className="flex flex-col gap-4">
              <span className="text-[#FAFAFA] font-medium">Product</span>
              <a href="#features" className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Features</a>
              <Link href="/docs"  className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Docs</Link>
            </div>
            <div className="flex flex-col gap-4">
              <span className="text-[#FAFAFA] font-medium">Company</span>
              <Link href="/blog"       className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Blog</Link>
              <Link href="/about"      className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">About</Link>
              <Link href="/changelog"  className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Changelog</Link>
            </div>
            <div className="flex flex-col gap-4">
              <span className="text-[#FAFAFA] font-medium">Legal</span>
              <Link href="/privacy"  className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Privacy</Link>
              <Link href="/terms"    className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Terms</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
