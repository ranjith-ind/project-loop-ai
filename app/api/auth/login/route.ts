import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { setSessionCookie } from '@/lib/auth';
import { comparePassword } from '@/lib/password';
import { LoginSchema, parseBody } from '@/lib/schemas';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = parseBody(LoginSchema, body);
    if ('error' in parsed) {
      const firstError = Object.values(parsed.details)[0]?.[0] || 'Email and password are required';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }
    const { email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    // Query user by normalized email address
    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
      include: { workspace: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // Compare plaintext password with stored bcrypt password hash
    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // Update last active timestamp
    await db.user.update({
      where: { id: user.id },
      data: { lastActiveAt: new Date() },
    });

    // Establish authenticated session via loop_session cookie
    setSessionCookie(user.id);

    return NextResponse.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        workspaceId: user.workspaceId,
        workspaceName: user.workspace.name,
      },
    });
  } catch (error: any) {
    console.error('[POST /api/auth/login]', error);
    return NextResponse.json({ error: 'Login failed. Please try again.' }, { status: 500 });
  }
}
