import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { InviteSchema, parseBody } from '@/lib/schemas';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const invitations = await db.invitation.findMany({
      where: { workspaceId: session.workspaceId },
      orderBy: { expiresAt: 'desc' },
    });

    return NextResponse.json({ invitations });
  } catch (error) {
    console.error('[GET /api/users/invite]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const parsed = parseBody(InviteSchema, await req.json());
    if ('error' in parsed) return NextResponse.json(parsed, { status: 400 });
    const { email, role } = parsed.data;

    const token = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const invitation = await db.invitation.create({
      data: {
        workspaceId: session.workspaceId,
        invitedById: session.id,
        email,
        role,
        token,
        expiresAt,
      },
    });

    return NextResponse.json({ invitation });
  } catch (error) {
    console.error('[POST /api/users/invite]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const invitationId = req.nextUrl.searchParams.get('invitationId');
    if (!invitationId) {
      return NextResponse.json({ error: 'Missing invitationId' }, { status: 400 });
    }

    await db.invitation.delete({
      where: { id: invitationId, workspaceId: session.workspaceId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[DELETE /api/users/invite]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
