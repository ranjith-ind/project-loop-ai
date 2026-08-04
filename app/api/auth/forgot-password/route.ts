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

    console.log(`[Forgot Password] Processing reset request for email: ${normalizedEmail}`);

    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      console.log(`[Forgot Password] Non-existent email requested reset: ${normalizedEmail} (returning generic response)`);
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

    // Build reset URL using process.env.APP_URL, Vercel URL header, or request origin
    const originHeader = req.headers.get('origin') || req.headers.get('host');
    let appUrl = process.env.APP_URL || process.env.NEXTAUTH_URL || '';
    
    if (!appUrl || appUrl.includes('localhost')) {
      if (process.env.VERCEL_URL) {
        appUrl = `https://${process.env.VERCEL_URL}`;
      } else if (originHeader && !originHeader.includes('localhost')) {
        appUrl = originHeader.startsWith('http') ? originHeader : `https://${originHeader}`;
      }
    }
    if (!appUrl) appUrl = 'http://localhost:3000';
    appUrl = appUrl.replace(/\/$/, '');

    const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;

    console.log(`[Forgot Password] Generated reset token for ${user.email}, expiry: ${tokenExpiry.toISOString()}`);

    // Send email via Nodemailer Gmail SMTP
    const emailSent = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });

    if (emailSent) {
      console.log(`[Forgot Password] Email sent successfully to ${user.email}`);
    } else {
      console.warn(`[Forgot Password] Warning: SMTP delivery failed for ${user.email}`);
    }

    // Audit log entry for tracking reset requests
    await db.auditLog.create({
      data: {
        action: 'PASSWORD_RESET_REQUESTED',
        entityType: 'User',
        entityId: user.id,
        metadata: JSON.stringify({ email: user.email, expiresAt: tokenExpiry.toISOString(), emailSent }),
        userId: user.id,
        workspaceId: user.workspaceId,
      },
    });

    return NextResponse.json(responsePayload, { status: 200 });
  } catch (error: any) {
    console.error('[POST /api/auth/forgot-password] Unexpected error:', error);
    // Generic response even on internal failure to maintain security posture
    return NextResponse.json(
      { message: 'If an account with that email exists, a password reset link has been sent.' },
      { status: 200 }
    );
  }
}
