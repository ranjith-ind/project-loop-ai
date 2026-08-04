import { NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { detectThemes } from '@/lib/ai';

// ─── Route handler ───────────────────────────────────────────────────────────

export async function POST() {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const workspaceId = session!.workspaceId;

  try {
    // 1. Load all feedback in workspace (content capped for AI context window)
    const feedbacks = await db.feedback.findMany({
      where: { workspaceId },
      select: { id: true, content: true, featureArea: true, sentiment: true },
    });

    if (feedbacks.length === 0) {
      return NextResponse.json({ error: 'No feedback to cluster' }, { status: 400 });
    }

    // 2. Load existing themes so Gemini can prefer reusing them
    const existingThemes = await db.theme.findMany({
      where: { workspaceId },
      select: { id: true, name: true },
    });
    const existingThemeMap = new Map(existingThemes.map(t => [t.name.toLowerCase(), t.id]));

    // 3. AI Theme Detection & Clustering — Gemini groups feedback into themes with confidence scores
    const { clusters } = await detectThemes(feedbacks, existingThemes.map(t => t.name));

    let themesCreated = 0;
    let themesUpdated = 0;
    let feedbacksTagged = 0;

    for (const cluster of clusters) {
      // 4. Upsert theme — reuse existing theme if name matches (case-insensitive),
      //    update its description if Gemini produced a better one, otherwise create.
      const nameKey = cluster.themeName.toLowerCase();
      let themeId = existingThemeMap.get(nameKey);

      if (!themeId) {
        // Create new theme
        const theme = await db.theme.create({
          data: {
            name: cluster.themeName,
            description: cluster.description,
            workspaceId,
          },
        });
        themeId = theme.id;
        existingThemeMap.set(nameKey, themeId);
        themesCreated++;
      } else {
        // Update description on existing theme if AI produced a non-empty one
        if (cluster.description.trim()) {
          await db.theme.update({
            where: { id: themeId },
            data: { description: cluster.description },
          });
          themesUpdated++;
        }
      }

      // 5. Batch-upsert FeedbackTheme links — skip already-linked pairs using
      //    createMany + skipDuplicates to avoid N+1 per-item queries.
      //    The @@unique([feedbackId, themeId]) constraint makes this safe.
      const existingLinks = await db.feedbackTheme.findMany({
        where: {
          themeId,
          feedbackId: { in: cluster.feedbackIds },
        },
        select: { feedbackId: true },
      });
      const linkedIds = new Set(existingLinks.map(l => l.feedbackId));
      const newLinks = cluster.feedbackIds
        .filter(id => !linkedIds.has(id))
        .map(feedbackId => ({
          feedbackId,
          themeId: themeId!,
          confidence: cluster.confidence,
        }));

      if (newLinks.length > 0) {
        await db.feedbackTheme.createMany({ data: newLinks });
        feedbacksTagged += newLinks.length;
      }
    }

    // 6. Audit log
    await db.auditLog.create({
      data: {
        action: 'THEMES_CLUSTERED',
        entityType: 'Theme',
        entityId: workspaceId,
        metadata: JSON.stringify({
          themesCreated,
          themesUpdated,
          feedbacksTagged,
          clusterCount: clusters.length,
          aiPowered: !!process.env.GEMINI_API_KEY,
        }),
        userId: session!.id,
        workspaceId,
      },
    });

    const summaryParts: string[] = [];
    if (themesCreated > 0) summaryParts.push(`${themesCreated} new theme${themesCreated !== 1 ? 's' : ''} created`);
    if (themesUpdated > 0) summaryParts.push(`${themesUpdated} existing theme${themesUpdated !== 1 ? 's' : ''} updated`);
    summaryParts.push(`${feedbacksTagged} feedback item${feedbacksTagged !== 1 ? 's' : ''} tagged`);

    return NextResponse.json({
      success: true,
      themesCreated,
      themesUpdated,
      feedbacksTagged,
      clusterCount: clusters.length,
      message: summaryParts.join(' · '),
    });
  } catch (error: any) {
    console.error('[POST /api/insights/cluster]', error);
    return NextResponse.json({ error: error.message || 'Clustering failed' }, { status: 500 });
  }
}
