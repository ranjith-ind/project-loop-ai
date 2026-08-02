import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { generateVoCReport } from '@/lib/ai';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const reports = await db.report.findMany({
      where: { workspaceId: session.workspaceId },
      include: { generatedBy: { select: { name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ reports });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch reports' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  try {
    const { title, periodStart, periodEnd } = await req.json();

    if (!title || !periodStart || !periodEnd) {
      return NextResponse.json({ error: 'title, periodStart, and periodEnd are required' }, { status: 400 });
    }

    const startDate = new Date(periodStart);
    const endDate = new Date(periodEnd);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 });
    }

    // Extend endDate to include the full last day (23:59:59.999)
    endDate.setHours(23, 59, 59, 999);

    // Fetch feedbacks in the period, workspace-scoped
    const feedbacks = await db.feedback.findMany({
      where: {
        workspaceId: session!.workspaceId,
        createdAt: { gte: startDate, lte: endDate },
      },
      include: {
        themes: { include: { theme: true } },
      },
    });

    // Guard: refuse to create an empty report — give the user a meaningful error
    if (feedbacks.length === 0) {
      return NextResponse.json(
        { error: 'No feedback found in the selected date range. Adjust the period and try again.' },
        { status: 422 }
      );
    }

    // Compute stats for VoC generation
    const posCount = feedbacks.filter((f) => f.sentiment === 'POS').length;
    const negCount = feedbacks.filter((f) => f.sentiment === 'NEG').length;
    const neuCount = feedbacks.filter((f) => f.sentiment === 'NEU').length;

    // Count themes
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

    // Sample verbatim quotes
    const sampleQuotes = feedbacks
      .sort(() => Math.random() - 0.5)
      .slice(0, 5)
      .map((f) => f.content);

    // Use ISO date strings in the period title — server locale is unpredictable
    const startISO = startDate.toISOString().slice(0, 10);
    const endISO = endDate.toISOString().slice(0, 10);
    const periodTitle = `${title} (${startISO} – ${endISO})`;

    // Generate VoC Report with Gemini AI
    const vocContent = await generateVoCReport(periodTitle, {
      totalCount: feedbacks.length,
      posCount,
      negCount,
      neuCount,
      topThemes,
      sampleQuotes,
    });

    // Persist the report
    const report = await db.report.create({
      data: {
        title,
        periodStart: startDate,
        periodEnd: endDate,
        contentJson: JSON.stringify(vocContent),
        generatedById: session!.id,
        workspaceId: session!.workspaceId,
      },
      include: { generatedBy: { select: { name: true } } },
    });

    // Audit log
    await db.auditLog.create({
      data: {
        action: 'REPORT_GENERATED',
        entityType: 'Report',
        entityId: report.id,
        metadata: JSON.stringify({ title, periodStart, periodEnd, feedbackCount: feedbacks.length }),
        userId: session!.id,
        workspaceId: session!.workspaceId,
      },
    });

    return NextResponse.json({ report });
  } catch (error: any) {
    console.error('[POST /api/reports]', error);
    return NextResponse.json({ error: error.message || 'Failed to generate report' }, { status: 500 });
  }
}
