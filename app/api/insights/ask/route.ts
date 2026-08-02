import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { askLoopGroundedQA } from '@/lib/ai';
import { semanticSearch } from '@/lib/search';
import { db } from '@/lib/db';
import { AskSchema, parseBody } from '@/lib/schemas';

export async function POST(req: Request) {
  // 1. Auth
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // 2. Validate input — enforces min 1 char, max 1000 chars (from AskSchema)
    const parsed = parseBody(AskSchema, await req.json());
    if ('error' in parsed) {
      return NextResponse.json(parsed, { status: 400 });
    }
    const { question } = parsed.data;

    // 3. Semantic retrieval — workspace-scoped, similarity-filtered, top 5 results.
    const topMatches = await semanticSearch(question, session.workspaceId, 5, 0.05);

    // 4. Hard gate: NEVER answer without retrieved context.
    //    If semantic search returns nothing (no workspace embeddings, or no items
    //    exceed the similarity threshold), return a structured refusal immediately.
    //    The AI function is not called at all — this prevents hallucination by
    //    construction, not just by prompt instruction.
    if (topMatches.length === 0) {
      return NextResponse.json({
        answer:
          'No relevant feedback was found in your workspace for this question. ' +
          'Try adding more feedback via the Inbox, importing a CSV, or rephrasing your query.',
        citedFeedbackIds: [],
        citedItems: [],
        retrievedCount: 0,
      });
    }

    // 5. Grounded Q&A synthesis via Gemini AI (or rule-based fallback).
    //    sentimentScore is included in context so Gemini can reason about signal strength.
    const qaResult = await askLoopGroundedQA(
      question,
      topMatches.map(f => ({
        id: f.id,
        content: f.content,
        channel: f.channel,
        sentiment: f.sentiment,
        sentimentScore: f.sentimentScore,
      }))
    );

    // 6. Hydrate cited feedback records for frontend display.
    //    workspaceId filter is a second-layer ownership guard — the LLM received
    //    only workspace-scoped context, but we re-verify so a crafted AI response
    //    cannot be used to leak cross-workspace data via a fabricated ID.
    const citedItems = qaResult.citedFeedbackIds.length > 0
      ? await db.feedback.findMany({
          where: {
            id: { in: qaResult.citedFeedbackIds },
            workspaceId: session.workspaceId,
          },
          select: {
            id: true,
            content: true,
            channel: true,
            sentiment: true,
            sentimentScore: true,
            featureArea: true,
            customerLabel: true,
            company: true,
            createdAt: true,
          },
        })
      : [];

    return NextResponse.json({
      answer: qaResult.answer,
      citedFeedbackIds: qaResult.citedFeedbackIds,
      citedItems,
      retrievedCount: topMatches.length,
    });
  } catch (error: any) {
    console.error('[POST /api/insights/ask]', error);
    return NextResponse.json({ error: error.message || 'Ask LOOP failed' }, { status: 500 });
  }
}
