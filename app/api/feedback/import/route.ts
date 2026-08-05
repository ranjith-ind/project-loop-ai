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

function detectHeaderMapping(
  headers: string[],
  sampleRows: Record<string, any>[] = []
): { mapping: Record<string, string>; detectedColumns: string[] } {
  const mapping: Record<string, string> = {};
  const schemaLabelMap: Record<string, string> = {
    content: 'Content',
    channel: 'Channel',
    company: 'Company',
    customer_label: 'Customer Label',
    country: 'Country',
    sentiment: 'Sentiment',
    status: 'Status'
  };

  const ALIAS_GROUPS: Record<string, string[]> = {
    content: [
      'content', 'feedback', 'review', 'reviewtext', 'reviewbody', 'reviewcontent',
      'customerfeedback', 'text', 'message', 'comment', 'comments', 'body', 'description',
      'tweet', 'post', 'complaint', 'feedbacktext', 'summary', 'opinion', 'statement',
      'caption', 'ticketcontent', 'userreview', 'userfeedback'
    ],
    channel: ['channel', 'source', 'platform', 'origin', 'medium', 'application', 'app', 'store', 'site'],
    company: ['company', 'organization', 'organisation', 'brand', 'vendor', 'product', 'airline', 'business', 'seller'],
    customer_label: ['customer', 'customerlabel', 'customername', 'username', 'user', 'author', 'client', 'reviewer', 'profile', 'handle'],
    country: ['country', 'location', 'region', 'nation', 'state', 'city', 'place', 'locale'],
    sentiment: ['sentiment', 'rating', 'score', 'stars', 'priorityscore'],
    status: ['status', 'state']
  };

  const mappedSchemaKeys = new Set<string>();
  const normalize = (str: string) => str.toLowerCase().replace(/[^a-z0-9]/g, '');

  // 1. Exact target key matching
  for (const h of headers) {
    const norm = normalize(h);
    for (const key of Object.keys(ALIAS_GROUPS)) {
      if (norm === normalize(key)) {
        mapping[h] = key;
        mappedSchemaKeys.add(key);
        break;
      }
    }
  }

  // 2. Expanded alias list matching
  for (const h of headers) {
    if (mapping[h]) continue;
    const norm = normalize(h);

    let bestKey: string | null = null;
    let highestConfidence = 0;

    for (const [key, aliases] of Object.entries(ALIAS_GROUPS)) {
      if (mappedSchemaKeys.has(key)) continue;

      if (aliases.includes(norm)) {
        let confidence = 0.8;
        if (norm === 'state') {
          if (key === 'country') confidence = 0.85;
          if (key === 'status') confidence = 0.7;
        }

        if (confidence > highestConfidence) {
          highestConfidence = confidence;
          bestKey = key;
        }
      }
    }

    if (bestKey) {
      mapping[h] = bestKey;
      mappedSchemaKeys.add(bestKey);
    }
  }

  // 3. Fuzzy / Partial substring matching
  if (!mappedSchemaKeys.has('content')) {
    const contentKeywords = ['review', 'feedback', 'comment', 'text', 'message', 'desc', 'opinion', 'tweet', 'post'];
    for (const h of headers) {
      if (mapping[h]) continue;
      const norm = normalize(h);
      if (contentKeywords.some(kw => norm.includes(kw))) {
        mapping[h] = 'content';
        mappedSchemaKeys.add('content');
        break;
      }
    }
  }

  const otherKeywords: Record<string, string[]> = {
    channel: ['channel', 'source', 'platform', 'site', 'medium'],
    company: ['company', 'brand', 'org', 'vendor', 'airline', 'product', 'business'],
    customer_label: ['customer', 'user', 'author', 'client', 'reviewer', 'profile'],
    country: ['country', 'location', 'region', 'nation']
  };

  for (const [key, keywords] of Object.entries(otherKeywords)) {
    if (mappedSchemaKeys.has(key)) continue;
    for (const h of headers) {
      if (mapping[h]) continue;
      const norm = normalize(h);
      if (keywords.some(kw => norm.includes(kw))) {
        mapping[h] = key;
        mappedSchemaKeys.add(key);
        break;
      }
    }
  }

  // 4. Longest Text Column Heuristic (Fallback for content)
  if (!mappedSchemaKeys.has('content') && sampleRows.length > 0) {
    let longestCol: string | null = null;
    let maxAvgLength = 0;

    for (const h of headers) {
      if (mapping[h]) continue;
      let totalLength = 0;
      let count = 0;

      for (const row of sampleRows.slice(0, 20)) {
        const val = row[h];
        if (val && typeof val === 'string') {
          totalLength += val.trim().length;
          count++;
        }
      }

      const avgLen = count > 0 ? totalLength / count : 0;
      if (avgLen > maxAvgLength) {
        maxAvgLength = avgLen;
        longestCol = h;
      }
    }

    if (longestCol && maxAvgLength >= 5) {
      mapping[longestCol] = 'content';
      mappedSchemaKeys.add('content');
    }
  }

  const detectedColumns = Object.entries(mapping).map(([h, key]) => `${h} → ${schemaLabelMap[key]}`);
  return { mapping, detectedColumns };
}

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

  const firstItemKeys = items.length > 0 ? Object.keys(items[0]) : [];
  const { mapping: rawMapping } = detectHeaderMapping(firstItemKeys, items);
  const schemaLabelMap: Record<string, string> = {
    content: 'Content',
    channel: 'Channel',
    company: 'Company',
    customer_label: 'Customer Label',
    country: 'Country',
    sentiment: 'Sentiment',
    status: 'Status'
  };
  const detectedMappingDisplay: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawMapping)) {
    detectedMappingDisplay[k] = schemaLabelMap[v];
  }

  const results = {
    imported: 0,
    skipped: 0,
    duplicates: 0,
    failed: 0,
    errors: [] as string[],
    mapping: detectedMappingDisplay,
    failedRows: [] as Array<{ content: string; channel: string; reason: string }>,
  };

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    try {
      const record = item as Record<string, any>;

      // Resolve attributes using header mapping or direct keys
      const mapped: Record<string, any> = {};
      for (const [rawKey, schemaKey] of Object.entries(rawMapping)) {
        mapped[schemaKey] = record[rawKey];
      }
      // Direct key fallbacks if mapping didn't find them
      if (!mapped.content && record.content) mapped.content = record.content;
      if (!mapped.channel && record.channel) mapped.channel = record.channel;

      // 1. Content: required
      const content = mapped.content;
      if (!content || !String(content).trim()) {
        results.failed++;
        results.errors.push(`Row ${idx + 1}: Missing feedback content`);
        results.failedRows.push({
          content: String(content || ''),
          channel: String(mapped.channel || 'Unknown'),
          reason: 'Missing feedback content',
        });
        continue;
      }

      const cleanContent = String(content).trim();

      // 2. Channel: required (default to "Unknown" if missing)
      const channel = (mapped.channel !== undefined && mapped.channel !== null && String(mapped.channel).trim()) ? String(mapped.channel).trim() : 'Unknown';

      // 3. Duplicate Detection based on (content, channel, workspaceId)
      const existingDuplicate = await db.feedback.findFirst({
        where: {
          content: cleanContent,
          channel: channel,
          workspaceId: session!.workspaceId,
        },
        select: { id: true },
      });

      if (existingDuplicate) {
        results.duplicates++;
        results.skipped++;
        continue;
      }

      // 4. Company: default to ""
      const company = (mapped.company !== undefined && mapped.company !== null) ? String(mapped.company).trim() : '';

      // 5. Customer label: default to ""
      const customerLabel = (mapped.customer_label !== undefined && mapped.customer_label !== null) ? String(mapped.customer_label).trim() : '';

      // 6. Country: default to null
      const country = (mapped.country !== undefined && mapped.country !== null && String(mapped.country).trim()) ? String(mapped.country).trim() : null;

      // 7. Optional parameters pass-through
      const sourceRef = record.source_ref || record.sourceRef || null;
      const priority = mapped.sentiment !== undefined ? 'MEDIUM' : (record.priority || 'MEDIUM');
      const status = mapped.status !== undefined && mapped.status !== null ? String(mapped.status).trim() : (record.status || 'NEW');
      const rawTags = record.tags;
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

      const aiResult = await classifyFeedback(cleanContent, existingThemes.map((t: any) => t.name));
      const feedback = await db.feedback.create({
        data: {
          content: cleanContent,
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
      const vector = generateSimpleEmbedding(cleanContent);
      await db.embedding.upsert({
        where: { feedbackId: feedback.id },
        create: { feedbackId: feedback.id, vectorJson: JSON.stringify(vector) },
        update: { vectorJson: JSON.stringify(vector) },
      });
      results.imported++;
    } catch (e: any) {
      results.failed++;
      results.errors.push(`Row ${idx + 1}: ${e.message}`);
      results.failedRows.push({
        content: String(item.content || ''),
        channel: String(item.channel || 'Unknown'),
        reason: e.message || 'Import error',
      });
    }
  }

  await db.auditLog.create({
    data: {
      action: 'FEEDBACK_IMPORTED',
      entityType: 'Feedback',
      metadata: JSON.stringify({ imported: results.imported, skipped: results.skipped, duplicates: results.duplicates, failed: results.failed }),
      userId: session!.id,
      workspaceId: session!.workspaceId,
    },
  });

  return NextResponse.json(results);
}
