import { NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';

const SAMPLE_FEEDBACK = [
  // Negative
  { content: 'The API rate limiting is too aggressive. We hit limits every hour during normal usage.', sentiment: 'NEG', score: -0.7, channel: 'Support ticket', featureArea: 'Integrations & API', priority: 'HIGH', company: 'TechFlow Inc', country: 'United States' },
  { content: 'Cannot figure out how to export data to CSV. The button exists but does nothing.', sentiment: 'NEG', score: -0.6, channel: 'G2 Review', featureArea: 'UI & Usability', priority: 'MEDIUM', company: 'DataStream Co', country: 'United Kingdom' },
  { content: 'Billing charged twice this month. Support has not responded in 5 days.', sentiment: 'NEG', score: -0.9, channel: 'Support ticket', featureArea: 'Billing & Subscriptions', priority: 'CRITICAL', company: 'Nexus Systems', country: 'Germany' },
  { content: 'The mobile app is basically unusable on tablet. Everything is squished and unreadable.', sentiment: 'NEG', score: -0.7, channel: 'App store review', featureArea: 'UI & Usability', priority: 'HIGH', company: 'Orbital SaaS', country: 'Canada' },
  { content: 'SSO keeps logging us out every 30 minutes. Our IT team is extremely frustrated.', sentiment: 'NEG', score: -0.85, channel: 'Support ticket', featureArea: 'Security & SSO', priority: 'CRITICAL', company: 'Pinnacle Tech', country: 'France' },
  { content: 'The onboarding flow is confusing. New team members take days to get oriented.', sentiment: 'NEG', score: -0.6, channel: 'NPS survey', featureArea: 'Onboarding', priority: 'HIGH', company: 'BrightPath LLC', country: 'Australia' },
  { content: 'Reports take 30+ seconds to load. This is unacceptable for our enterprise usage.', sentiment: 'NEG', score: -0.75, channel: 'Support ticket', featureArea: 'Performance & Latency', priority: 'CRITICAL', company: 'Summit Corp', country: 'United States' },
  // Positive
  { content: 'Absolutely love the new AI classification. It is incredibly accurate on our niche product feedback.', sentiment: 'POS', score: 0.9, channel: 'NPS survey', featureArea: 'UI & Usability', priority: 'LOW', company: 'Vertex Analytics', country: 'Australia' },
  { content: 'The dashboard redesign is stunning. Our exec team was genuinely impressed.', sentiment: 'POS', score: 0.85, channel: 'G2 Review', featureArea: 'UI & Usability', priority: 'LOW', company: 'Momentum Labs', country: 'India' },
  { content: 'Onboarding process was incredibly smooth. We were fully set up in under an hour.', sentiment: 'POS', score: 0.9, channel: 'NPS survey', featureArea: 'Onboarding', priority: 'LOW', company: 'Catalyst Corp', country: 'Netherlands' },
  { content: 'The Zapier integration is exactly what we needed. Saved us 4+ hours of manual work weekly.', sentiment: 'POS', score: 0.8, channel: 'Community post', featureArea: 'Integrations & API', priority: 'LOW', company: 'Apex Digital', country: 'Sweden' },
  { content: 'Customer support replied within minutes and resolved our issue completely. Gold standard.', sentiment: 'POS', score: 0.95, channel: 'Support ticket', featureArea: 'Onboarding', priority: 'LOW', company: 'Nova Systems', country: 'Singapore' },
  { content: 'Performance is blazing fast even with our 100k record dataset. Very impressed.', sentiment: 'POS', score: 0.88, channel: 'G2 Review', featureArea: 'Performance & Latency', priority: 'LOW', company: 'Quantis AI', country: 'United States' },
  { content: 'Best analytics SaaS we have used. The sentiment trends save us 10 hours a week.', sentiment: 'POS', score: 0.92, channel: 'NPS survey', featureArea: 'UI & Usability', priority: 'LOW', company: 'Lyra Ventures', country: 'Canada' },
  // Neutral
  { content: 'Would love Salesforce integration. We currently export and import manually which is tedious.', sentiment: 'NEU', score: 0.1, channel: 'Community post', featureArea: 'Integrations & API', priority: 'MEDIUM', company: 'Pulse CRM', country: 'United States' },
  { content: 'The pricing tiers are a bit confusing. Hard to know which plan fits our use case.', sentiment: 'NEU', score: -0.1, channel: 'Sales call note', featureArea: 'Billing & Subscriptions', priority: 'MEDIUM', company: 'Stride Software', country: 'United Kingdom' },
  { content: 'Documentation is okay but the API reference could use more real-world examples.', sentiment: 'NEU', score: 0.0, channel: 'Community post', featureArea: 'Integrations & API', priority: 'LOW', company: 'Summit Tech', country: 'Germany' },
  { content: 'Will you ever add a native mobile app? The web app works but we would love native.', sentiment: 'NEU', score: 0.15, channel: 'NPS survey', featureArea: 'UI & Usability', priority: 'LOW', company: 'Zenith Platforms', country: 'Japan' },
  { content: 'The analytics are good but we would love custom dashboard widgets we can drag and drop.', sentiment: 'NEU', score: 0.1, channel: 'G2 Review', featureArea: 'UI & Usability', priority: 'MEDIUM', company: 'TechFlow Inc', country: 'Brazil' },
  { content: 'Security audit found no issues but we want SOC 2 Type II certification before expanding.', sentiment: 'NEU', score: 0.05, channel: 'Support ticket', featureArea: 'Security & SSO', priority: 'HIGH', company: 'Meridian Bank', country: 'United States' },
];

export async function POST() {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  try {
    const existingThemes = await db.theme.findMany({
      where: { workspaceId: session!.workspaceId },
    });
    const themeMap = new Map(existingThemes.map((t) => [t.name, t.id]));

    let created = 0;
    for (const sample of SAMPLE_FEEDBACK) {
      const feedback = await db.feedback.create({
        data: {
          content: sample.content,
          channel: sample.channel,
          customerLabel: 'Enterprise Customer',
          company: sample.company,
          country: sample.country,
          sentiment: sample.sentiment,
          sentimentScore: sample.score,
          status: 'NEW',
          featureArea: sample.featureArea,
          priority: sample.priority,
          rationale: `Simulated: Customer expressed ${sample.sentiment === 'POS' ? 'positive' : sample.sentiment === 'NEG' ? 'negative' : 'neutral'} sentiment about ${sample.featureArea}.`,
          sourceRef: `SIM-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          workspaceId: session!.workspaceId,
          createdAt: new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000),
        },
      });

      // Create/attach theme
      const themeName = sample.featureArea;
      let themeId = themeMap.get(themeName);
      if (!themeId) {
        const theme = await db.theme.create({
          data: {
            name: themeName,
            description: `Auto-clustered theme for ${themeName}`,
            workspaceId: session!.workspaceId,
          },
        });
        themeId = theme.id;
        themeMap.set(themeName, themeId);
      }

      await db.feedbackTheme.create({
        data: { feedbackId: feedback.id, themeId, confidence: 0.9 },
      });

      created++;
    }

    return NextResponse.json({
      success: true,
      created,
      message: `Added ${created} simulated feedback items across all sentiment categories`,
    });
  } catch (error: any) {
    console.error('[POST /api/insights/simulate]', error);
    return NextResponse.json({ error: error.message || 'Simulation failed' }, { status: 500 });
  }
}
