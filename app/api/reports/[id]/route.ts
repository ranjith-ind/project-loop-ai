import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const report = await db.report.findFirst({
    where: { id: params.id, workspaceId: session.workspaceId },
    include: { generatedBy: { select: { name: true, email: true } } },
  });
  if (!report) return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  return NextResponse.json({ report });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  await db.report.deleteMany({
    where: { id: params.id, workspaceId: session!.workspaceId },
  });
  return NextResponse.json({ success: true });
}
