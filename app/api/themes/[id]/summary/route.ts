import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { generateThemeSummary } from '@/lib/ai';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    const guard = requireRole(session, ['ADMIN', 'ANALYST']);
    if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

    const theme = await db.theme.findFirst({
      where: { id: params.id, workspaceId: session!.workspaceId },
    });
    if (!theme) {
      return NextResponse.json({ error: 'Theme not found' }, { status: 404 });
    }

    // Get feedbacks associated with theme
    const feedbackThemes = await db.feedbackTheme.findMany({
      where: { themeId: params.id },
      include: {
        feedback: {
          select: {
            content: true,
            sentiment: true,
          },
        },
      },
    });

    const feedbacks = feedbackThemes.map(ft => ({
      content: ft.feedback.content,
      sentiment: ft.feedback.sentiment,
    }));

    if (feedbacks.length === 0) {
      return NextResponse.json({ error: 'Cannot generate summary for theme with no feedback items' }, { status: 400 });
    }

    // Call Gemini AI
    const summary = await generateThemeSummary(theme.name, feedbacks);

    // Persist summary in the theme description field
    const updatedTheme = await db.theme.update({
      where: { id: params.id },
      data: { description: summary },
    });

    // Record audit log
    await db.auditLog.create({
      data: {
        action: 'THEME_SUMMARY_GENERATED',
        entityType: 'Theme',
        entityId: params.id,
        metadata: JSON.stringify({ name: theme.name }),
        userId: session!.id,
        workspaceId: session!.workspaceId,
      },
    });

    return NextResponse.json({ summary, theme: updatedTheme });
  } catch (error) {
    console.error('[POST /api/themes/[id]/summary]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
