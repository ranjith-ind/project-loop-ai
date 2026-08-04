import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';
import { sendPasswordResetEmail } from '@/lib/email';
import { z } from 'zod';

const ForgotPasswordSchema = z.object({
  email: z.string().email('Valid email address required'),
});

/**
 * POST /api/auth/forgot-password
 *
 * Requests a password reset link for the given email address.
 * Generates a cryptographically secure token, stores its SHA-256 hash
 * and a 1-hour expiry in the database, and dispatches an HTML email.
 *
 * SECURITY REQUIREMENT:
 * Never expose whether an email exists in the system.
 * Always return HTTP 200 with generic success message.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ForgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Valid email address required' },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    // Standardized response message to prevent email enumeration attacks
    const responsePayload = {
      message: 'If an account with that email exists, a password reset link has been sent.',
    };

    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      // Return 200 without exposing user non-existence
      return NextResponse.json(responsePayload, { status: 200 });
    }

    // Generate cryptographically secure 32-byte token (64 hex characters)
    const rawToken = crypto.randomBytes(32).toString('hex');

    // Store ONLY the SHA-256 hashed token in the database for security
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    // Set token expiration to 1 hour from current timestamp
    const tokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db.user.update({
      where: { id: user.id },
      data: {
        resetPasswordToken: hashedToken,
        resetPasswordExpires: tokenExpiry,
      },
    });

    // Build reset URL using process.env.APP_URL
    const appUrl = (process.env.APP_URL || '').replace(/\/$/, '');
    const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;

    // Send email asynchronously via Nodemailer
    const sent = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });

    console.log("Password reset email sent:", sent);

    if (!sent) {
      console.error("SMTP mail sending failed");
    }
    // Audit log entry for tracking reset requests
    await db.auditLog.create({
      data: {
        action: 'PASSWORD_RESET_REQUESTED',
        entityType: 'User',
        entityId: user.id,
        metadata: JSON.stringify({ email: user.email, expiresAt: tokenExpiry.toISOString() }),
        userId: user.id,
        workspaceId: user.workspaceId,
      },
    });

    return NextResponse.json(responsePayload, { status: 200 });
  } catch (error: any) {
    console.error('[POST /api/auth/forgot-password]', error);
    // Generic response even on internal failure to maintain security posture
    return NextResponse.json(
      { message: 'If an account with that email exists, a password reset link has been sent.' },
      { status: 200 }
    );
  }
}
