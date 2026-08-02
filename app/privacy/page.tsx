import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy — LOOP AI',
  description: 'How LOOP collects, uses, and protects your data.',
};

const sections = [
  {
    title: '1. Information we collect',
    body: [
      'Account information: When you register, we collect your name, email address, and encrypted password. We do not store plaintext passwords.',
      'Workspace data: Feedback items, themes, reports, and any content you upload or create inside LOOP are stored securely and associated with your workspace.',
      'Usage data: We collect anonymised usage metrics (page views, feature interactions) to improve the product. This data cannot be linked back to individual users.',
      'Communications: If you contact our support team, we retain correspondence to resolve your query and improve our service.',
    ],
  },
  {
    title: '2. How we use your information',
    body: [
      'To provide and operate the LOOP platform on your behalf.',
      'To send transactional emails (password resets, invitation links). We do not send unsolicited marketing emails without your consent.',
      'To analyse aggregate, anonymised usage patterns and improve the product.',
      'To comply with legal obligations where required.',
    ],
  },
  {
    title: '3. Data sharing',
    body: [
      'We do not sell, rent, or trade your personal data to third parties.',
      'We use Google Gemini AI APIs to process feedback content for classification and summarisation. Data sent to these APIs is subject to Google\'s privacy terms. We do not send personally identifiable information to AI APIs unless it is part of feedback content you explicitly upload.',
      'We may share data with service providers (hosting, error monitoring) strictly for the purpose of operating the platform under data processing agreements.',
    ],
  },
  {
    title: '4. Data retention',
    body: [
      'Workspace data is retained for the lifetime of your account. You can delete individual items, themes, or your entire workspace at any time from Settings.',
      'Audit logs are retained for 90 days and then automatically purged.',
      'If you close your account, all associated data is permanently deleted within 30 days.',
    ],
  },
  {
    title: '5. Security',
    body: [
      'Passwords are hashed using bcrypt with a per-request salt. We never store or log plaintext credentials.',
      'All data is transmitted over TLS. Session tokens are stored in HttpOnly cookies.',
      'Access to production data is restricted to authorised engineers and is subject to audit logging.',
    ],
  },
  {
    title: '6. Your rights',
    body: [
      'You have the right to access, correct, or delete your personal data at any time.',
      'You may export all your workspace data as CSV or JSON from the Analytics and Reports pages.',
      'To request full account deletion or a data export, email us at privacy@loop.ai.',
    ],
  },
  {
    title: '7. Changes to this policy',
    body: [
      'We may update this policy from time to time. When we do, we will update the "Last updated" date at the top of this page and, for material changes, notify registered users by email.',
    ],
  },
  {
    title: '8. Contact',
    body: [
      'For privacy-related questions, contact our Data Protection team at privacy@loop.ai.',
    ],
  },
];

export default function PrivacyPage() {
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
        <div className="mb-12">
          <p className="text-[10px] font-medium uppercase tracking-widest text-[#71717A] mb-4">Legal</p>
          <h1 className="text-4xl font-semibold tracking-tight mb-3">Privacy Policy</h1>
          <p className="text-xs text-[#71717A]">Last updated: July 27, 2026</p>
        </div>

        <div className="space-y-10">
          {sections.map(s => (
            <section key={s.title}>
              <h2 className="text-base font-semibold text-[#FAFAFA] mb-4">{s.title}</h2>
              <ul className="space-y-3">
                {s.body.map((line, i) => (
                  <li key={i} className="flex gap-3 text-sm text-[#A1A1AA] leading-relaxed">
                    <span className="text-[#3B3B3B] shrink-0 mt-1.5">–</span>
                    {line}
                  </li>
                ))}
              </ul>
            </section>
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
