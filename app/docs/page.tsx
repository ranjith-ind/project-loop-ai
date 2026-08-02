import Link from 'next/link';
import {
  Sparkles, Tag, MessageCircle, FileText, Inbox, BarChart2,
  Users, Shield, Zap, Book, Terminal, Mail, ChevronRight,
  ArrowLeft
} from 'lucide-react';

export const metadata = {
  title: 'Documentation — LOOP AI',
  description: 'Learn how to use LOOP AI to classify, cluster, and synthesize customer feedback at scale.',
};

const sections = [
  { id: 'overview',     label: 'Overview' },
  { id: 'features',     label: 'Features' },
  { id: 'ai',           label: 'AI Capabilities' },
  { id: 'quickstart',   label: 'Quick Start' },
  { id: 'support',      label: 'Contact Support' },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#FAFAFA] font-sans selection:bg-[#2A2A2A]">

      {/* Nav — identical to landing page */}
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
            <Link href="/docs"      className="text-sm text-[#FAFAFA] font-medium transition-colors">Docs</Link>
            <Link href="/blog"      className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">Blog</Link>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/login"  className="text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">Log in</Link>
            <Link href="/signup" className="bg-[#FAFAFA] text-[#0A0A0A] font-medium rounded-[10px] px-4 py-2 text-sm hover:opacity-90 transition-opacity">
              Start free
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-16 flex gap-16">

        {/* Sidebar TOC */}
        <aside className="hidden lg:flex flex-col w-56 shrink-0">
          <div className="sticky top-28 space-y-1">
            <p className="text-[10px] font-medium text-[#71717A] uppercase tracking-widest mb-4">On this page</p>
            {sections.map(s => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="flex items-center gap-2 text-sm text-[#71717A] hover:text-[#FAFAFA] py-1.5 transition-colors group"
              >
                <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                {s.label}
              </a>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0 space-y-20">

          {/* ── Overview ── */}
          <section id="overview" className="scroll-mt-28">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 bg-[#131313] border border-[#2A2A2A] rounded-[10px] flex items-center justify-center">
                <Book className="w-4 h-4 text-[#A1A1AA]" />
              </div>
              <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
            </div>
            <p className="text-[#A1A1AA] leading-relaxed mb-6">
              <strong className="text-[#FAFAFA]">LOOP</strong> is an AI-powered Customer Feedback Intelligence platform built
              for modern SaaS teams. It ingests feedback from any channel — support tickets, app reviews, in-app surveys,
              social mentions — and uses large language models to classify sentiment, detect themes, and surface actionable
              insights in seconds, not weeks.
            </p>
            <div className="bg-[#131313] border border-[#2A2A2A] rounded-[18px] p-6 space-y-3">
              {[
                ['Workspace isolation',   'All data is scoped to your workspace. No cross-tenant leakage.'],
                ['Role-based access',     'Admin, Analyst, and Viewer roles control what each member can see and do.'],
                ['API-first design',      'Every feature is backed by a versioned REST API — automate anything.'],
                ['No vendor lock-in',     'Export your data as CSV or JSON at any time, from any view.'],
              ].map(([term, def]) => (
                <div key={term} className="flex gap-4 text-sm">
                  <span className="text-[#FAFAFA] font-medium w-40 shrink-0">{term}</span>
                  <span className="text-[#A1A1AA]">{def}</span>
                </div>
              ))}
            </div>
          </section>

          {/* ── Features ── */}
          <section id="features" className="scroll-mt-28">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 bg-[#131313] border border-[#2A2A2A] rounded-[10px] flex items-center justify-center">
                <Zap className="w-4 h-4 text-[#A1A1AA]" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">Features</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { icon: Inbox,       title: 'Smart Inbox',         desc: 'Centralise feedback from every channel. Filter by sentiment, status, channel, or date. Bulk-update status and export in one click.' },
                { icon: Tag,         title: 'Theme Clustering',    desc: 'One-click AI clustering groups related feedback into named themes. Re-run at any time — duplicates are merged, not created.' },
                { icon: BarChart2,   title: 'Analytics',           desc: 'Sentiment trends, channel breakdown, volume over time, and top complaint tracking — all filtered to your workspace.' },
                { icon: FileText,    title: 'VoC Reports',         desc: 'Generate executive-ready Voice-of-Customer reports in Markdown or JSON. Filter by date range and download instantly.' },
                { icon: Sparkles,    title: 'Ask LOOP',            desc: 'Ask questions in plain English. LOOP retrieves the most relevant feedback items via semantic search and returns a grounded answer with citations.' },
                { icon: Users,       title: 'Team Management',     desc: 'Invite colleagues via magic links. Assign roles. Revoke access. Full audit trail of every action.' },
                { icon: Shield,      title: 'Audit Logs',          desc: 'Every write operation — feedback creation, theme clustering, user invitations, role changes — is logged with timestamp and actor.' },
                { icon: MessageCircle, title: 'CSV Import',        desc: 'Upload a spreadsheet of historical feedback in seconds. LOOP classifies and embeds every row automatically.' },
              ].map(f => (
                <div key={f.title} className="bg-[#131313] border border-[#1F1F1F] rounded-[14px] p-5 hover:border-[#2A2A2A] transition-colors">
                  <f.icon className="w-4 h-4 text-[#A1A1AA] mb-3" />
                  <h3 className="text-sm font-medium text-[#FAFAFA] mb-1.5">{f.title}</h3>
                  <p className="text-sm text-[#71717A] leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── AI Capabilities ── */}
          <section id="ai" className="scroll-mt-28">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 bg-[#131313] border border-[#2A2A2A] rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-[#A1A1AA]" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">AI Capabilities</h2>
            </div>
            <p className="text-[#A1A1AA] leading-relaxed mb-8">
              LOOP's AI layer is powered by <strong className="text-[#FAFAFA]">Google Gemini 1.5 Flash</strong> and a custom
              semantic embedding model. Every capability includes a deterministic fallback so the platform never goes dark
              if an AI call fails.
            </p>
            <div className="space-y-4">
              {[
                {
                  title: 'Sentiment Classification',
                  badge: 'On ingest',
                  body: 'Every feedback item is classified as Positive, Negative, or Neutral, and receives a continuous sentiment score from −1 (most negative) to +1 (most positive). Urgency and feature-area tags are assigned in the same pass.',
                },
                {
                  title: 'Semantic Embeddings',
                  badge: 'Vector search',
                  body: 'A lightweight 384-dimensional embedding is generated for every item and stored alongside the record. This powers both the Ask LOOP retrieval pipeline and the theme clustering algorithm.',
                },
                {
                  title: 'Theme Clustering',
                  badge: 'On demand',
                  body: 'LOOP passes all feedback summaries to Gemini and asks it to group them into semantically coherent themes with names and descriptions. Existing themes are detected and merged — no duplicates are created.',
                },
                {
                  title: 'Grounded Q&A (Ask LOOP)',
                  badge: 'RAG',
                  body: 'Questions are answered using a strict Retrieval-Augmented Generation pipeline. The system retrieves the top 5 most semantically similar feedback items, feeds them as context to Gemini, and returns an answer with cited sources. If no relevant feedback exists, the model explicitly refuses to answer rather than hallucinate.',
                },
                {
                  title: 'VoC Report Generation',
                  badge: 'On demand',
                  body: 'Aggregated statistics and a representative sample of feedback are passed to Gemini, which writes a structured executive summary including key findings, top themes, and recommended actions.',
                },
              ].map(item => (
                <div key={item.title} className="bg-[#131313] border border-[#2A2A2A] rounded-[14px] p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <h3 className="text-sm font-semibold text-[#FAFAFA]">{item.title}</h3>
                    <span className="text-[10px] font-medium uppercase tracking-widest text-[#71717A] bg-[#1F1F1F] border border-[#2A2A2A] px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── Quick Start ── */}
          <section id="quickstart" className="scroll-mt-28">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 bg-[#131313] border border-[#2A2A2A] rounded-[10px] flex items-center justify-center">
                <Terminal className="w-4 h-4 text-[#A1A1AA]" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">Quick Start</h2>
            </div>
            <div className="space-y-6">
              {[
                {
                  step: '01',
                  title: 'Create your account',
                  body: 'Sign up at loop.ai/signup. Enter your name, work email, password, and workspace name. You\'ll land in your workspace dashboard immediately — no email verification delay.',
                },
                {
                  step: '02',
                  title: 'Add your first feedback',
                  body: 'Go to Inbox → Add Feedback. Paste a single item, or click Import CSV to upload a spreadsheet. Required columns: content. Optional: channel, sentiment, customerLabel, company, tags.',
                },
                {
                  step: '03',
                  title: 'Run AI classification',
                  body: 'Classification runs automatically on every item you add. Check the Sentiment and Feature Area columns in Inbox to confirm the results.',
                },
                {
                  step: '04',
                  title: 'Cluster into themes',
                  body: 'Navigate to Themes and click Cluster Feedback. LOOP will group all items into named themes in seconds. Re-run whenever you have added new feedback.',
                },
                {
                  step: '05',
                  title: 'Ask a question',
                  body: 'Open Ask LOOP and type any question — "What are users most frustrated about?" or "Which feature has the most complaints this month?" — and get a grounded, cited answer.',
                },
                {
                  step: '06',
                  title: 'Generate a report',
                  body: 'Go to Reports, pick a date range, and click Generate Report. Download as JSON or use your browser\'s Print → Save as PDF for a formatted document.',
                },
              ].map(s => (
                <div key={s.step} className="flex gap-5">
                  <div className="w-8 h-8 shrink-0 bg-[#1F1F1F] border border-[#2A2A2A] rounded-full flex items-center justify-center text-[11px] font-bold text-[#71717A] font-mono">
                    {s.step}
                  </div>
                  <div className="pt-0.5">
                    <h3 className="text-sm font-semibold text-[#FAFAFA] mb-1.5">{s.title}</h3>
                    <p className="text-sm text-[#A1A1AA] leading-relaxed">{s.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ── Contact Support ── */}
          <section id="support" className="scroll-mt-28">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 bg-[#131313] border border-[#2A2A2A] rounded-[10px] flex items-center justify-center">
                <Mail className="w-4 h-4 text-[#A1A1AA]" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">Contact Support</h2>
            </div>
            <p className="text-[#A1A1AA] leading-relaxed mb-8">
              Our team is here to help. Reach out through any of the channels below and we'll respond within one business day.
            </p>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { title: 'Email',    value: 'support@loop.ai',          note: 'Response within 24 h' },
                { title: 'Chat',     value: 'In-app chat widget',        note: 'Available on Growth & Enterprise' },
                { title: 'Status',   value: 'status.loop.ai',            note: 'Real-time uptime & incidents' },
              ].map(c => (
                <div key={c.title} className="bg-[#131313] border border-[#2A2A2A] rounded-[14px] p-5">
                  <p className="text-[10px] font-medium uppercase tracking-widest text-[#71717A] mb-2">{c.title}</p>
                  <p className="text-sm font-medium text-[#FAFAFA] mb-1">{c.value}</p>
                  <p className="text-xs text-[#71717A]">{c.note}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom nav */}
          <div className="border-t border-[#181818] pt-8 flex items-center justify-between text-sm">
            <Link href="/" className="flex items-center gap-2 text-[#71717A] hover:text-[#FAFAFA] transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back to home
            </Link>
            <Link href="/signup" className="bg-[#FAFAFA] text-[#0A0A0A] font-medium rounded-[10px] px-4 py-2 text-sm hover:opacity-90 transition-opacity">
              Start for free
            </Link>
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-[#0A0A0A] border-t border-[#181818] py-10 px-6 mt-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="text-[#71717A] text-xs">© {new Date().getFullYear()} LOOP. All rights reserved.</p>
          <div className="flex items-center gap-6 text-sm">
            <Link href="/docs" className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Docs</Link>
            <Link href="/blog" className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Blog</Link>
            <Link href="/login" className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Log in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
