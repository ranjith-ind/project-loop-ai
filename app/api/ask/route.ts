import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { semanticSearch } from '@/lib/search';
import { db } from '@/lib/db';
import { AskSchema, parseBody } from '@/lib/schemas';
import { askLoopGroundedQA } from '@/lib/ai';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session?.workspaceId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Role Validation
  if (!['ADMIN', 'ANALYST', 'VIEWER'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = parseBody(AskSchema, body);
    if ('error' in parsed) {
      return NextResponse.json(parsed, { status: 400 });
    }
    const { question } = parsed.data;
    const workspaceId = session.workspaceId;

    // 1. Audit Log Generation
    await db.auditLog.create({
      data: {
        action: 'ASK_LOOP_QUERY',
        entityType: 'FEEDBACK',
        metadata: JSON.stringify({ question }),
        userId: session.id,
        workspaceId,
      },
    });

    // 2. Semantic Search — workspace-scoped
    const topMatches = await semanticSearch(question, workspaceId, 15, 0.01);

    if (!topMatches || topMatches.length === 0) {
      const emptyPayload = {
        answer: 'Not enough evidence found in your workspace.',
        citedFeedbackIds: [],
        citedItems: [],
        confidence: 0,
        retrievedCount: 0,
        groundingConfidence: 'None',
      };

      const accept = req.headers.get('accept') || '';
      if (accept.includes('application/json') && !accept.includes('x-ndjson')) {
        return NextResponse.json(emptyPayload);
      }

      const encoder = new TextEncoder();
      const simpleStream = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(JSON.stringify({ type: 'metadata', ...emptyPayload }) + '\n'));
          controller.close();
        }
      });
      return new Response(simpleStream, {
        headers: { 'Content-Type': 'application/x-ndjson' },
      });
    }

    // 3. Context Optimization
    let cumulativeLength = 0;
    const maxContextLength = 8000;
    const optimizedMatches: typeof topMatches = [];
    for (const match of topMatches) {
      if (cumulativeLength + match.content.length > maxContextLength) break;
      optimizedMatches.push(match);
      cumulativeLength += match.content.length;
    }

    const validIds = new Set(optimizedMatches.map(m => m.id));

    // 4. Grounded Q&A Synthesis using askLoopGroundedQA from lib/ai.ts
    const qaResult = await askLoopGroundedQA(
      question,
      optimizedMatches.map(f => ({
        id: f.id,
        content: f.content,
        channel: f.channel,
        sentiment: f.sentiment,
        sentimentScore: f.sentimentScore,
      }))
    );

    // Create lookup map for similarity scores
    const matchLookup = new Map<string, { similarityScore: number; scorePct: number }>();
    optimizedMatches.forEach((m, idx) => {
      const score = m.score ?? (1 - idx * 0.05);
      matchLookup.set(m.id, {
        similarityScore: parseFloat(score.toFixed(3)),
        scorePct: Math.round(score * 100),
      });
    });

    const validCitedIds = (qaResult.citedFeedbackIds || []).filter(id => validIds.has(id));
    const finalCitedIds = validCitedIds.length > 0 ? validCitedIds : optimizedMatches.slice(0, 3).map(m => m.id);

    const sortedCitedIds = [...finalCitedIds].sort((a, b) => {
      const indexA = optimizedMatches.findIndex(m => m.id === a);
      const indexB = optimizedMatches.findIndex(m => m.id === b);
      return indexA - indexB;
    });

    // Hydrate cited feedback records
    const rawCitedItems = await db.feedback.findMany({
      where: { id: { in: sortedCitedIds }, workspaceId },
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
    });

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

    const scores = optimizedMatches.filter(m => sortedCitedIds.includes(m.id)).map(m => m.score);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0.75;
    const confidencePercent = Math.round(Math.min(Math.max(avgScore * 100, 0), 100));
    const groundingConfidence = citedItemsWithMetadata.length > 0 ? citedItemsWithMetadata[0].groundingConfidence : 'High';

    const responsePayload = {
      answer: qaResult.answer,
      citedFeedbackIds: sortedCitedIds,
      citedItems: citedItemsWithMetadata,
      confidence: confidencePercent,
      retrievedCount: topMatches.length,
      groundingConfidence,
    };

    const acceptHeader = req.headers.get('accept') || '';
    if (acceptHeader.includes('application/json') && !acceptHeader.includes('x-ndjson')) {
      return NextResponse.json(responsePayload);
    }

    const encoder = new TextEncoder();
    const ndjsonStream = new ReadableStream({
      async start(controller) {
        try {
          const fullAnswer = qaResult.answer || 'Not enough evidence found in your workspace.';
          const words = fullAnswer.split(' ');
          for (let i = 0; i < words.length; i++) {
            const token = (i === 0 ? '' : ' ') + words[i];
            controller.enqueue(encoder.encode(JSON.stringify({ type: 'token', token }) + '\n'));
          }

          controller.enqueue(encoder.encode(JSON.stringify({
            type: 'metadata',
            ...responsePayload,
          }) + '\n'));

          controller.close();
        } catch (e: any) {
          controller.enqueue(encoder.encode(JSON.stringify({ type: 'error', error: e.message }) + '\n'));
          controller.close();
        }
      }
    });

    return new Response(ndjsonStream, {
      headers: {
        'Content-Type': 'application/x-ndjson',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: any) {
    console.error('[POST /api/ask]', error);
    return NextResponse.json({ error: error.message || 'Ask LOOP failed' }, { status: 500 });
  }
}
