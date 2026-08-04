import { NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { WorkspaceUpdateSchema, parseBody } from '@/lib/schemas';
import { db } from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  const [workspace, usersCount, feedbackCount] = await Promise.all([
    db.workspace.findUnique({ where: { id: session.workspaceId } }),
    db.user.count({ where: { workspaceId: session.workspaceId } }),
    db.feedback.count({ where: { workspaceId: session.workspaceId } }),
  ]);
  
  return NextResponse.json({ workspace, usersCount, feedbackCount });
}

export async function PUT(req: Request) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });
  const parsed = parseBody(WorkspaceUpdateSchema, await req.json());
  if ('error' in parsed) return NextResponse.json(parsed, { status: 400 });
  const { name, logo, description } = parsed.data;
  const workspace = await db.workspace.update({
    where: { id: session!.workspaceId },
    data: { name, logo, description },
  });
  await db.auditLog.create({
    data: {
      action: 'WORKSPACE_UPDATED',
      entityType: 'Workspace',
      entityId: session!.workspaceId,
      metadata: JSON.stringify({ name, logo, description }),
      userId: session!.id,
      workspaceId: session!.workspaceId,
    },
  });
  return NextResponse.json({ workspace });
}
