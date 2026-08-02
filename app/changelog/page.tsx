import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Changelog — LOOP AI',
  description: 'Product updates, improvements, and new features shipped by the LOOP team.',
};

const releases = [
  {
    version: '1.4.0',
    date: 'July 27, 2026',
    badge: 'Latest',
    changes: [
      { type: 'new',  text: 'Ask LOOP: grounded Q&A with cited feedback sources via RAG pipeline.' },
      { type: 'new',  text: 'Analytics CSV export — download any date range as a spreadsheet.' },
      { type: 'new',  text: 'Dashboard "By Channel" card now renders live workspace data.' },
      { type: 'fix',  text: 'Sentiment trend indicators on Dashboard now use real weekly growth data.' },
      { type: 'fix',  text: 'avgSentimentScore formatted to 2 decimal places throughout.' },
    ],
  },
  {
    version: '1.3.0',
    date: 'July 10, 2026',
    badge: null,
    changes: [
      { type: 'new',  text: 'Theme Clustering: one-click AI grouping with duplicate-safe upsert.' },
      { type: 'new',  text: 'VoC Reports: generate and download in Markdown or JSON.' },
      { type: 'new',  text: 'Audit Logs page with filterable, paginated event trail and CSV export.' },
      { type: 'impr', text: 'Analytics queries rewritten to use DB-level GROUP BY — no more full table scans.' },
    ],
  },
  {
    version: '1.2.0',
    date: 'June 22, 2026',
    badge: null,
    changes: [
      { type: 'new',  text: 'Bulk actions in Inbox: archive, delete, or change status for multiple items at once.' },
      { type: 'new',  text: 'CSV Import: upload historical feedback with automatic AI classification.' },
      { type: 'new',  text: 'Inline status updates without leaving the Inbox list view.' },
      { type: 'fix',  text: 'Pagination and search state preserved after every bulk action.' },
    ],
  },
  {
    version: '1.1.0',
    date: 'June 8, 2026',
    badge: null,
    changes: [
      { type: 'new',  text: 'Role-based access control: Admin, Analyst, and Viewer roles enforced on every API route.' },
      { type: 'new',  text: 'Workspace isolation: all queries scoped to session workspaceId.' },
      { type: 'new',  text: 'Invite members via magic link token. Pending invitations panel.' },
      { type: 'impr', text: 'Password hashing upgraded to bcrypt with per-request salt.' },
    ],
  },
  {
    version: '1.0.0',
    date: 'May 26, 2026',
    badge: 'Initial release',
    changes: [
      { type: 'new', text: 'Feedback Inbox with add, edit, delete, filter, search, and pagination.' },
      { type: 'new', text: 'AI sentiment classification and feature-area tagging on every item.' },
      { type: 'new', text: 'Dashboard with KPI cards, volume chart, sentiment breakdown, and top complaints.' },
      { type: 'new', text: 'Authentication: register, login, logout, change password.' },
    ],
  },
];

const badgeStyle: Record<string, string> = {
  new:  'text-[#16A34A] bg-[#16A34A]/10 border border-[#16A34A]/20',
  fix:  'text-[#D97706] bg-[#D97706]/10 border border-[#D97706]/20',
  impr: 'text-[#A1A1AA] bg-[#2A2A2A] border border-[#3B3B3B]',
};

const badgeLabel: Record<string, string> = {
  new:  'New',
  fix:  'Fix',
  impr: 'Improved',
};

export default function ChangelogPage() {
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

      <main className="max-w-3xl mx-auto px-6 py-20">

        <div className="mb-14">
          <p className="text-[10px] font-medium uppercase tracking-widest text-[#71717A] mb-4">Changelog</p>
          <h1 className="text-4xl font-semibold tracking-tight mb-4">What's new in LOOP</h1>
          <p className="text-[#A1A1AA] leading-relaxed">
            All notable changes, improvements, and fixes — newest first.
          </p>
        </div>

        {/* Timeline */}
        <div className="relative space-y-12">
          {/* Vertical line */}
          <div className="absolute left-[3.25rem] top-2 bottom-2 w-px bg-[#2A2A2A]" />

          {releases.map((release) => (
            <div key={release.version} className="flex gap-8">
              {/* Version dot + label */}
              <div className="flex flex-col items-center shrink-0 w-16 pt-0.5">
                <div className="w-3 h-3 rounded-full bg-[#3B3B3B] border-2 border-[#0A0A0A] ring-2 ring-[#2A2A2A] z-10" />
              </div>

              {/* Content */}
              <div className="flex-1 pb-2">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <span className="font-mono text-sm font-semibold text-[#FAFAFA]">v{release.version}</span>
                  {release.badge && (
                    <span className="text-[10px] font-medium uppercase tracking-widest bg-[#FAFAFA] text-[#0A0A0A] px-2 py-0.5 rounded-full">
                      {release.badge}
                    </span>
                  )}
                  <span className="text-xs text-[#71717A]">{release.date}</span>
                </div>

                <div className="bg-[#131313] border border-[#1F1F1F] rounded-[14px] p-5 space-y-3">
                  {release.changes.map((c, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 mt-0.5 ${badgeStyle[c.type]}`}>
                        {badgeLabel[c.type]}
                      </span>
                      <p className="text-sm text-[#A1A1AA] leading-relaxed">{c.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 border-t border-[#181818] pt-8">
          <Link href="/" className="flex items-center gap-2 text-sm text-[#71717A] hover:text-[#FAFAFA] transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to home
          </Link>
        </div>
      </main>

      <footer className="bg-[#0A0A0A] border-t border-[#181818] py-10 px-6 mt-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="text-[#71717A] text-xs">© {new Date().getFullYear()} LOOP. All rights reserved.</p>
          <div className="flex items-center gap-6 text-sm">
            <Link href="/docs"    className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Docs</Link>
            <Link href="/blog"    className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Blog</Link>
            <Link href="/privacy" className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Privacy</Link>
            <Link href="/terms"   className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
