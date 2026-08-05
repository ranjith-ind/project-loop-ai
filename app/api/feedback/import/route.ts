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
      source_ref: z.string().nullable().optional(),
      sourceRef: z.string().nullable().optional(),
      tags: z.any().optional(),
      priority: z.string().nullable().optional(),
      status: z.string().nullable().optional(),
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
      const record = item as Record<string, any>;
      
      // Resolve aliases using case-insensitive checks
      const findVal = (keys: string[]): any => {
        for (const k of keys) {
          const val = record[k] ?? record[k.charAt(0).toUpperCase() + k.slice(1)] ?? record[k.toLowerCase()];
          if (val !== undefined && val !== null) return val;
        }
        return undefined;
      };

      // 1. Content: required
      const content = findVal(['content', 'feedback', 'review', 'description', 'text']);
      if (!content || !String(content).trim()) {
        results.failed++;
        results.errors.push("Required columns missing. Expected at least Content and Channel.");
        continue;
      }

      // 2. Channel: required (default to "Unknown" if missing)
      const rawChannel = findVal(['channel', 'source', 'platform']);
      const channel = (rawChannel !== undefined && rawChannel !== null && String(rawChannel).trim()) ? String(rawChannel).trim() : 'Unknown';

      // 3. Company: default to ""
      const rawCompany = findVal(['company', 'organization', 'brand']);
      const company = (rawCompany !== undefined && rawCompany !== null) ? String(rawCompany).trim() : '';

      // 4. Customer label: default to ""
      const rawCustomer = findVal(['customer_label', 'customer', 'customer_name', 'customername', 'customerlabel', 'customerLabel']);
      const customerLabel = (rawCustomer !== undefined && rawCustomer !== null) ? String(rawCustomer).trim() : '';

      // 5. Country: default to null
      const rawCountry = findVal(['country', 'location']);
      const country = (rawCountry !== undefined && rawCountry !== null && String(rawCountry).trim()) ? String(rawCountry).trim() : null;

      // 6. Optional parameters pass-through
      const sourceRef = findVal(['source_ref', 'sourceref', 'sourceRef']) || null;
      const priority = findVal(['priority']) || 'MEDIUM';
      const status = findVal(['status']) || 'NEW';
      const rawTags = findVal(['tags']);
      let tagsArr: string[] = [];
      if (rawTags) {
        if (Array.isArray(rawTags)) {
          tagsArr = rawTags.map(String);
        } else if (typeof rawTags === 'string') {
          try {
            tagsArr = JSON.parse(rawTags);
            if (!Array.isArray(tagsArr)) tagsArr = [rawTags];
          } catch {
            tagsArr = [rawTags];
          }
        }
      }

      const aiResult = await classifyFeedback(String(content), existingThemes.map((t: any) => t.name));
      const feedback = await db.feedback.create({
        data: {
          content: String(content).trim(),
          channel,
          customerLabel,
          company: company || null,
          country,
          sourceRef: sourceRef ? String(sourceRef).trim() : null,
          sentiment: aiResult.sentiment,
          sentimentScore: aiResult.sentimentScore,
          priority: String(priority).trim(),
          status: String(status).trim(),
          featureArea: aiResult.featureArea,
          rationale: aiResult.rationale,
          // Serialize AI themes combined with optional imported tags into tags JSON string
          tags: serializeTags([...tagsArr, ...(Array.isArray(aiResult.themes) ? aiResult.themes : [])]),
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
      const vector = generateSimpleEmbedding(String(content));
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
