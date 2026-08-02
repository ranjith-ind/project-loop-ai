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

    // ── Parallel DB-level aggregations ──────────────────────────────────────
    // No full table scans. Every query uses COUNT, GROUP BY, or minimal SELECT.
    const [
      sentimentCounts,      // GROUP BY sentiment — replaces forEach pos/neg/neu
      channelCounts,        // GROUP BY channel — replaces channelMap
      scoreBuckets,         // 5 aggregate counts — replaces score distribution loop
      feedDates,            // SELECT createdAt only — for sentiment trend map
      themeLinkCurrent,     // GROUP BY themeId for current period
      themeLinkPrev,        // GROUP BY themeId for previous period (growth calc)
      geoCounts,            // GROUP BY country — replaces geoMap
    ] = await Promise.all([
      // 1. Sentiment totals
      db.feedback.groupBy({
        by: ['sentiment'],
        where: { workspaceId, ...(dateFilter ? { createdAt: dateFilter } : {}) },
        _count: { sentiment: true },
      }),

      // 2. Channel breakdown
      db.feedback.groupBy({
        by: ['channel'],
        where: { workspaceId, ...(dateFilter ? { createdAt: dateFilter } : {}) },
        _count: { channel: true },
        orderBy: { _count: { channel: 'desc' } },
      }),

      // 3. Score distribution — 5 range buckets via parallel count queries
      Promise.all([
        db.feedback.count({ where: { workspaceId, ...(dateFilter ? { createdAt: dateFilter } : {}), sentimentScore: { lte: -0.6 } } }),
        db.feedback.count({ where: { workspaceId, ...(dateFilter ? { createdAt: dateFilter } : {}), sentimentScore: { gt: -0.6, lte: -0.2 } } }),
        db.feedback.count({ where: { workspaceId, ...(dateFilter ? { createdAt: dateFilter } : {}), sentimentScore: { gt: -0.2, lte: 0.2 } } }),
        db.feedback.count({ where: { workspaceId, ...(dateFilter ? { createdAt: dateFilter } : {}), sentimentScore: { gt: 0.2, lte: 0.6 } } }),
        db.feedback.count({ where: { workspaceId, ...(dateFilter ? { createdAt: dateFilter } : {}), sentimentScore: { gt: 0.6 } } }),
      ]),

      // 4. Date + sentiment — minimal select for trend aggregation
      db.feedback.findMany({
        where: { workspaceId, ...(dateFilter ? { createdAt: dateFilter } : {}) },
        select: { createdAt: true, sentiment: true },
        orderBy: { createdAt: 'asc' },
      }),

      // 5. Current-period theme link counts
      db.feedbackTheme.groupBy({
        by: ['themeId'],
        where: {
          feedback: {
            workspaceId,
            ...(dateFilter ? { createdAt: dateFilter } : {}),
          },
        },
        _count: { themeId: true },
        orderBy: { _count: { themeId: 'desc' } },
        take: 20,
      }),

      // 6. Previous-period theme link counts (for growth %)
      prevDateFilter
        ? db.feedbackTheme.groupBy({
            by: ['themeId'],
            where: { feedback: { workspaceId, createdAt: prevDateFilter } },
            _count: { themeId: true },
          })
        : Promise.resolve([] as { themeId: string; _count: { themeId: number } }[]),

      // 7. Geographic breakdown
      db.feedback.groupBy({
        by: ['country'],
        where: { workspaceId, ...(dateFilter ? { createdAt: dateFilter } : {}) },
        _count: { country: true },
        orderBy: { _count: { country: 'desc' } },
        take: 10,
      }),
    ]);

    // ── 1. Stats ────────────────────────────────────────────────────────────
    const sentimentMap = new Map(sentimentCounts.map(r => [r.sentiment, r._count.sentiment]));
    const pos = sentimentMap.get('POS') ?? 0;
    const neg = sentimentMap.get('NEG') ?? 0;
    const neu = sentimentMap.get('NEU') ?? 0;
    const total = pos + neg + neu;

    const stats = {
      total,
      pos,
      neg,
      neu,
      pctPos: total > 0 ? Math.round((pos / total) * 100) : 0,
      pctNeg: total > 0 ? Math.round((neg / total) * 100) : 0,
      pctNeu: total > 0 ? Math.round((neu / total) * 100) : 0,
    };

    // ── 2. Sentiment trend (day-by-day) ─────────────────────────────────────
    // feedDates contains only createdAt + sentiment — small payload, safe to aggregate in JS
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

    // ── 5. Theme velocity ────────────────────────────────────────────────────
    // Hydrate theme names — only for the IDs returned by groupBy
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
      const growthPct = prev === 0
        ? (count > 0 ? '+100%' : '0%')
        : `${count >= prev ? '+' : ''}${Math.round(((count - prev) / prev) * 100)}%`;
      return {
        name: themeNameMap.get(r.themeId) ?? 'Unknown',
        count,
        growth: growthPct,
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

    // ── Empty dataset guard ───────────────────────────────────────────────────
    // Return a well-formed zero-state response rather than erroring or returning nulls.
    // The page already handles sentimentTrend.length === 0 with its empty state UI.

    return NextResponse.json({
      stats,
      sentimentTrend,
      channelBreakdown,
      scoreDistribution,
      themeVelocity,
      geography,
    });
  } catch (error) {
    console.error('[GET /api/analytics]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
