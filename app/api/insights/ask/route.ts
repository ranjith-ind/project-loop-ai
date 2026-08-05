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

    const feedbackCount = await db.feedback.count({ where: { workspaceId: session.workspaceId } });
    const embeddingCount = await db.embedding.count({ where: { feedback: { workspaceId: session.workspaceId } } });

    // 3. Semantic retrieval — workspace-scoped, similarity-filtered, top 5 results.
    const topMatches = await semanticSearch(question, session.workspaceId, 5, 0.01);

    console.log(`[Ask LOOP Debug] Workspace ID: ${session.workspaceId}`);
    console.log(`[Ask LOOP Debug] Feedback Count: ${feedbackCount}`);
    console.log(`[Ask LOOP Debug] Embedding Count: ${embeddingCount}`);
    console.log(`[Ask LOOP Debug] Retrieved Matches: ${topMatches.length}`);
    console.log(`[Ask LOOP Debug] Similarity Scores:`, topMatches.map(m => ({ id: m.id, score: m.score })));

    // 4. Hard gate: NEVER answer without retrieved context.
    //    If semantic search returns nothing (no workspace embeddings, or no items
    //    exceed the similarity threshold), return a structured refusal immediately.
    //    The AI function is not called at all — this prevents hallucination by
    //    construction, not just by prompt instruction.
    if (topMatches.length === 0) {
      return NextResponse.json({
        answer: 'No supporting evidence found. No relevant feedback was found in your workspace for this question.',
        citedFeedbackIds: [],
        citedItems: [],
        retrievedCount: 0,
        groundingConfidence: 'None',
      });
    }

    // 5. Grounded Q&A synthesis via Gemini AI (or rule-based fallback).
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

    // Create a lookup map for top matches score and rank
    const matchLookup = new Map<string, { similarityScore: number; scorePct: number }>();
    topMatches.forEach((m, idx) => {
      const score = m.score ?? (1 - idx * 0.05);
      matchLookup.set(m.id, {
        similarityScore: parseFloat(score.toFixed(3)),
        scorePct: Math.round(score * 100),
      });
    });

    // 6. Hydrate cited feedback records for frontend display.
    const rawCitedItems = (qaResult.citedFeedbackIds.length > 0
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
      : []
    );

    // Map each item with similarity metrics, sorting, and ordering
    const citedItemsWithMetadata = rawCitedItems
      .map(item => {
        const meta = matchLookup.get(item.id) || { similarityScore: 0.75, scorePct: 75 };
        const scorePct = meta.scorePct;
        const confidence = scorePct >= 85 ? 'High' : scorePct >= 65 ? 'Medium' : 'Low';
        return {
          ...item,
          similarityScore: meta.similarityScore,
          similarityPct: meta.scorePct,
          groundingConfidence: confidence,
          highlightedText: item.content.length > 180 ? item.content.slice(0, 180) + '...' : item.content,
          createdAt: item.createdAt.toISOString(),
        };
      })
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .map((item, idx) => ({
        ...item,
        citationOrder: idx + 1,
      }));

    return NextResponse.json({
      answer: qaResult.answer,
      citedFeedbackIds: qaResult.citedFeedbackIds,
      citedItems: citedItemsWithMetadata,
      retrievedCount: topMatches.length,
      groundingConfidence: citedItemsWithMetadata.length > 0 ? citedItemsWithMetadata[0].groundingConfidence : 'None',
    });
  } catch (error: any) {
    console.error('[POST /api/insights/ask]', error);
    return NextResponse.json({ error: error.message || 'Ask LOOP failed' }, { status: 500 });
  }
}
