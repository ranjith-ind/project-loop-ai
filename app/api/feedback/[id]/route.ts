import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { classifyFeedback } from '@/lib/ai';
import { normalizeTags, serializeTags } from '@/lib/tags';
import { FeedbackUpdateSchema, parseBody } from '@/lib/schemas';
import { generateSimpleEmbedding } from '@/lib/search';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const feedback = await db.feedback.findFirst({
    where: { id: params.id, workspaceId: session.workspaceId },
    include: { themes: { include: { theme: true } } },
  });
  if (!feedback) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json({ feedback: { ...feedback, tags: normalizeTags(feedback.tags) } });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });
  
  const parsed = parseBody(FeedbackUpdateSchema, await req.json());
  if ('error' in parsed) return NextResponse.json(parsed, { status: 400 });
  const body = parsed.data;
  
  // Reclassify with AI if requested
  if (body.action === 'reclassify') {
    const feedback = await db.feedback.findFirst({ where: { id: params.id, workspaceId: session!.workspaceId } });
    if (!feedback) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const existingThemes = await db.theme.findMany({ where: { workspaceId: session!.workspaceId }, select: { name: true } });
    const aiResult = await classifyFeedback(feedback.content, existingThemes.map(t => t.name));

    // Remove all existing theme associations so re-attach (step 2) starts clean.
    // This prevents stale FeedbackTheme rows from inflating old theme counts in
    // aggregate views (Themes page, Analytics theme velocity, Reports).
    await db.feedbackTheme.deleteMany({ where: { feedbackId: params.id } });

    // Re-attach updated themes: reuse existing Theme records, create only when absent.
    // Mirrors the identical pattern used in POST /api/feedback to prevent duplicates.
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
        // Persist refreshed AI tags back to the tags column
        tags: serializeTags(Array.isArray(aiResult.themes) ? aiResult.themes : []),
      },
    });
    // Upsert embedding — backfills items that existed before the embedding pipeline,
    // and keeps the vector consistent with the current content.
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
  
  // Regular status update
  const allowed = ['status', 'priority', 'customerLabel', 'company', 'country'];
  const updateData: Record<string, unknown> = {};
  if (body.status !== undefined) updateData.status = body.status;
  if (body.priority !== undefined) updateData.priority = body.priority;
  if (body.customerLabel !== undefined) updateData.customerLabel = body.customerLabel;
  if (body.company !== undefined) updateData.company = body.company;
  if (body.country !== undefined) updateData.country = body.country;
  const updated = await db.feedback.update({
    where: { id: params.id },
    data: updateData,
    include: { themes: { include: { theme: true } } },
  });
  await db.auditLog.create({
    data: {
      action: 'FEEDBACK_UPDATED',
      entityType: 'Feedback', 
      entityId: params.id,
      metadata: JSON.stringify(updateData),
      userId: session!.id,
      workspaceId: session!.workspaceId,
    },
  });
  return NextResponse.json({ feedback: { ...updated, tags: normalizeTags(updated.tags) } });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });
  await db.feedback.deleteMany({ where: { id: params.id, workspaceId: session!.workspaceId } });
  await db.auditLog.create({
    data: {
      action: 'FEEDBACK_DELETED',
      entityType: 'Feedback',
      entityId: params.id,
      metadata: JSON.stringify({ deletedAt: new Date().toISOString() }),
      userId: session!.id,
      workspaceId: session!.workspaceId,
    },
  });
  return NextResponse.json({ success: true });
}
