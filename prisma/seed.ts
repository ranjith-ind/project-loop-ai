import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function generateSimpleEmbedding(text: string): number[] {
  const normalized = text.toLowerCase().replace(/[^\w\s]/g, '');
  const words = normalized.split(/\s+/).filter(Boolean);
  const vector = new Array(128).fill(0);
  for (const word of words) {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = (hash << 5) - hash + word.charCodeAt(i);
      hash |= 0;
    }
    const index = Math.abs(hash) % 128;
    vector[index] += 1;
  }
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (magnitude === 0) return vector;
  return vector.map(val => val / magnitude);
}

function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

function getRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const companies = [
  'TechFlow Inc', 'DataStream Co', 'CloudBase Ltd', 'Nexus Systems', 'Orbital SaaS',
  'Pinnacle Tech', 'Vertex Analytics', 'Momentum Labs', 'Catalyst Corp', 'Apex Digital',
  'Nova Systems', 'Pulse CRM', 'Stride Software', 'Summit Tech', 'Zenith Platforms'
];

const countries = [
  'United States', 'United Kingdom', 'Germany', 'France', 'Canada', 'Australia',
  'Japan', 'Brazil', 'India', 'Netherlands', 'Sweden', 'Singapore'
];

const channels = [
  'Support ticket', 'App store review', 'NPS survey', 'Sales call note',
  'Community post', 'G2 Review', 'Twitter/X'
];

const customerLabels = ['Enterprise', 'Mid-Market', 'SMB', 'Trial'];

const FEATURE_AREAS = ['Onboarding', 'UI & Usability', 'Billing & Subscriptions', 'Performance & Latency', 'Integrations & API', 'Security & SSO', 'General'];

