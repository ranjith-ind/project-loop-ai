import Link from 'next/link';
import { ArrowLeft, Users, Sparkles, Target, Heart } from 'lucide-react';

export const metadata = {
  title: 'About — LOOP AI',
  description: 'LOOP is an AI-powered customer feedback intelligence platform built for modern SaaS teams.',
};

export default function AboutPage() {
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
          <div className="hidden md:flex items-center gap-8">
            <Link href="/#features" className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">Features</Link>
            <Link href="/docs"      className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">Docs</Link>
            <Link href="/blog"      className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">Blog</Link>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login"  className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">Log in</Link>
            <Link href="/signup" className="bg-[#FAFAFA] text-[#0A0A0A] font-medium rounded-[10px] px-4 py-2 text-sm hover:opacity-90 transition-opacity">Start free</Link>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-6 py-20 space-y-20">

        {/* Hero */}
        <div>
          <p className="text-[10px] font-medium uppercase tracking-widest text-[#71717A] mb-4">About</p>
          <h1 className="text-4xl font-semibold tracking-tight mb-6">
            Built for teams who believe<br />every customer voice matters.
          </h1>
          <p className="text-[#A1A1AA] leading-relaxed text-lg">
            LOOP was founded on a simple observation: product teams were drowning in customer feedback
            but starving for insight. Support tickets, app reviews, NPS responses, in-app surveys —
            the signal was there. The tooling to make sense of it wasn't.
          </p>
        </div>

        {/* Mission */}
        <div className="bg-[#131313] border border-[#2A2A2A] rounded-[18px] p-8">
          <div className="w-9 h-9 bg-[#1F1F1F] border border-[#2A2A2A] rounded-[10px] flex items-center justify-center mb-5">
            <Target className="w-4 h-4 text-[#A1A1AA]" />
          </div>
          <h2 className="text-xl font-semibold mb-3">Our mission</h2>
          <p className="text-[#A1A1AA] leading-relaxed">
            To make every customer voice legible — at any scale. We believe AI should remove the
            toil of reading, tagging, and triaging feedback so product teams can spend their time
            on what matters: making better decisions and building better products.
          </p>
        </div>

        {/* Values */}
        <div>
          <h2 className="text-xl font-semibold mb-6">What we stand for</h2>
          <div className="space-y-4">
            {[
              { icon: Sparkles, title: 'Grounded AI',    body: 'Every AI output is anchored to real data. We never let a model fabricate insight. If the data doesn\'t support an answer, LOOP says so.' },
              { icon: Users,    title: 'Team-first',     body: 'LOOP is designed for collaboration. Role-based access, audit trails, and shared workspaces mean every stakeholder can trust the data.' },
              { icon: Heart,    title: 'Customer-centric', body: 'We build for the people who talk to customers every day — support leads, product managers, and founders who need clarity fast.' },
            ].map(v => (
              <div key={v.title} className="flex gap-5 bg-[#131313] border border-[#1F1F1F] rounded-[14px] p-5 hover:border-[#2A2A2A] transition-colors">
                <div className="w-9 h-9 bg-[#1F1F1F] border border-[#2A2A2A] rounded-[10px] flex items-center justify-center shrink-0">
                  <v.icon className="w-4 h-4 text-[#A1A1AA]" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#FAFAFA] mb-1.5">{v.title}</h3>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed">{v.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Contact */}
        <div className="border-t border-[#181818] pt-10">
          <h2 className="text-xl font-semibold mb-3">Get in touch</h2>
          <p className="text-[#A1A1AA] text-sm leading-relaxed mb-6">
            Press enquiries, partnership discussions, or just want to learn more? Reach us at{' '}
            <a href="mailto:hello@loop.ai" className="text-[#FAFAFA] hover:underline underline-offset-2 transition-colors">hello@loop.ai</a>.
          </p>
          <Link href="/" className="flex items-center gap-2 text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
        </div>
      </main>

      <footer className="bg-[#0A0A0A] border-t border-[#181818] py-10 px-6 mt-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="text-[#71717A] text-xs">© {new Date().getFullYear()} LOOP. All rights reserved.</p>
          <div className="flex items-center gap-6 text-sm">
            <Link href="/docs"      className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Docs</Link>
            <Link href="/blog"      className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Blog</Link>
            <Link href="/privacy"   className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Privacy</Link>
            <Link href="/terms"     className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
