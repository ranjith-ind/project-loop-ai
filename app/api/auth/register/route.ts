import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { setSessionCookie } from '@/lib/auth';
import { hashPassword } from '@/lib/password';
import { RegisterSchema, parseBody } from '@/lib/schemas';

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 50);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = parseBody(RegisterSchema, body);
    if ('error' in parsed) {
      return NextResponse.json(parsed, { status: 400 });
    }
    const { name, email, password, workspaceName } = parsed.data;

    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 400 });
    }

    let slug = generateSlug(workspaceName);
    const existingWorkspace = await db.workspace.findUnique({ where: { slug } });
    if (existingWorkspace) {
      slug = `${slug}-${Date.now()}`;
    }

    const passwordHash = await hashPassword(password);

    const workspace = await db.workspace.create({
      data: { name: workspaceName, slug, plan: 'FREE' },
    });

    const user = await db.user.create({
      data: { name, email, passwordHash, role: 'ADMIN', workspaceId: workspace.id },
    });

    await db.auditLog.create({
      data: {
        action: 'WORKSPACE_CREATED',
        entityType: 'Workspace',
        entityId: workspace.id,
        metadata: JSON.stringify({ workspaceName, userEmail: email }),
        userId: user.id,
        workspaceId: workspace.id,
      },
    });

    setSessionCookie(user.id);

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        workspaceId: workspace.id,
        workspaceName: workspace.name,
      },
    });
  } catch (error: any) {
    console.error('[POST /api/auth/register]', error);
    return NextResponse.json({ error: error.message || 'Registration failed' }, { status: 500 });
  }
}
