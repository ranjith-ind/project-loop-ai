import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';

const VALID_ROLES = ['ADMIN', 'ANALYST', 'VIEWER'] as const;
type Role = (typeof VALID_ROLES)[number];

/**
 * POST /api/auth/switch-role
 *
 * Demo-only endpoint: switches the current user's role in the database so the
 * next API call picks up the new role without requiring a log-out / log-in.
 * The existing session cookie is reused — only the user.role column changes.
 *
 * Body: { role: 'ADMIN' | 'ANALYST' | 'VIEWER' }
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { role } = body as { role: Role };

    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json(
        { error: `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}` },
        { status: 400 }
      );
    }

    // Update the user's role in the database.
    // Because the session is a plain userId cookie, every subsequent
    // getSession() call reads the role live from db.user — so the change
    // takes effect immediately on the next request with no re-login required.
    const updated = await db.user.update({
      where: { id: session.id },
      data: { role },
      include: { workspace: { select: { name: true } } },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        role: updated.role,
        workspaceId: updated.workspaceId,
        workspaceName: updated.workspace.name,
      },
    });
  } catch (error: any) {
    console.error('[POST /api/auth/switch-role]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to switch role' },
      { status: 500 }
    );
  }
}
