import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';

/**
 * POST /api/reports/[id]/duplicate
 * Clones an existing report inside the active workspace.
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

    // Load existing report
    const originalReport = await db.report.findFirst({
      where: { id: params.id, workspaceId },
    });

    if (!originalReport) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    // Create cloned copy
    const clonedReport = await db.report.create({
      data: {
        title: `${originalReport.title} (Copy)`,
        periodStart: originalReport.periodStart,
        periodEnd: originalReport.periodEnd,
        contentJson: originalReport.contentJson,
        generatedById: session!.id,
        workspaceId,
      },
      include: { generatedBy: { select: { name: true } } },
    });

    // Write to audit log
    await db.auditLog.create({
      data: {
        action: 'REPORT_DUPLICATED',
        entityType: 'Report',
        entityId: clonedReport.id,
        metadata: JSON.stringify({ originalId: originalReport.id, title: clonedReport.title }),
        userId: session!.id,
        workspaceId,
      },
    });

    return NextResponse.json({ report: clonedReport });
  } catch (error: any) {
    console.error('[POST /api/reports/[id]/duplicate]', error);
    return NextResponse.json({ error: error.message || 'Failed to duplicate report' }, { status: 500 });
  }
}
