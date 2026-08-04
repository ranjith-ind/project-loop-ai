import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

/**
 * GET /api/analytics/export?range=30D
 *
 * Returns a CSV of feedback for the requested period, scoped to the current
 * workspace. Columns: id, date, sentiment, sentimentScore, channel, status,
 * featureArea, country, tags, themes, content.
 *
 * Role: any authenticated user (same as GET /api/analytics).
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaceId = session.workspaceId;
    const range = req.nextUrl.searchParams.get('range') || '30D';

    let dateFilter: { gte?: Date } | undefined;
    if (range !== 'ALL') {
      const days = parseInt(range.replace('D', ''), 10) || 30;
      dateFilter = { gte: new Date(Date.now() - days * 86_400_000) };
    }

    const search = req.nextUrl.searchParams.get('search') || '';
    const channel = req.nextUrl.searchParams.get('channel') || '';
    const sentiment = req.nextUrl.searchParams.get('sentiment') || '';
    const priority = req.nextUrl.searchParams.get('priority') || '';
    const country = req.nextUrl.searchParams.get('country') || '';
    const company = req.nextUrl.searchParams.get('company') || '';
    const featureArea = req.nextUrl.searchParams.get('featureArea') || '';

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

    // Load feedback with themes — only fields needed for CSV
    const feedbacks = await db.feedback.findMany({
      where: whereConditions,
      select: {
        id: true,
        createdAt: true,
        content: true,
        sentiment: true,
        sentimentScore: true,
        channel: true,
        status: true,
        featureArea: true,
        country: true,
        tags: true,
        themes: {
          select: { theme: { select: { name: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (feedbacks.length === 0) {
      return new NextResponse(
        'id,date,sentiment,sentimentScore,channel,status,featureArea,country,tags,themes,content\n',
        {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="analytics_${range}_empty.csv"`,
          },
        }
      );
    }

    // ── CSV serialization ──────────────────────────────────────────────────
    const escape = (v: unknown): string => {
      const s = v == null ? '' : String(v);
      // RFC 4180: wrap in double-quotes if contains comma, newline, or double-quote
      if (s.includes(',') || s.includes('\n') || s.includes('"')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const header = [
      'id', 'date', 'sentiment', 'sentimentScore',
      'channel', 'status', 'featureArea', 'country',
      'tags', 'themes', 'content',
    ].join(',');

    const rows = feedbacks.map(f => {
      // tags is stored as a JSON string in SQLite
      let tagsDisplay = '';
      try {
        const parsed = typeof f.tags === 'string' ? JSON.parse(f.tags) : f.tags;
        tagsDisplay = Array.isArray(parsed) ? parsed.join('; ') : String(f.tags ?? '');
      } catch {
        tagsDisplay = String(f.tags ?? '');
      }

      const themesDisplay = f.themes
        .map((t: any) => t.theme?.name)
        .filter(Boolean)
        .join('; ');

      return [
        escape(f.id),
        escape(f.createdAt.toISOString().slice(0, 10)),
        escape(f.sentiment),
        escape(f.sentimentScore?.toFixed(4) ?? ''),
        escape(f.channel),
        escape(f.status),
        escape(f.featureArea),
        escape(f.country),
        escape(tagsDisplay),
        escape(themesDisplay),
        escape(f.content),
      ].join(',');
    });

    const csv = [header, ...rows].join('\r\n');
    const safeName = `analytics_${range}_${new Date().toISOString().slice(0, 10)}`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeName}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[GET /api/analytics/export]', error);
    return NextResponse.json({ error: 'Export failed' }, { status: 500 });
  }
}
