import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

interface CacheEntry {
  data: any;
  expiry: number;
}
const dashboardCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 15_000; // 15 seconds TTL

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaceId = session.workspaceId;

    // Cache hit check
    const cached = dashboardCache.get(workspaceId);
    if (cached && cached.expiry > Date.now()) {
      return NextResponse.json(cached.data);
    }

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const twoMonthsAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    // Run all aggregations in parallel
    const [
      totalItems,
      negItems,
      posItems,
      pendingReview,
      thisWeekCount,
      lastWeekCount,
      thisMonthCount,
      lastMonthCount,
      sentimentAggregate,
      activeThemesCount,
      reportsCount,
      usersCount,
      recentVolumeRaw,
      latestFeedbackRaw,
      topComplaintsRaw,
      themeCountRaw,
      channelRaw,
    ] = await Promise.all([
      db.feedback.count({ where: { workspaceId } }),
      db.feedback.count({ where: { workspaceId, sentiment: 'NEG' } }),
      db.feedback.count({ where: { workspaceId, sentiment: 'POS' } }),
      db.feedback.count({ where: { workspaceId, status: 'NEW' } }),
      db.feedback.count({ where: { workspaceId, createdAt: { gte: oneWeekAgo } } }),
      db.feedback.count({ where: { workspaceId, createdAt: { gte: twoWeeksAgo, lt: oneWeekAgo } } }),
      db.feedback.count({ where: { workspaceId, createdAt: { gte: oneMonthAgo } } }),
      db.feedback.count({ where: { workspaceId, createdAt: { gte: twoMonthsAgo, lt: oneMonthAgo } } }),
      db.feedback.aggregate({ where: { workspaceId }, _avg: { sentimentScore: true } }),
      db.theme.count({ where: { workspaceId } }),
      db.report.count({ where: { workspaceId } }),
      db.user.count({ where: { workspaceId } }),
      // Volume: only last 14 days, minimal fields
      db.feedback.findMany({
        where: { workspaceId, createdAt: { gte: twoWeeksAgo } },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      // Latest feedback: top 5
      db.feedback.findMany({
        where: { workspaceId },
        select: { id: true, content: true, channel: true, sentiment: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      // Top complaints: most negative score first (worst sentiment at top)
      db.feedback.findMany({
        where: { workspaceId, sentiment: 'NEG' },
        select: { id: true, content: true, channel: true, sentimentScore: true, createdAt: true },
        orderBy: { sentimentScore: 'asc' },
        take: 5,
      }),
      // Theme counts via join
      db.feedbackTheme.groupBy({
        by: ['themeId'],
        where: { feedback: { workspaceId } },
        _count: { themeId: true },
        orderBy: { _count: { themeId: 'desc' } },
        take: 8,
      }),
      // Channel breakdown — grouped at DB level
      db.feedback.groupBy({
        by: ['channel'],
        where: { workspaceId },
        _count: { channel: true },
        orderBy: { _count: { channel: 'desc' } },
        take: 6,
      }),
    ]);

    const pctNegative = totalItems > 0 ? (negItems / totalItems) * 100 : 0;
    const pctPositive = totalItems > 0 ? (posItems / totalItems) * 100 : 0;
    const avgSentimentScore = sentimentAggregate._avg.sentimentScore ?? 0;
    const weeklyGrowth = lastWeekCount > 0 ? ((thisWeekCount - lastWeekCount) / lastWeekCount) * 100 : (thisWeekCount > 0 ? 100 : 0);
    const monthlyGrowth = lastMonthCount > 0 ? ((thisMonthCount - lastMonthCount) / lastMonthCount) * 100 : (thisMonthCount > 0 ? 100 : 0);

    // Build 14-day volume map
    const volumeOverTimeMap = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      volumeOverTimeMap.set(d.toISOString().split('T')[0], 0);
    }
    recentVolumeRaw.forEach(f => {
      const dateStr = f.createdAt.toISOString().split('T')[0];
      if (volumeOverTimeMap.has(dateStr)) {
        volumeOverTimeMap.set(dateStr, volumeOverTimeMap.get(dateStr)! + 1);
      }
    });
    const volumeOverTime = Array.from(volumeOverTimeMap.entries())
      .map(([date, volume]) => ({ date, volume }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const sentimentBreakdown = [
      { name: 'Positive', value: posItems, color: '#16A34A' },
      { name: 'Neutral', value: totalItems - posItems - negItems, color: '#2A2A2A' },
      { name: 'Negative', value: negItems, color: '#DC2626' },
    ];

    // Hydrate theme names for chart
    const themeIds = themeCountRaw.map(t => t.themeId);
    const themes = await db.theme.findMany({
      where: { id: { in: themeIds } },
      select: { id: true, name: true },
    });
    const themeNameMap = new Map(themes.map(t => [t.id, t.name]));
    const topThemesChart = themeCountRaw.map(t => ({
      name: themeNameMap.get(t.themeId) || 'Unknown',
      count: t._count.themeId,
    }));

    const latestFeedback = latestFeedbackRaw.map(f => ({
      ...f,
      createdAt: f.createdAt.toISOString(),
    }));
    const topComplaints = topComplaintsRaw.map(f => ({
      ...f,
      createdAt: f.createdAt.toISOString(),
    }));

    // Channel breakdown for dashboard card
    const totalCh = channelRaw.reduce((s, r) => s + r._count.channel, 0);
    const channelBreakdown = channelRaw
      .filter(r => r.channel)
      .map(r => ({
        name: r.channel!,
        count: r._count.channel,
        pct: totalCh > 0 ? Math.round((r._count.channel / totalCh) * 100) : 0,
      }));

    const responseData = {
      stats: {
        totalItems,
        pctNegative: parseFloat(pctNegative.toFixed(1)),
        pctPositive: parseFloat(pctPositive.toFixed(1)),
        activeThemes: activeThemesCount,
        reportsCount,
        usersCount,
        newThisWeek: thisWeekCount,
        pendingReview,
        avgSentimentScore: parseFloat((avgSentimentScore).toFixed(2)),
        weeklyGrowth: parseFloat(weeklyGrowth.toFixed(1)),
        monthlyGrowth: parseFloat(monthlyGrowth.toFixed(1)),
        negItems,
        posItems,
      },
      volumeOverTime,
      sentimentBreakdown,
      topThemesChart,
      latestFeedback,
      topComplaints,
      channelBreakdown,
    };

    dashboardCache.set(workspaceId, {
      data: responseData,
      expiry: Date.now() + CACHE_TTL_MS,
    });

    return NextResponse.json(responseData);
  } catch (error) {
    console.error('[GET /api/dashboard/stats]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
