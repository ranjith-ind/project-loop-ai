import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { generateVoCReport } from '@/lib/ai';

/**
 * POST /api/reports/[id]/regenerate
 * Re-runs the Voice of Customer Gemini report generation over the existing period window.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  try {
    const workspaceId = session!.workspaceId;

    // Load existing report with workspace isolation
    const report = await db.report.findFirst({
      where: { id: params.id, workspaceId },
    });

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    const startDate = report.periodStart;
    const endDate = report.periodEnd;

    // Load matching feedbacks in same period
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
        { error: 'No feedback items found in the report date range.' },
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

    // Top Complaints
    const topComplaints = feedbacks
      .filter(f => f.sentiment === 'NEG')
      .sort((a, b) => (a.sentimentScore || 0) - (b.sentimentScore || 0))
      .slice(0, 5)
      .map(f => f.content);

    const startISO = startDate.toISOString().slice(0, 10);
    const endISO = endDate.toISOString().slice(0, 10);
    const periodTitle = `${report.title} (${startISO} – ${endISO})`;

    // Re-generate report content with Gemini AI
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

    // Update database record
    const updatedReport = await db.report.update({
      where: { id: report.id },
      data: {
        contentJson: JSON.stringify(vocContent),
      },
      include: { generatedBy: { select: { name: true } } },
    });

    // Log REPORT_REGENERATED audit log
    await db.auditLog.create({
      data: {
        action: 'REPORT_REGENERATED',
        entityType: 'Report',
        entityId: report.id,
        metadata: JSON.stringify({ title: report.title, feedbackCount: feedbacks.length }),
        userId: session!.id,
        workspaceId,
      },
    });

    return NextResponse.json({ report: updatedReport });
  } catch (error: any) {
    console.error('[POST /api/reports/[id]/regenerate]', error);
    return NextResponse.json({ error: error.message || 'Failed to regenerate report' }, { status: 500 });
  }
}
