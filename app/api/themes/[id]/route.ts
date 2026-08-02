import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });
  await db.theme.deleteMany({ where: { id: params.id, workspaceId: session!.workspaceId } });
  return NextResponse.json({ success: true });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });
  const { name, description } = await req.json();
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return NextResponse.json({ error: 'Theme name is required' }, { status: 400 });
  }
  // Verify theme belongs to caller's workspace before mutating
  const existing = await db.theme.findFirst({ where: { id: params.id, workspaceId: session!.workspaceId } });
  if (!existing) return NextResponse.json({ error: 'Theme not found' }, { status: 404 });
  const theme = await db.theme.update({
    where: { id: params.id },
    data: { name: name.trim(), description },
  });
  return NextResponse.json({ theme });
}
