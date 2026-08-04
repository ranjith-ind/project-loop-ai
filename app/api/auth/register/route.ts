import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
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
      const firstError = Object.values(parsed.details)[0]?.[0] || 'Invalid input';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }
    const { name, email, password, workspaceName } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    // Check for existing user with identical email
    const existingUser = await db.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email address already exists. Please sign in instead.' },
        { status: 400 }
      );
    }

    // Generate unique slug for workspace
    let slug = generateSlug(workspaceName);
    const existingWorkspace = await db.workspace.findUnique({ where: { slug } });
    if (existingWorkspace) {
      slug = `${slug}-${Date.now()}`;
    }

    // Hash password securely using bcrypt (12 rounds)
    const passwordHash = await hashPassword(password);

    // Save Workspace into database via Prisma
    const workspace = await db.workspace.create({
      data: {
        name: workspaceName.trim(),
        slug,
        plan: 'FREE',
      },
    });

    // Save User into database via Prisma
    const user = await db.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'ADMIN',
        workspaceId: workspace.id,
      },
    });

    // Write audit log entry
    await db.auditLog.create({
      data: {
        action: 'WORKSPACE_CREATED',
        entityType: 'Workspace',
        entityId: workspace.id,
        metadata: JSON.stringify({ workspaceName: workspace.name, userEmail: user.email }),
        userId: user.id,
        workspaceId: workspace.id,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Account and workspace created successfully. Please log in.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          workspaceId: workspace.id,
          workspaceName: workspace.name,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('[POST /api/auth/register]', error);
    return NextResponse.json(
      { error: error.message || 'Registration failed. Please try again.' },
      { status: 500 }
    );
  }
}
