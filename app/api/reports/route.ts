import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { generateVoCReport } from '@/lib/ai';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const skip = (page - 1) * limit;

    const where: any = {
      workspaceId: session.workspaceId,
    };

    if (search) {
      where.title = { contains: search };
    }

    const total = await db.report.count({ where });

    const reports = await db.report.findMany({
      where,
      include: { generatedBy: { select: { name: true, email: true } } },
      orderBy: { [sortBy]: sortOrder as any },
      skip,
      take: limit,
    });

    return NextResponse.json({ reports, total, page, limit });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch reports' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  try {
    const body = await req.json();
    const { title, type, periodStart, periodEnd } = body;

    if (!title || !type) {
      return NextResponse.json({ error: 'title and type are required' }, { status: 400 });
    }

    let startDate = new Date();
    let endDate = new Date();

    if (type === 'WEEKLY') {
      startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    } else if (type === 'MONTHLY') {
      startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    } else if (type === 'QUARTERLY') {
      startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    } else if (type === 'CUSTOM') {
      if (!periodStart || !periodEnd) {
        return NextResponse.json({ error: 'periodStart and periodEnd are required for custom reports' }, { status: 400 });
      }
      startDate = new Date(periodStart);
      endDate = new Date(periodEnd);
    } else {
      return NextResponse.json({ error: 'Invalid report type' }, { status: 400 });
    }

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
    }

    // Extend endDate to include the full last day
    endDate.setHours(23, 59, 59, 999);

    const workspaceId = session!.workspaceId;

    // Fetch feedbacks in the period, workspace-scoped
    const feedbacks = await db.feedback.findMany({
      where: {
        workspaceId,
        createdAt: { gte: startDate, lte: endDate },
      },
      include: {
        themes: { include: { theme: true } },
      },
    });

    if (feedbacks.length === 0) {
      return NextResponse.json(
        { error: 'No feedback found in the selected date range. Adjust the period and try again.' },
        { status: 422 }
      );
    }

    // Compute sentiment statistics
    const posCount = feedbacks.filter((f) => f.sentiment === 'POS').length;
    const negCount = feedbacks.filter((f) => f.sentiment === 'NEG').length;
    const neuCount = feedbacks.filter((f) => f.sentiment === 'NEU').length;

    // Count top themes
    const themeCountMap = new Map<string, number>();
    feedbacks.forEach((f) => {
      f.themes.forEach((ft: any) => {
        const name = ft.theme?.name;
        if (name) themeCountMap.set(name, (themeCountMap.get(name) || 0) + 1);
      });
    });
    const topThemes = Array.from(themeCountMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Channel breakdown
    const channelMap = new Map<string, number>();
    feedbacks.forEach(f => channelMap.set(f.channel, (channelMap.get(f.channel) || 0) + 1));
    const channelBreakdown = Array.from(channelMap.entries()).map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / feedbacks.length) * 100),
    }));

    // Country breakdown
    const countryMap = new Map<string, number>();
    feedbacks.forEach(f => {
      if (f.country) countryMap.set(f.country, (countryMap.get(f.country) || 0) + 1);
    });
    const countryBreakdown = Array.from(countryMap.entries()).map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / feedbacks.length) * 100),
    }));

    // Feature Area breakdown
    const featureAreaMap = new Map<string, number>();
    feedbacks.forEach(f => {
      if (f.featureArea) featureAreaMap.set(f.featureArea, (featureAreaMap.get(f.featureArea) || 0) + 1);
    });
    const featureAreaBreakdown = Array.from(featureAreaMap.entries()).map(([name, count]) => ({
      name,
      count,
      pct: Math.round((count / feedbacks.length) * 100),
    }));

    // Top Complaints (lowest sentiment scores)
    const topComplaints = feedbacks
      .filter(f => f.sentiment === 'NEG')
      .sort((a, b) => (a.sentimentScore || 0) - (b.sentimentScore || 0))
      .slice(0, 5)
      .map(f => f.content);

    const startISO = startDate.toISOString().slice(0, 10);
    const endISO = endDate.toISOString().slice(0, 10);
    const periodTitle = `${title} (${startISO} – ${endISO})`;

    // Generate VoC Report content using Gemini
    const vocContent = await generateVoCReport(periodTitle, {
      totalCount: feedbacks.length,
      posCount,
      negCount,
      neuCount,
      topThemes,
      topComplaints,
      channelBreakdown,
      countryBreakdown,
      featureAreaBreakdown,
    });

    // Save report to database
    const report = await db.report.create({
      data: {
        title,
        periodStart: startDate,
        periodEnd: endDate,
        contentJson: JSON.stringify(vocContent),
        generatedById: session!.id,
        workspaceId,
      },
      include: { generatedBy: { select: { name: true } } },
    });

    // Write to audit log
    await db.auditLog.create({
      data: {
        action: 'REPORT_GENERATED',
        entityType: 'Report',
        entityId: report.id,
        metadata: JSON.stringify({ title, type, periodStart, periodEnd, feedbackCount: feedbacks.length }),
        userId: session!.id,
        workspaceId,
      },
    });

    return NextResponse.json({ report });
  } catch (error: any) {
    console.error('[POST /api/reports]', error);
    return NextResponse.json({ error: error.message || 'Failed to generate report' }, { status: 500 });
  }
}
