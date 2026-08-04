import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { UserRoleUpdateSchema, parseBody } from '@/lib/schemas';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const skip = (page - 1) * limit;

    const where: any = {
      workspaceId: session.workspaceId,
    };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const total = await db.user.count({ where });

    const users = await db.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        lastActiveAt: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    return NextResponse.json({ users, total, page, limit });
  } catch (error) {
    console.error('[GET /api/users]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const parsed = parseBody(UserRoleUpdateSchema, await req.json());
    if ('error' in parsed) return NextResponse.json(parsed, { status: 400 });
    const { userId, role } = parsed.data;

    if (userId === session.id) {
      return NextResponse.json({ error: 'Cannot change own role' }, { status: 400 });
    }

    if (role !== 'ADMIN') {
      const adminCount = await db.user.count({
        where: { workspaceId: session.workspaceId, role: 'ADMIN' },
      });
      
      if (adminCount <= 1) {
        const targetUser = await db.user.findUnique({ where: { id: userId } });
        if (targetUser?.role === 'ADMIN') {
          return NextResponse.json({ error: 'Cannot demote the last admin' }, { status: 400 });
        }
      }
    }

    const updated = await db.user.update({
      where: { id: userId, workspaceId: session.workspaceId },
      data: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        lastActiveAt: true,
      }
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error('[PUT /api/users]', error);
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

    const userId = req.nextUrl.searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    if (userId === session.id) {
      return NextResponse.json({ error: 'Cannot delete self' }, { status: 400 });
    }

    await db.user.delete({
      where: { id: userId, workspaceId: session.workspaceId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[DELETE /api/users]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
