import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const theme = await db.theme.findFirst({
      where: { id: params.id, workspaceId: session.workspaceId },
    });
    if (!theme) {
      return NextResponse.json({ error: 'Theme not found' }, { status: 404 });
    }

    // Query all linked feedbacks
    const feedbackThemes = await db.feedbackTheme.findMany({
      where: { themeId: params.id },
      include: {
        feedback: {
          select: {
            id: true,
            content: true,
            channel: true,
            sentiment: true,
            sentimentScore: true,
            priority: true,
            customerLabel: true,
            company: true,
            country: true,
            featureArea: true,
            createdAt: true,
          },
        },
      },
    });

    const feedbacks = feedbackThemes.map(ft => ({
      ...ft.feedback,
      confidence: ft.confidence,
    }));

    const total = feedbacks.length;

    // Recent Feedback: latest 10
    const recentFeedback = [...feedbacks]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 10);

    // Top Complaints: lowest sentimentScore (negative)
    const topComplaints = [...feedbacks]
      .filter(f => f.sentiment === 'NEG')
      .sort((a, b) => a.sentimentScore - b.sentimentScore)
      .slice(0, 5);

    // Top Positive: highest sentimentScore (positive)
    const topPositive = [...feedbacks]
      .filter(f => f.sentiment === 'POS')
      .sort((a, b) => b.sentimentScore - a.sentimentScore)
      .slice(0, 5);

    // Timeline (last 30 days)
    const timelineMap = new Map<string, number>();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      timelineMap.set(d.toISOString().split('T')[0], 0);
    }
    feedbacks.forEach(f => {
      const dateStr = f.createdAt.toISOString().split('T')[0];
      if (timelineMap.has(dateStr)) {
        timelineMap.set(dateStr, timelineMap.get(dateStr)! + 1);
      }
    });
    const timeline = Array.from(timelineMap.entries()).map(([date, count]) => ({
      date,
      count,
    }));

    // Related Themes: themes that share feedback items
    const feedbackIds = feedbacks.map(f => f.id);
    const sharedRelations = await db.feedbackTheme.findMany({
      where: {
        feedbackId: { in: feedbackIds },
        themeId: { not: params.id },
        theme: { workspaceId: session.workspaceId },
      },
      include: {
        theme: {
          select: { id: true, name: true },
        },
      },
    });

    const themeCoOccurrences = new Map<string, { id: string; name: string; count: number }>();
    sharedRelations.forEach(rel => {
      const key = rel.themeId;
      if (themeCoOccurrences.has(key)) {
        themeCoOccurrences.get(key)!.count++;
      } else {
        themeCoOccurrences.set(key, { id: rel.theme.id, name: rel.theme.name, count: 1 });
      }
    });

    const relatedThemes = Array.from(themeCoOccurrences.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Primary Feature Area (most frequent)
    const featureAreasMap = new Map<string, number>();
    feedbacks.forEach(f => {
      if (f.featureArea) {
        featureAreasMap.set(f.featureArea, (featureAreasMap.get(f.featureArea) || 0) + 1);
      }
    });
    const primaryFeatureArea = Array.from(featureAreasMap.entries())
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'General';

    // Sentiment breakdown
    let posCount = 0;
    let negCount = 0;
    let neuCount = 0;
    feedbacks.forEach(f => {
      if (f.sentiment === 'POS') posCount++;
      else if (f.sentiment === 'NEG') negCount++;
      else neuCount++;
    });

    // Trend calculations (last 7 days vs previous 7 days)
    const now = Date.now();
    const last7DaysStart = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const prev7DaysStart = new Date(now - 14 * 24 * 60 * 60 * 1000);

    let last7DaysCount = 0;
    let prev7DaysCount = 0;

    feedbacks.forEach(f => {
      if (f.createdAt >= last7DaysStart) {
        last7DaysCount++;
      } else if (f.createdAt >= prev7DaysStart) {
        prev7DaysCount++;
      }
    });

    const weeklyGrowth = prev7DaysCount > 0 
      ? Math.round(((last7DaysCount - prev7DaysCount) / prev7DaysCount) * 100) 
      : last7DaysCount > 0 ? 100 : 0;

    return NextResponse.json({
      theme: {
        id: theme.id,
        name: theme.name,
        description: theme.description,
        createdAt: theme.createdAt,
      },
      stats: {
        total,
        posPercent: total ? Math.round((posCount / total) * 100) : 0,
        negPercent: total ? Math.round((negCount / total) * 100) : 0,
        neuPercent: total ? Math.round((neuCount / total) * 100) : 0,
        weeklyGrowth,
        primaryFeatureArea,
      },
      recentFeedback,
      topComplaints,
      topPositive,
      timeline,
      relatedThemes,
    });
  } catch (error) {
    console.error('[GET /api/themes/[id]]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  // Get theme details for logging
  const existing = await db.theme.findFirst({ where: { id: params.id, workspaceId: session!.workspaceId } });
  if (!existing) return NextResponse.json({ error: 'Theme not found' }, { status: 404 });

  await db.theme.deleteMany({ where: { id: params.id, workspaceId: session!.workspaceId } });

  await db.auditLog.create({
    data: {
      action: 'THEME_DELETED',
      entityType: 'Theme',
      entityId: params.id,
      metadata: JSON.stringify({ name: existing.name }),
      userId: session!.id,
      workspaceId: session!.workspaceId,
    },
  });

  return NextResponse.json({ success: true });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });
  const { name, description } = await req.json();
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return NextResponse.json({ error: 'Theme name is required' }, { status: 400 });
  }
  // Verify theme belongs to caller's workspace before mutating
  const existing = await db.theme.findFirst({ where: { id: params.id, workspaceId: session!.workspaceId } });
  if (!existing) return NextResponse.json({ error: 'Theme not found' }, { status: 404 });
  const theme = await db.theme.update({
    where: { id: params.id },
    data: { name: name.trim(), description },
  });

  await db.auditLog.create({
    data: {
      action: 'THEME_UPDATED',
      entityType: 'Theme',
      entityId: theme.id,
      metadata: JSON.stringify({ name: theme.name }),
      userId: session!.id,
      workspaceId: session!.workspaceId,
    },
  });

  return NextResponse.json({ theme });
}
