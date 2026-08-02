import { NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { db } from '@/lib/db';
import { classifyFeedback } from '@/lib/ai';
import { serializeTags } from '@/lib/tags';
import { parseBody } from '@/lib/schemas';
import { generateSimpleEmbedding } from '@/lib/search';
import { z } from 'zod';

// Relaxed import schema: content is optional at the Zod level because the
// incoming CSV/JSON may use an alias column (description, feedback, review,
// text).  `.passthrough()` ensures those alias keys survive Zod stripping.
// The real content-presence check happens AFTER alias resolution in the loop.
const RelaxedImportSchema = z.object({
  items: z.array(
    z.object({
      content: z.string().optional(),
      channel: z.string().nullable().optional(),
      customerLabel: z.string().nullable().optional(),
      customer_label: z.string().nullable().optional(),
      company: z.string().nullable().optional(),
      country: z.string().nullable().optional(),
    }).passthrough()
  ).min(1, 'At least one item required').max(500, 'Maximum 500 items per import'),
});

export async function POST(req: Request) {
  const session = await getSession();
  const guard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (guard) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const parsed = parseBody(RelaxedImportSchema, await req.json());
  if ('error' in parsed) return NextResponse.json(parsed, { status: 400 });
  const { items } = parsed.data;

  const existingThemes = await db.theme.findMany({
    where: { workspaceId: session!.workspaceId },
    select: { name: true },
  });

  const results = { imported: 0, failed: 0, errors: [] as string[] };

  for (const item of items) {
    try {
      // Resolve flexible content column names to the canonical 'content' key.
      // Accepts: content, Content, description, Description, feedback, Feedback,
      //          review, Review, text, Text
      if (!item.content) {
        const CONTENT_ALIASES = ['description', 'feedback', 'review', 'text'];
        const record = item as Record<string, any>;
        for (const alias of CONTENT_ALIASES) {
          const val = record[alias] || record[alias.charAt(0).toUpperCase() + alias.slice(1)];
          if (val) { item.content = val; break; }
        }
      }
      if (!item.content) { results.failed++; continue; }
      const aiResult = await classifyFeedback(item.content, existingThemes.map((t: any) => t.name));
      const feedback = await db.feedback.create({
        data: {
          content: item.content,
          channel: item.channel || 'Import',
          customerLabel: item.customerLabel || item.customer_label || 'Standard Customer',
          company: item.company || null,
          country: item.country || null,
          sentiment: aiResult.sentiment,
          sentimentScore: aiResult.sentimentScore,
          status: 'NEW',
          featureArea: aiResult.featureArea,
          rationale: aiResult.rationale,
          // Serialize AI themes into the tags JSON string column
          tags: serializeTags(Array.isArray(aiResult.themes) ? aiResult.themes : []),
          workspaceId: session!.workspaceId,
        },
      });
      // Attach themes
      for (const themeName of aiResult.themes) {
        let theme = await db.theme.findFirst({ where: { name: themeName, workspaceId: session!.workspaceId } });
        if (!theme) {
          theme = await db.theme.create({ data: { name: themeName, workspaceId: session!.workspaceId } });
        }
        await db.feedbackTheme.create({ data: { feedbackId: feedback.id, themeId: theme.id, confidence: 0.85 } });
      }
      // Generate and store vector embedding so item is searchable via Ask LOOP
      const vector = generateSimpleEmbedding(item.content);
      await db.embedding.upsert({
        where: { feedbackId: feedback.id },
        create: { feedbackId: feedback.id, vectorJson: JSON.stringify(vector) },
        update: { vectorJson: JSON.stringify(vector) },
      });
      results.imported++;
    } catch (e: any) {
      results.failed++;
      results.errors.push(e.message);
    }
  }

  await db.auditLog.create({
    data: {
      action: 'FEEDBACK_IMPORTED',
      entityType: 'Feedback',
      metadata: JSON.stringify({ imported: results.imported, failed: results.failed }),
      userId: session!.id,
      workspaceId: session!.workspaceId,
    },
  });

  return NextResponse.json(results);
}
