import { NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';

// ─── AI Theme Clustering ─────────────────────────────────────────────────────

interface AIClusterResult {
  clusters: Array<{
    themeName: string;
    description: string;
    feedbackIds: string[];
    confidence: number;
  }>;
}

/**
 * Calls Gemini to group a set of feedback items into semantic themes.
 * Returns structured cluster assignments with confidence scores.
 *
 * Falls back to featureArea grouping when Gemini is unavailable.
 */
async function clusterWithAI(
  feedbacks: Array<{ id: string; content: string; featureArea: string | null; sentiment: string }>,
  existingThemeNames: string[]
): Promise<AIClusterResult> {
  const apiKey = process.env.GEMINI_API_KEY;

  // Build a compact representation to stay within Gemini context limits
  const feedbackBlock = feedbacks
    .map(f => `[ID:${f.id}] (${f.featureArea || 'General'}, ${f.sentiment}): "${f.content.slice(0, 150)}"`)
    .join('\n');

  const existingHint = existingThemeNames.length > 0
    ? `Prefer reusing these existing theme names where appropriate: ${existingThemeNames.join(', ')}.`
    : '';

  if (apiKey) {
    try {
      const prompt = `You are an AI Theme Clustering engine for a customer feedback intelligence platform.

Analyse the following customer feedback items and group them into meaningful product themes.

RULES:
1. Each theme must represent a coherent product or experience area.
2. ${existingHint || 'Create clear, descriptive theme names.'}
3. Every feedback item must be assigned to exactly one theme.
4. Return 3 to 10 themes — not too granular, not too broad.
5. Confidence is a float from 0.5 to 1.0 reflecting how clearly the feedback matches the theme.
6. Only include feedback IDs from the list below — do NOT fabricate IDs.

Feedback Items (${feedbacks.length} total):
${feedbackBlock}

Return ONLY valid JSON — no markdown, no commentary:
{
  "clusters": [
    {
      "themeName": "Theme Name",
      "description": "One sentence description of what feedback this theme covers",
      "feedbackIds": ["id1", "id2"],
      "confidence": 0.92
    }
  ]
}`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        const jsonText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (jsonText) {
          const parsed = JSON.parse(jsonText) as AIClusterResult;
          // Validate: only allow feedback IDs that were actually provided
          const validIds = new Set(feedbacks.map(f => f.id));
          const sanitised: AIClusterResult = {
            clusters: parsed.clusters
              .filter(c => c.themeName && Array.isArray(c.feedbackIds))
              .map(c => ({
                themeName: String(c.themeName).slice(0, 80),
                description: String(c.description || '').slice(0, 255),
                feedbackIds: c.feedbackIds.filter(id => validIds.has(id)),
                confidence: typeof c.confidence === 'number'
                  ? Math.max(0.5, Math.min(1.0, c.confidence))
                  : 0.80,
              }))
              .filter(c => c.feedbackIds.length > 0),
          };
          if (sanitised.clusters.length > 0) return sanitised;
        }
      }
    } catch (e) {
      console.warn('[clusterWithAI] Gemini call failed, falling back to featureArea grouping:', e);
    }
  }

  // ── Deterministic fallback: group by featureArea ──────────────────────────
  const groupMap = new Map<string, string[]>();
  for (const f of feedbacks) {
    const area = f.featureArea || 'General Feedback';
    if (!groupMap.has(area)) groupMap.set(area, []);
    groupMap.get(area)!.push(f.id);
  }

  return {
    clusters: Array.from(groupMap.entries()).map(([area, ids]) => ({
      themeName: area,
      description: `Customer feedback related to ${area}`,
      feedbackIds: ids,
      confidence: 0.80,
    })),
  };
}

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

    // 3. AI clustering — Gemini groups feedback into themes with confidence scores
    const { clusters } = await clusterWithAI(feedbacks, existingThemes.map(t => t.name));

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
