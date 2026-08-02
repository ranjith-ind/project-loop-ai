import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { setSessionCookie } from '@/lib/auth';
import { hashPassword } from '@/lib/password';
import { AcceptInviteSchema, parseBody } from '@/lib/schemas';

/**
 * POST /api/auth/accept-invite
 *
 * Validates an invitation token sent via the invite link, creates the new
 * user account in the invited workspace with the invited role, marks the
 * invitation as accepted, then establishes a session cookie so the user is
 * immediately logged in.
 *
 * Body: { token, name, password }
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = parseBody(AcceptInviteSchema, body);
    if ('error' in parsed) {
      return NextResponse.json(parsed, { status: 400 });
    }
    const { token, name, password } = parsed.data;

    // 1. Look up the invitation by token
    const invitation = await db.invitation.findUnique({
      where: { token },
      include: { workspace: true },
    });

    if (!invitation) {
      return NextResponse.json(
        { error: 'Invalid invitation link. It may have already been used or never existed.' },
        { status: 404 }
      );
    }

    // 2. Check expiry
    if (new Date() > invitation.expiresAt) {
      return NextResponse.json(
        { error: 'This invitation has expired. Ask an admin to send a new one.' },
        { status: 410 }
      );
    }

    // 3. Check already accepted
    if (invitation.acceptedAt !== null) {
      return NextResponse.json(
        { error: 'This invitation has already been accepted. Try logging in instead.' },
        { status: 409 }
      );
    }

    // 4. Guard: email must not already have an account in this workspace
    const existingUser = await db.user.findUnique({
      where: { email: invitation.email },
    });
    if (existingUser) {
      // The invited email already has an account — mark invite accepted and
      // return a clear message so the user can just log in.
      await db.invitation.update({
        where: { id: invitation.id },
        data: { acceptedAt: new Date() },
      });
      return NextResponse.json(
        { error: 'An account with this email already exists. Please log in directly.' },
        { status: 409 }
      );
    }

    // 5. Hash the password
    const passwordHash = await hashPassword(password);

    // 6. Create the user in the invited workspace with the invited role
    const user = await db.user.create({
      data: {
        name: name.trim(),
        email: invitation.email,
        passwordHash,
        role: invitation.role,
        workspaceId: invitation.workspaceId,
      },
    });

    // 7. Mark invitation as accepted (invalidates the token for reuse)
    await db.invitation.update({
      where: { id: invitation.id },
      data: { acceptedAt: new Date() },
    });

    // 8. Audit log
    await db.auditLog.create({
      data: {
        action: 'USER_INVITED_ACCEPTED',
        entityType: 'User',
        entityId: user.id,
        metadata: JSON.stringify({
          email: user.email,
          role: user.role,
          invitationId: invitation.id,
        }),
        userId: user.id,
        workspaceId: invitation.workspaceId,
      },
    });

    // 9. Establish session — user is immediately logged in after accepting
    setSessionCookie(user.id);

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        workspaceId: invitation.workspaceId,
        workspaceName: invitation.workspace.name,
      },
    });
  } catch (error: any) {
    console.error('[POST /api/auth/accept-invite]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to accept invitation' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/auth/accept-invite?token=xxx
 *
 * Validates a token and returns the invitation metadata (email, role,
 * workspace name) so the accept-invite UI page can pre-fill the form
 * without requiring the user to enter their email manually.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.json({ error: 'Missing token parameter' }, { status: 400 });
    }

    const invitation = await db.invitation.findUnique({
      where: { token },
      include: { workspace: { select: { name: true } } },
    });

    if (!invitation) {
      return NextResponse.json(
        { error: 'Invalid invitation link.' },
        { status: 404 }
      );
    }

    if (new Date() > invitation.expiresAt) {
      return NextResponse.json(
        { error: 'This invitation has expired.' },
        { status: 410 }
      );
    }

    if (invitation.acceptedAt !== null) {
      return NextResponse.json(
        { error: 'This invitation has already been accepted.' },
        { status: 409 }
      );
    }

    // Return only what the UI needs — never expose the raw token back
    return NextResponse.json({
      invitation: {
        email: invitation.email,
        role: invitation.role,
        workspaceName: invitation.workspace.name,
        expiresAt: invitation.expiresAt.toISOString(),
      },
    });
  } catch (error: any) {
    console.error('[GET /api/auth/accept-invite]', error);
    return NextResponse.json(
      { error: error.message || 'Failed to validate invitation' },
      { status: 500 }
    );
  }
}
