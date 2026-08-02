import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/password';
import { z } from 'zod';

const ResetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

/**
 * POST /api/auth/reset-password
 *
 * Verifies the provided raw reset token against stored SHA-256 hashes,
 * checks token expiration, updates the user's password using bcrypt,
 * invalidates the reset token to prevent reuse, and logs an audit entry.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ResetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.errors[0]?.message || 'Invalid input';
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { token, newPassword } = parsed.data;

    // Hash the raw token from the URL to match the stored database SHA-256 hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find active user matching token and verify token has not expired
    const user = await db.user.findFirst({
      where: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid or expired password reset token. Please request a new link.' },
        { status: 400 }
      );
    }

    // Hash the new password with bcrypt (SALT_ROUNDS = 12)
    const newPasswordHash = await hashPassword(newPassword);

    // Update password and invalidate reset token/expiry to prevent token reuse
    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newPasswordHash,
        resetPasswordToken: null,
        resetPasswordExpires: null,
      },
    });

    // Record security audit log
    await db.auditLog.create({
      data: {
        action: 'PASSWORD_RESET_COMPLETED',
        entityType: 'User',
        entityId: user.id,
        metadata: JSON.stringify({ email: user.email, completedAt: new Date().toISOString() }),
        userId: user.id,
        workspaceId: user.workspaceId,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Password reset successful. You can now log in with your new password.',
    });
  } catch (error: any) {
    console.error('[POST /api/auth/reset-password]', error);
    return NextResponse.json(
      { error: 'Failed to reset password. Please try again.' },
      { status: 500 }
    );
  }
}
