import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { hashPassword, comparePassword } from '@/lib/password';
import { ChangePasswordSchema, parseBody } from '@/lib/schemas';

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = parseBody(ChangePasswordSchema, body);
  if ('error' in parsed) {
    return NextResponse.json(parsed, { status: 400 });
  }
  const { currentPassword, newPassword } = parsed.data;

  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const valid = await comparePassword(currentPassword, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
  }

  const newHash = await hashPassword(newPassword);
  await db.user.update({
    where: { id: session.id },
    data: { passwordHash: newHash },
  });
  await db.auditLog.create({
    data: {
      action: 'PASSWORD_CHANGED',
      entityType: 'User',
      entityId: session.id,
      metadata: JSON.stringify({ changedAt: new Date().toISOString() }),
      userId: session.id,
      workspaceId: session.workspaceId,
    },
  });
  return NextResponse.json({ success: true });
}
