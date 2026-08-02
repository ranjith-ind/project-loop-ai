import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });
  if (params.id === session!.id) {
    return NextResponse.json({ error: 'Cannot change your own role' }, { status: 400 });
  }
  const { role } = await req.json();
  if (!['ADMIN', 'ANALYST', 'VIEWER'].includes(role)) {
    return NextResponse.json({ error: 'Invalid role. Must be ADMIN, ANALYST, or VIEWER' }, { status: 400 });
  }
  // Verify target user belongs to caller's workspace — prevent cross-workspace role escalation
  const target = await db.user.findFirst({ where: { id: params.id, workspaceId: session!.workspaceId } });
  if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });
  const user = await db.user.update({
    where: { id: params.id },
    data: { role },
    select: { id: true, name: true, email: true, role: true },
  });
  return NextResponse.json({ user });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });
  if (params.id === session!.id) {
    return NextResponse.json({ error: 'Cannot delete your own account' }, { status: 400 });
  }
  // Verify user is in same workspace
  const target = await db.user.findFirst({ where: { id: params.id, workspaceId: session!.workspaceId } });
  if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });
  await db.user.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