const templates = [
  // Onboarding
  { content: 'The onboarding flow is incredibly confusing. Spent 2 hours trying to invite team members.', sentiment: 'NEG', score: -0.8, featureArea: 'Onboarding', priority: 'HIGH' },
  { content: 'Onboarding was seamless. From signup to first insight in under 10 minutes.', sentiment: 'POS', score: 0.9, featureArea: 'Onboarding', priority: 'LOW' },
  { content: 'The getting started guide is helpful but lacks video tutorials.', sentiment: 'NEU', score: 0.0, featureArea: 'Onboarding', priority: 'LOW' },
  { content: 'New team members struggle with the initial setup. Needs better documentation.', sentiment: 'NEG', score: -0.5, featureArea: 'Onboarding', priority: 'MEDIUM' },
  { content: 'Just migrated from a competitor and the import process was completely painless.', sentiment: 'POS', score: 0.85, featureArea: 'Onboarding', priority: 'LOW' },
  // UI & Usability
  { content: 'The new analytics dashboard is absolutely stunning. Best SaaS UI I have used.', sentiment: 'POS', score: 0.95, featureArea: 'UI & Usability', priority: 'LOW' },
  { content: 'Search functionality does not support boolean operators. Hard to find things.', sentiment: 'NEG', score: -0.5, featureArea: 'UI & Usability', priority: 'MEDIUM' },
  { content: 'Data export creates malformed CSV files when content contains commas.', sentiment: 'NEG', score: -0.6, featureArea: 'UI & Usability', priority: 'MEDIUM' },
  { content: 'Would love drag and drop for custom dashboard widgets.', sentiment: 'NEU', score: 0.1, featureArea: 'UI & Usability', priority: 'MEDIUM' },
  { content: 'The mobile web experience needs significant polish on tablet landscape mode.', sentiment: 'NEU', score: -0.2, featureArea: 'UI & Usability', priority: 'LOW' },
  // Billing & Subscriptions
  { content: 'The billing portal is broken on Firefox. Cannot download invoices.', sentiment: 'NEG', score: -0.7, featureArea: 'Billing & Subscriptions', priority: 'HIGH' },
  { content: 'Charged twice this month. Support has not responded in 5 days.', sentiment: 'NEG', score: -0.9, featureArea: 'Billing & Subscriptions', priority: 'CRITICAL' },
  { content: 'Pricing tiers are confusing. Hard to know which plan fits our use case.', sentiment: 'NEU', score: -0.1, featureArea: 'Billing & Subscriptions', priority: 'MEDIUM' },
  { content: 'Annual billing discount is very fair. Happy to commit for a year.', sentiment: 'POS', score: 0.7, featureArea: 'Billing & Subscriptions', priority: 'LOW' },
  // Performance & Latency
  { content: 'Dashboard loading time is 8 to 10 seconds on average. Completely unacceptable.', sentiment: 'NEG', score: -0.9, featureArea: 'Performance & Latency', priority: 'CRITICAL' },
  { content: 'Reports take 30+ seconds to load. Unacceptable for enterprise usage.', sentiment: 'NEG', score: -0.8, featureArea: 'Performance & Latency', priority: 'CRITICAL' },
  { content: 'Performance is blazing fast even with our 100k record dataset. Very impressed.', sentiment: 'POS', score: 0.9, featureArea: 'Performance & Latency', priority: 'LOW' },
  { content: 'API response times have improved significantly this quarter.', sentiment: 'POS', score: 0.75, featureArea: 'Performance & Latency', priority: 'LOW' },
  // Integrations & API
  { content: 'API rate limits are far too restrictive for enterprise plans. Hitting 429 errors.', sentiment: 'NEG', score: -0.8, featureArea: 'Integrations & API', priority: 'CRITICAL' },
  { content: 'Webhook delivery is unreliable. Missing 30% of events.', sentiment: 'NEG', score: -0.85, featureArea: 'Integrations & API', priority: 'HIGH' },
  { content: 'The Zapier integration saved our team 3 hours of manual work daily.', sentiment: 'POS', score: 0.9, featureArea: 'Integrations & API', priority: 'LOW' },
  { content: 'Would love a native Salesforce integration. Currently exporting and importing manually.', sentiment: 'NEU', score: 0.1, featureArea: 'Integrations & API', priority: 'MEDIUM' },
  { content: 'API documentation is improving but pagination examples are still unclear.', sentiment: 'NEU', score: -0.1, featureArea: 'Integrations & API', priority: 'MEDIUM' },
  // Security & SSO
  { content: 'SSO integration with Okta is failing silently. No proper error messages.', sentiment: 'NEG', score: -0.85, featureArea: 'Security & SSO', priority: 'CRITICAL' },
  { content: 'Two-factor authentication setup is confusing and QR code does not render on mobile.', sentiment: 'NEG', score: -0.7, featureArea: 'Security & SSO', priority: 'HIGH' },
  { content: 'Team permissions are all or nothing. We need granular permissions per feature.', sentiment: 'NEG', score: -0.6, featureArea: 'Security & SSO', priority: 'HIGH' },
  { content: 'Security audit found no issues. The access controls are enterprise-grade.', sentiment: 'POS', score: 0.8, featureArea: 'Security & SSO', priority: 'LOW' },
  { content: 'We need SOC 2 Type II certification before we can expand our enterprise rollout.', sentiment: 'NEU', score: 0.0, featureArea: 'Security & SSO', priority: 'HIGH' },
  // General
  { content: 'Your support team responded in under 5 minutes and solved my problem completely.', sentiment: 'POS', score: 0.95, featureArea: 'General', priority: 'LOW' },
  { content: 'Response time from support is averaging 48 hours. Unacceptable for enterprise.', sentiment: 'NEG', score: -0.9, featureArea: 'General', priority: 'HIGH' },
  { content: 'Would love a public roadmap where customers can upvote features.', sentiment: 'NEU', score: 0.2, featureArea: 'General', priority: 'LOW' },
];

