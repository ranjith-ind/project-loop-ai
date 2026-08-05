import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { classifyFeedback } from '@/lib/ai';
import { normalizeTags, serializeTags } from '@/lib/tags';
import { generateSimpleEmbedding } from '@/lib/search';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const feedback = await db.feedback.findFirst({
    where: { id: params.id, workspaceId: session!.workspaceId },
  });
  if (!feedback) return NextResponse.json({ error: 'Feedback not found' }, { status: 404 });

  const existingThemes = await db.theme.findMany({
    where: { workspaceId: session!.workspaceId },
    select: { name: true },
  });

  const aiResult = await classifyFeedback(feedback.content, existingThemes.map(t => t.name));

  // Remove existing theme assignments
  await db.feedbackTheme.deleteMany({ where: { feedbackId: params.id } });

  // Re-attach updated themes
  const newThemeNames = Array.isArray(aiResult.themes) ? aiResult.themes : [];
  for (const themeName of newThemeNames) {
    let theme = await db.theme.findFirst({
      where: { name: themeName, workspaceId: session!.workspaceId },
    });
    if (!theme) {
      theme = await db.theme.create({
        data: {
          name: themeName,
          description: `Auto-generated theme for ${themeName}`,
          workspaceId: session!.workspaceId,
        },
      });
    }
    await db.feedbackTheme.create({
      data: { feedbackId: params.id, themeId: theme.id, confidence: 0.9 },
    });
  }

  const updated = await db.feedback.update({
    where: { id: params.id },
    data: {
      sentiment: aiResult.sentiment,
      sentimentScore: aiResult.sentimentScore,
      featureArea: aiResult.featureArea,
      rationale: aiResult.rationale,
      tags: serializeTags(Array.isArray(aiResult.themes) ? aiResult.themes : []),
    },
  });

  // Refresh vector embedding
  const vector = generateSimpleEmbedding(feedback.content);
  await db.embedding.upsert({
    where: { feedbackId: params.id },
    create: { feedbackId: params.id, vectorJson: JSON.stringify(vector) },
    update: { vectorJson: JSON.stringify(vector) },
  });

  await db.auditLog.create({
    data: {
      action: 'FEEDBACK_RECLASSIFIED',
      entityType: 'Feedback',
      entityId: params.id,
      metadata: JSON.stringify({ sentiment: aiResult.sentiment, featureArea: aiResult.featureArea }),
      userId: session!.id,
      workspaceId: session!.workspaceId,
    },
  });

  return NextResponse.json({ feedback: { ...updated, tags: normalizeTags(updated.tags) } });
}
