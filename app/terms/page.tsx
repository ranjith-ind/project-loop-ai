import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Terms of Service — LOOP AI',
  description: 'Terms governing your use of the LOOP AI platform.',
};

const sections = [
  {
    title: '1. Acceptance of terms',
    body: [
      'By creating an account or using the LOOP platform ("Service"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree, do not use the Service.',
      'We may update these Terms from time to time. Continued use of the Service after changes are posted constitutes acceptance of the revised Terms.',
    ],
  },
  {
    title: '2. Use of the service',
    body: [
      'You must be at least 16 years old to use LOOP. By registering, you represent that you meet this requirement.',
      'You are responsible for all activity that occurs under your account. Keep your credentials secure and notify us immediately at security@loop.ai if you suspect unauthorised access.',
      'You may not use the Service for any unlawful purpose, or in any way that could damage, disable, or impair the platform.',
      'Automated scraping, crawling, or reverse-engineering of the Service is prohibited without prior written consent.',
    ],
  },
  {
    title: '3. Your content',
    body: [
      'You retain ownership of all feedback data, reports, and other content you upload or create within the Service ("Your Content").',
      'By using the Service, you grant LOOP a limited licence to process and analyse Your Content solely for the purpose of providing the Service to you.',
      'You are solely responsible for ensuring Your Content does not violate applicable laws, third-party rights, or our Acceptable Use Policy.',
    ],
  },
  {
    title: '4. Intellectual property',
    body: [
      'The LOOP platform, including its design, code, models, and documentation, is the exclusive property of LOOP and its licensors.',
      'Nothing in these Terms transfers any intellectual property rights to you. You receive a limited, non-exclusive, non-transferable licence to access and use the Service.',
    ],
  },
  {
    title: '5. AI-generated content',
    body: [
      'The Service uses large language models to generate classifications, summaries, and answers. These outputs are provided for informational purposes only.',
      'LOOP does not guarantee the accuracy, completeness, or fitness for any particular purpose of AI-generated content. You are solely responsible for decisions made based on AI outputs.',
      'AI outputs should be reviewed by a qualified human before being used for any business-critical decision.',
    ],
  },
  {
    title: '6. Workspace and team accounts',
    body: [
      'The Workspace owner is responsible for all activity within their workspace, including actions taken by invited members.',
      'You are responsible for managing member roles and revoking access when appropriate. LOOP is not liable for actions taken by former members whose access was not revoked.',
    ],
  },
  {
    title: '7. Service availability',
    body: [
      'We aim for high availability but do not guarantee uninterrupted access to the Service. Scheduled and emergency maintenance may cause temporary downtime.',
      'We are not liable for any loss arising from periods of unavailability.',
    ],
  },
  {
    title: '8. Limitation of liability',
    body: [
      'To the maximum extent permitted by law, LOOP is not liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits or data.',
      'Our total liability to you for any claim arising under these Terms shall not exceed the amount you paid for the Service in the 12 months preceding the claim.',
    ],
  },
  {
    title: '9. Termination',
    body: [
      'You may close your account at any time from the Settings page. We will delete your data within 30 days.',
      'We may suspend or terminate your account if you breach these Terms, with or without notice depending on the severity of the breach.',
    ],
  },
  {
    title: '10. Governing law',
    body: [
      'These Terms are governed by the laws of the jurisdiction in which LOOP is incorporated, without regard to conflict-of-law principles.',
      'Any disputes shall be resolved exclusively in the courts of that jurisdiction.',
    ],
  },
  {
    title: '11. Contact',
    body: [
      'For questions about these Terms, contact us at legal@loop.ai.',
    ],
  },
];

export default function TermsPage() {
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
          <h1 className="text-4xl font-semibold tracking-tight mb-3">Terms of Service</h1>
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
