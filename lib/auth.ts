import { cookies } from 'next/headers';
import { db } from './db';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'ANALYST' | 'VIEWER';
  workspaceId: string;
  workspaceName: string;
}

const COOKIE_NAME = 'loop_session';

export async function getSession(): Promise<UserSession | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) return null;

  try {
    const user = await db.user.findUnique({
      where: { id: token },
      include: { workspace: true },
    });

    if (!user) return null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as 'ADMIN' | 'ANALYST' | 'VIEWER',
      workspaceId: user.workspaceId,
      workspaceName: user.workspace.name,
    };
  } catch (error) {
    return null;
  }
}

export function setSessionCookie(userId: string) {
  const cookieStore = cookies();
  cookieStore.set(COOKIE_NAME, userId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export function clearSessionCookie() {
  const cookieStore = cookies();
  cookieStore.delete(COOKIE_NAME);
}

export function requireRole(session: UserSession | null, allowedRoles: ('ADMIN' | 'ANALYST' | 'VIEWER')[]) {
  if (!session) {
    return { error: 'Unauthorized: Session missing', status: 401 };
  }
  if (!allowedRoles.includes(session.role)) {
    return { error: 'Forbidden: Insufficient role permissions', status: 403 };
  }
  return null;
}
