import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseDateRange(range: string): { startDate: Date; prevStartDate: Date | null } {
  if (range === 'ALL') return { startDate: new Date(0), prevStartDate: null };
  const days = parseInt(range.replace('D', ''), 10) || 30;
  const now = new Date();
  const startDate = new Date(now.getTime() - days * 86_400_000);
  const prevStartDate = new Date(now.getTime() - days * 2 * 86_400_000);
  return { startDate, prevStartDate };
}

// ─── Route handler ────────────────────────────────────────────────────────────

// Memory cache to optimize database load (Cached Analytics Queries)
interface CacheEntry {
  data: any;
  expiry: number;
}
const analyticsCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 15_000; // 15 seconds TTL

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaceId = session.workspaceId;
    const range = req.nextUrl.searchParams.get('range') || '30D';
    const { startDate, prevStartDate } = parseDateRange(range);
    const dateFilter = range !== 'ALL' ? { gte: startDate } : undefined;
    const prevDateFilter = prevStartDate ? { gte: prevStartDate, lt: startDate } : undefined;

    // Advanced search & filter query parameters
    const search = req.nextUrl.searchParams.get('search') || '';
    const channel = req.nextUrl.searchParams.get('channel') || '';
    const sentiment = req.nextUrl.searchParams.get('sentiment') || '';
    const priority = req.nextUrl.searchParams.get('priority') || '';
    const country = req.nextUrl.searchParams.get('country') || '';
    const company = req.nextUrl.searchParams.get('company') || '';
    const featureArea = req.nextUrl.searchParams.get('featureArea') || '';
    const page = parseInt(req.nextUrl.searchParams.get('page') || '1', 10);
    const limit = parseInt(req.nextUrl.searchParams.get('limit') || '10', 10);
    const skip = (page - 1) * limit;

    // Construct cache key
    const cacheKey = `${workspaceId}:${range}:${search}:${channel}:${sentiment}:${priority}:${country}:${company}:${featureArea}:${page}:${limit}`;
    const cached = analyticsCache.get(cacheKey);
    if (cached && cached.expiry > Date.now()) {
      return NextResponse.json(cached.data);
    }

    // Build dynamic SQL where conditions
    const whereConditions: any = {
      workspaceId,
      ...(dateFilter ? { createdAt: dateFilter } : {}),
    };

    if (search) {
      whereConditions.content = { contains: search, mode: 'insensitive' };
    }
    if (channel) {
      whereConditions.channel = channel;
    }
    if (sentiment) {
      whereConditions.sentiment = sentiment;
    }
    if (priority) {
      whereConditions.priority = priority;
    }
    if (country) {
      whereConditions.country = country;
    }
    if (company) {
      whereConditions.company = company;
    }
    if (featureArea) {
      whereConditions.featureArea = featureArea;
    }

    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const twoMonthsAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    // ── Parallel DB-level aggregations ──────────────────────────────────────
    const [
      sentimentCounts,      // GROUP BY sentiment
      channelCounts,        // GROUP BY channel
      scoreBuckets,         // 5 aggregate counts
      feedDates,            // SELECT createdAt, sentiment, sentimentScore, priority
      themeLinkCurrent,     // GROUP BY themeId for current period
      themeLinkPrev,        // GROUP BY themeId for previous period
      geoCounts,            // GROUP BY country
      activeThemes,         // COUNT themes
      workspaceMembers,     // COUNT users
      companyCounts,        // GROUP BY company
      priorityCounts,       // GROUP BY priority
      featureAreaCounts,    // GROUP BY featureArea
      topComplaints,        // lowest sentimentScore NEG
      topPositive,          // highest sentimentScore POS
      weeklyThis,
      weeklyPrev,
      monthlyThis,
      monthlyPrev,
      feedbacksList,        // Drill-down Paginated feedbacks
      feedbacksCount,       // Drill-down feedbacks count
    ] = await Promise.all([
      // 1. Sentiment totals
      db.feedback.groupBy({
        by: ['sentiment'],
        where: whereConditions,
        _count: { sentiment: true },
      }),

      // 2. Channel breakdown
      db.feedback.groupBy({
        by: ['channel'],
        where: whereConditions,
        _count: { channel: true },
        orderBy: { _count: { channel: 'desc' } },
      }),

      // 3. Score distribution
      Promise.all([
        db.feedback.count({ where: { ...whereConditions, sentimentScore: { lte: -0.6 } } }),
        db.feedback.count({ where: { ...whereConditions, sentimentScore: { gt: -0.6, lte: -0.2 } } }),
        db.feedback.count({ where: { ...whereConditions, sentimentScore: { gt: -0.2, lte: 0.2 } } }),
        db.feedback.count({ where: { ...whereConditions, sentimentScore: { gt: 0.2, lte: 0.6 } } }),
        db.feedback.count({ where: { ...whereConditions, sentimentScore: { gt: 0.6 } } }),
      ]),

      // 4. Date + sentiment + priority + sentimentScore
      db.feedback.findMany({
        where: whereConditions,
        select: { createdAt: true, sentiment: true, priority: true, sentimentScore: true },
        orderBy: { createdAt: 'asc' },
      }),

      // 5. Current-period theme link counts
      db.feedbackTheme.groupBy({
        by: ['themeId'],
        where: {
          feedback: whereConditions,
        },
        _count: { themeId: true },
        orderBy: { _count: { themeId: 'desc' } },
        take: 20,
      }),

      // 6. Previous-period theme link counts
      prevDateFilter
        ? db.feedbackTheme.groupBy({
            by: ['themeId'],
            where: { feedback: { ...whereConditions, createdAt: prevDateFilter } },
            _count: { themeId: true },
          })
        : Promise.resolve([] as { themeId: string; _count: { themeId: number } }[]),

      // 7. Geographic breakdown
      db.feedback.groupBy({
        by: ['country'],
        where: whereConditions,
        _count: { country: true },
        orderBy: { _count: { country: 'desc' } },
        take: 10,
      }),

      // 8. Active Themes count
      db.theme.count({
        where: { workspaceId },
      }),

      // 9. Workspace Members count
      db.user.count({
        where: { workspaceId },
      }),

      // 10. Company breakdown
      db.feedback.groupBy({
        by: ['company'],
        where: whereConditions,
        _count: { company: true },
        orderBy: { _count: { company: 'desc' } },
        take: 10,
      }),

      // 11. Priority breakdown
      db.feedback.groupBy({
        by: ['priority'],
        where: whereConditions,
        _count: { priority: true },
      }),

      // 12. Feature Area breakdown
      db.feedback.groupBy({
        by: ['featureArea'],
        where: whereConditions,
        _count: { featureArea: true },
        orderBy: { _count: { featureArea: 'desc' } },
        take: 10,
      }),

      // 13. Top Complaints (lowest score)
      db.feedback.findMany({
        where: { ...whereConditions, sentiment: 'NEG' },
        select: { id: true, content: true, sentimentScore: true, company: true, createdAt: true, channel: true },
        orderBy: { sentimentScore: 'asc' },
        take: 5,
      }),

      // 14. Top Positive (highest score)
      db.feedback.findMany({
        where: { ...whereConditions, sentiment: 'POS' },
        select: { id: true, content: true, sentimentScore: true, company: true, createdAt: true, channel: true },
        orderBy: { sentimentScore: 'desc' },
        take: 5,
      }),

      // 15. Weekly growth counters
      db.feedback.count({ where: { workspaceId, createdAt: { gte: oneWeekAgo } } }),
      db.feedback.count({ where: { workspaceId, createdAt: { gte: twoWeeksAgo, lt: oneWeekAgo } } }),

      // 16. Monthly growth counters
      db.feedback.count({ where: { workspaceId, createdAt: { gte: oneMonthAgo } } }),
      db.feedback.count({ where: { workspaceId, createdAt: { gte: twoMonthsAgo, lt: oneMonthAgo } } }),

      // 17. Feedbacks List for drill-down pagination
      db.feedback.findMany({
        where: whereConditions,
        select: { id: true, content: true, sentiment: true, sentimentScore: true, priority: true, company: true, country: true, channel: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),

      // 18. Feedbacks Count for drill-down pagination
      db.feedback.count({ where: whereConditions }),
    ]);

    // ── 1. Stats & Growth ──────────────────────────────────────────────────
    const sentimentMap = new Map(sentimentCounts.map(r => [r.sentiment, r._count.sentiment]));
    const pos = sentimentMap.get('POS') ?? 0;
    const neg = sentimentMap.get('NEG') ?? 0;
    const neu = sentimentMap.get('NEU') ?? 0;
    const total = pos + neg + neu;

    let totalSentimentScore = 0;
    let totalPriorityVal = 0;
    feedDates.forEach(f => {
      totalSentimentScore += f.sentimentScore ?? 0;
      const pVal = f.priority === 'CRITICAL' ? 4 : f.priority === 'HIGH' ? 3 : f.priority === 'MEDIUM' ? 2 : 1;
      totalPriorityVal += pVal;
    });

    const avgSentimentScore = total > 0 ? totalSentimentScore / total : 0;
    const avgPriorityNum = total > 0 ? totalPriorityVal / total : 2;
    const avgPriority = avgPriorityNum <= 1.5 ? 'LOW' : avgPriorityNum <= 2.5 ? 'MEDIUM' : avgPriorityNum <= 3.5 ? 'HIGH' : 'CRITICAL';

    const weeklyGrowth = weeklyPrev > 0 
      ? Math.round(((weeklyThis - weeklyPrev) / weeklyPrev) * 100) 
      : weeklyThis > 0 ? 100 : 0;

    const monthlyGrowth = monthlyPrev > 0 
      ? Math.round(((monthlyThis - monthlyPrev) / monthlyPrev) * 100) 
      : monthlyThis > 0 ? 100 : 0;

    const stats = {
      total,
      pos,
      neg,
      neu,
      pctPos: total > 0 ? Math.round((pos / total) * 100) : 0,
      pctNeg: total > 0 ? Math.round((neg / total) * 100) : 0,
      pctNeu: total > 0 ? Math.round((neu / total) * 100) : 0,
      avgSentimentScore: parseFloat(avgSentimentScore.toFixed(2)),
      avgPriority,
      activeThemes,
      workspaceMembers,
      weeklyGrowth,
      monthlyGrowth,
    };

    // ── 2. Sentiment trend (day-by-day) ─────────────────────────────────────
    const trendMap = new Map<string, { date: string; positive: number; neutral: number; negative: number }>();
    for (const f of feedDates) {
      const date = f.createdAt.toISOString().slice(0, 10);
      if (!trendMap.has(date)) trendMap.set(date, { date, positive: 0, neutral: 0, negative: 0 });
      const t = trendMap.get(date)!;
      if (f.sentiment === 'POS') t.positive++;
      else if (f.sentiment === 'NEG') t.negative++;
      else t.neutral++;
    }
    const sentimentTrend = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // ── 3. Channel breakdown ─────────────────────────────────────────────────
    const channelBreakdown = channelCounts
      .filter(r => r.channel)
      .map(r => ({ name: r.channel!, count: r._count.channel }));

    // ── 4. Score distribution ────────────────────────────────────────────────
    const [c0, c1, c2, c3, c4] = scoreBuckets;
    const scoreDistribution = [
      { range: '-1.0 to -0.6', count: c0 },
      { range: '-0.6 to -0.2', count: c1 },
      { range: '-0.2 to 0.2',  count: c2 },
      { range: '0.2 to 0.6',   count: c3 },
      { range: '0.6 to 1.0',   count: c4 },
    ];

    // ── 5. Theme velocity & Spike Detection ──────────────────────────────────
    const themeIds = themeLinkCurrent.map(r => r.themeId);
    const prevThemeMap = new Map(themeLinkPrev.map(r => [r.themeId, r._count.themeId]));
    const themeNames = themeIds.length > 0
      ? await db.theme.findMany({
          where: { id: { in: themeIds }, workspaceId },
          select: { id: true, name: true },
        })
      : [];
    const themeNameMap = new Map(themeNames.map(t => [t.id, t.name]));

    const themeVelocity = themeLinkCurrent.map(r => {
      const count = r._count.themeId;
      const prev = prevThemeMap.get(r.themeId) ?? 0;
      const growthVal = count - prev;
      const growthPercent = prev > 0 
        ? Math.round((growthVal / prev) * 100) 
        : count > 0 ? 100 : 0;
      const growthText = `${growthPercent >= 0 ? '+' : ''}${growthPercent}%`;
      const isSpike = growthPercent >= 50 && count >= 2;
      return {
        name: themeNameMap.get(r.themeId) ?? 'Unknown',
        count,
        growth: growthText,
        growthPercent,
        trend: growthPercent > 10 ? 'GROWING' : growthPercent < -10 ? 'DECLINING' : 'STABLE',
        isSpike,
      };
    });

    // ── 6. Geography ─────────────────────────────────────────────────────────
    const totalGeo = geoCounts.reduce((s, r) => s + r._count.country, 0);
    const geography = geoCounts
      .filter(r => r.country)
      .map(r => ({
        country: r.country!,
        count: r._count.country,
        pct: totalGeo > 0 ? Math.round((r._count.country / totalGeo) * 100) : 0,
      }));

    // ── 7. Advanced segments (Company, Priority, Feature Area) ──────────────
    const totalCompanies = companyCounts.reduce((s, r) => s + r._count.company, 0);
    const companyAnalytics = companyCounts
      .filter(r => r.company)
      .map(r => ({
        name: r.company!,
        count: r._count.company,
        pct: totalCompanies > 0 ? Math.round((r._count.company / totalCompanies) * 100) : 0,
      }));

    const totalPriority = priorityCounts.reduce((s, r) => s + r._count.priority, 0);
    const priorityAnalytics = priorityCounts
      .filter(r => r.priority)
      .map(r => ({
        name: r.priority!,
        count: r._count.priority,
        pct: totalPriority > 0 ? Math.round((r._count.priority / totalPriority) * 100) : 0,
      }));

    const totalFeatureAreas = featureAreaCounts.reduce((s, r) => s + r._count.featureArea, 0);
    const featureAreaAnalytics = featureAreaCounts
      .filter(r => r.featureArea)
      .map(r => ({
        name: r.featureArea!,
        count: r._count.featureArea,
        pct: totalFeatureAreas > 0 ? Math.round((r._count.featureArea / totalFeatureAreas) * 100) : 0,
      }));

    const responsePayload = {
      stats,
      sentimentTrend,
      channelBreakdown,
      scoreDistribution,
      themeVelocity,
      geography,
      companyAnalytics,
      priorityAnalytics,
      featureAreaAnalytics,
      topComplaints,
      topPositive,
      feedbacksList,
      feedbacksCount,
      page,
      limit,
    };

    // Save to memory cache
    analyticsCache.set(cacheKey, {
      data: responsePayload,
      expiry: Date.now() + CACHE_TTL_MS,
    });

    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error('[GET /api/analytics]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
