import nodemailer from 'nodemailer';

interface SendPasswordResetEmailParams {
  to: string;
  name: string;
  resetUrl: string;
}

/**
 * Creates Nodemailer transporter using Gmail SMTP / environment variables.
 * Configuration read exclusively from environment variables:
 *  - SMTP_HOST (defaults to smtp.gmail.com)
 *  - SMTP_PORT (defaults to 587)
 *  - SMTP_USER
 *  - SMTP_PASS
 *  - EMAIL_FROM
 */
function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  const isSecure = port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure: isSecure,
    requireTLS: !isSecure,
    auth: user && pass ? { user, pass } : undefined,
    tls: {
      rejectUnauthorized: false,
    },
  });
}

/**
 * Generates responsive, professional HTML email template for password reset.
 */
function buildPasswordResetHtml({ name, resetUrl }: { name: string; resetUrl: string }): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password - Project LOOP</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #0A0A0A;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #FAFAFA;
    }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #0A0A0A;
      padding: 40px 0;
    }
    .main {
      background-color: #131313;
      margin: 0 auto;
      width: 100%;
      max-width: 520px;
      border-radius: 16px;
      border: 1px solid #2A2A2A;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
      overflow: hidden;
    }
    .header {
      padding: 32px 32px 24px 32px;
      border-bottom: 1px solid #222222;
    }
    .brand {
      display: inline-flex;
      align-items: center;
    }
    .logo-box {
      width: 32px;
      height: 32px;
      background-color: #FAFAFA;
      border-radius: 8px;
      color: #0A0A0A;
      font-weight: 700;
      font-size: 16px;
      line-height: 32px;
      text-align: center;
      display: inline-block;
    }
    .brand-title {
      font-size: 20px;
      font-weight: 700;
      color: #FAFAFA;
      margin-left: 12px;
      display: inline-block;
      vertical-align: middle;
      letter-spacing: -0.5px;
    }
    .content {
      padding: 32px;
    }
    h1 {
      font-size: 22px;
      font-weight: 600;
      color: #FAFAFA;
      margin: 0 0 16px 0;
      letter-spacing: -0.3px;
    }
    p {
      font-size: 14px;
      line-height: 1.6;
      color: #A1A1AA;
      margin: 0 0 20px 0;
    }
    .btn-container {
      margin: 28px 0;
      text-align: left;
    }
    .btn {
      display: inline-block;
      background-color: #FAFAFA;
      color: #0A0A0A;
      font-weight: 600;
      font-size: 14px;
      padding: 12px 28px;
      border-radius: 10px;
      text-decoration: none;
      transition: background-color 0.2s ease;
    }
    .plain-url-box {
      background-color: #181818;
      border: 1px solid #2A2A2A;
      border-radius: 10px;
      padding: 14px;
      word-break: break-all;
      font-family: monospace;
      font-size: 12px;
      color: #A1A1AA;
      margin-bottom: 24px;
    }
    .plain-url-box a {
      color: #FAFAFA;
      text-decoration: underline;
    }
    .notice {
      background-color: rgba(217, 119, 6, 0.1);
      border: 1px solid rgba(217, 119, 6, 0.25);
      border-radius: 10px;
      padding: 12px 16px;
      font-size: 13px;
      color: #D97706;
      margin-bottom: 24px;
    }
    .footer {
      padding: 24px 32px;
      border-top: 1px solid #222222;
      background-color: #0D0D0D;
      font-size: 12px;
      color: #71717A;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="main">
      <div class="header">
        <div class="brand">
          <div class="logo-box">L</div>
          <span class="brand-title">LOOP</span>
        </div>
      </div>
      <div class="content">
        <h1>Password Reset Request</h1>
        <p>Hello ${name || 'there'},</p>
        <p>We received a request to reset your password for your Project LOOP account. Click the button below to choose a new password:</p>

        <div class="btn-container">
          <a href="${resetUrl}" class="btn" target="_blank">Reset Password</a>
        </div>

        <div class="notice">
          ⏰ <strong>Note:</strong> This link is valid for <strong>1 hour</strong> only.
        </div>

        <p>If the button above does not work, copy and paste the following URL into your web browser:</p>
        <div class="plain-url-box">
          <a href="${resetUrl}" target="_blank">${resetUrl}</a>
        </div>

        <p style="margin-bottom: 0;">If you did not request a password reset, no further action is required. Your password will remain unchanged.</p>
      </div>
      <div class="footer">
        Project LOOP &bull; Customer Feedback Intelligence Platform<br>
        This is an automated message, please do not reply directly to this email.
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Sends a password reset email via Nodemailer.
 */
export async function sendPasswordResetEmail({ to, name, resetUrl }: SendPasswordResetEmailParams): Promise<boolean> {
  const from = process.env.EMAIL_FROM || `"Project LOOP" <no-reply@loop.ai>`;
  const transporter = createTransporter();

  console.log(`[SMTP Log] Attempting to send password reset email to: ${to} via ${process.env.SMTP_HOST || 'smtp.gmail.com'}:${process.env.SMTP_PORT || '587'}`);

  const html = buildPasswordResetHtml({ name, resetUrl });

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject: 'Reset Your Password - Project LOOP',
      html,
      text: `Hello ${name || 'there'},\n\nWe received a request to reset your password. Please visit the following link to choose a new password:\n\n${resetUrl}\n\nNote: This link is valid for 1 hour.\n\nIf you did not request a password reset, please ignore this email.`,
    });

    console.log(`[SMTP Log] Password reset email successfully dispatched to ${to}. Message ID: ${info.messageId}`);
    return true;
  } catch (error: any) {
    console.error(`[SMTP Error] Failed to dispatch password reset email to ${to}:`, error?.message || error);
    return false;
  }
}