async function main() {
  console.log('Clearing existing data...');
  await prisma.auditLog.deleteMany();
  await prisma.report.deleteMany();
  await prisma.invitation.deleteMany();
  await prisma.feedbackTheme.deleteMany();
  await prisma.theme.deleteMany();
  await prisma.embedding.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.user.deleteMany();
  await prisma.workspace.deleteMany();

  console.log('Creating workspace...');
  const workspace = await prisma.workspace.create({
    data: {
      name: 'Acme Corp',
      slug: 'acme-corp',
      plan: 'PRO',
    },
  });

  console.log('Creating users...');
  const passwordHash = await bcrypt.hash('password123', 12);
  const users = await Promise.all([
    prisma.user.create({ data: { name: 'Alex Rivera', email: 'admin@acme.com', passwordHash, role: 'ADMIN', workspaceId: workspace.id } }),
    prisma.user.create({ data: { name: 'Sam Chen', email: 'analyst@acme.com', passwordHash, role: 'ANALYST', workspaceId: workspace.id } }),
    prisma.user.create({ data: { name: 'Jordan Lee', email: 'viewer@acme.com', passwordHash, role: 'VIEWER', workspaceId: workspace.id } }),
  ]);
  const adminId = users[0].id;

  console.log('Creating themes...');
  const themeNames = [
    ...FEATURE_AREAS,
    'Mobile Experience', 'Feature Requests', 'Documentation'
  ];
  
  const themes = await Promise.all(
    themeNames.map(name => prisma.theme.create({
      data: { name, description: `Feedback related to ${name}`, workspaceId: workspace.id }
    }))
  );

  const themeMap = themes.reduce((acc, theme) => {
    acc[theme.name] = theme.id;
    return acc;
  }, {} as Record<string, string>);

  console.log('Generating 200 feedback items...');
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const now = new Date();

  for (let i = 0; i < 200; i++) {
    const template = getRandom(templates);
    const channel = getRandom(channels);
    const company = getRandom(companies);
    const country = getRandom(countries);
    const status = getRandom(['NEW', 'REVIEWED', 'ACTIONED']);
    const customerLabel = getRandom(customerLabels);
    
    const uniqueSuffix = ` [Ref: ${Math.random().toString(36).substring(7)}]`;
    const feedbackContent = template.content + (i > 30 ? uniqueSuffix : '');
    
    const feedback = await prisma.feedback.create({
      data: {
        content: feedbackContent,
        channel,
        company,
        country,
        priority: template.priority,
        sentiment: template.sentiment,
        sentimentScore: template.score,
        status,
        featureArea: template.featureArea,
        rationale: `Classified based on keywords matching ${template.featureArea}`,
        customerLabel,
        sourceRef: `REF-${1000 + i}`,
        workspaceId: workspace.id,
        createdAt: randomDate(ninetyDaysAgo, now),
        tags: JSON.stringify([template.featureArea, template.sentiment]),
      }
    });

    const vector = generateSimpleEmbedding(feedbackContent);
    await prisma.embedding.create({
      data: {
        feedbackId: feedback.id,
        vectorJson: JSON.stringify(vector),
      }
    });

    if (themeMap[template.featureArea]) {
      await prisma.feedbackTheme.create({
        data: {
          feedbackId: feedback.id,
          themeId: themeMap[template.featureArea],
          confidence: 0.85 + (Math.random() * 0.14) 
        }
      });
    }
  }

  console.log('Creating audit logs...');
  for (let i = 0; i < 5; i++) {
    await prisma.auditLog.create({
      data: {
        action: 'EXPORT_DATA',
        entityType: 'FEEDBACK',
        userId: adminId,
        workspaceId: workspace.id,
        metadata: JSON.stringify({ format: 'CSV', count: Math.floor(Math.random() * 100) }),
        createdAt: randomDate(ninetyDaysAgo, now)
      }
    });
  }

  console.log('Creating reports...');
  await prisma.report.create({
    data: {
      title: 'Q1 Product Feedback Analysis',
      periodStart: ninetyDaysAgo,
      periodEnd: now,
      contentJson: JSON.stringify({ summary: "Users love the UI but have issues with performance." }),
      generatedById: adminId,
      workspaceId: workspace.id
    }
  });
  await prisma.report.create({
    data: {
      title: 'Mobile App Beta Feedback',
      periodStart: ninetyDaysAgo,
      periodEnd: now,
      contentJson: JSON.stringify({ summary: "Beta testers reported several crashes on iOS." }),
      generatedById: users[1].id,
      workspaceId: workspace.id
    }
  });

  console.log('Creating invitations...');
  await prisma.invitation.create({
    data: {
      email: 'pending1@acme.com',
      role: 'ANALYST',
      token: randomUUID(),
      expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), 
      invitedById: adminId,
      workspaceId: workspace.id
    }
  });
  await prisma.invitation.create({
    data: {
      email: 'pending2@acme.com',
      role: 'VIEWER',
      token: randomUUID(),
      expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      invitedById: adminId,
      workspaceId: workspace.id
    }
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
