import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { semanticSearch } from '@/lib/search';
import { db } from '@/lib/db';
import { AskSchema, parseBody } from '@/lib/schemas';

// Helper for Exponential Backoff Retry (Retry Logic)
async function fetchWithRetry(url: string, options: RequestInit, maxRetries = 3): Promise<Response> {
  let delay = 1000;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, options);
      if (res.ok) return res;
      if (res.status === 429 || res.status >= 500) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res; // Return non-retryable errors directly (e.g., 400, 403)
    } catch (err) {
      if (attempt === maxRetries) throw err;
      console.warn(`[Gemini Retry] Attempt ${attempt} failed, retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
  throw new Error('All retries exhausted');
}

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

    // 1. Audit Log Generation (Audit Log)
    await db.auditLog.create({
      data: {
        action: 'ASK_LOOP_QUERY',
        entityType: 'FEEDBACK',
        metadata: JSON.stringify({ question }),
        userId: session.id,
        workspaceId,
      },
    });

    // 2. Semantic Search (Semantic Search)
    // Retrieve workspace-scoped matching feedback items
    const topMatches = await semanticSearch(question, workspaceId, 15, 0.05);

    // 3. Hard Gate refusal if no evidence exists
    if (!topMatches || topMatches.length === 0) {
      const encoder = new TextEncoder();
      const simpleStream = new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(JSON.stringify({
            type: 'metadata',
            answer: 'Not enough evidence found in your workspace.',
            citedFeedbackIds: [],
            citedItems: [],
            confidence: 0,
          }) + '\n'));
          controller.close();
        }
      });
      return new Response(simpleStream, {
        headers: { 'Content-Type': 'application/x-ndjson' },
      });
    }

    // 4. Context Window Optimization
    // Group context items, keeping cumulative content length within safe token threshold
    let cumulativeLength = 0;
    const maxContextLength = 8000;
    const optimizedMatches: typeof topMatches = [];
    for (const match of topMatches) {
      if (cumulativeLength + match.content.length > maxContextLength) break;
      optimizedMatches.push(match);
      cumulativeLength += match.content.length;
    }

    const validIds = new Set(optimizedMatches.map(m => m.id));
    const contextBlock = optimizedMatches
      .map(item => `[ID:${item.id}] Channel:${item.channel} | Sentiment:${item.sentiment}\n"${item.content}"`)
      .join('\n\n');

    const prompt = `You are Ask LOOP, a customer feedback analysis bot. 
Answer the user's question using ONLY the feedback context provided below.
Rules:
1. Base every claim on a retrieved feedback item.
2. Provide inline citations in the format [ID:xxxx] matching the IDs provided in the context.
3. If the context does not contain enough information to answer, output: "Not enough evidence found in your workspace."
4. Do not assume or extrapolate.

Question: "${question}"

Feedback Context:
${contextBlock}`;

    // 5. Streaming Response setup (Streaming Responses)
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'AI engine not configured' }, { status: 500 });
    }

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:streamGenerateContent?key=${apiKey}`;
    const response = await fetchWithRetry(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const encoder = new TextEncoder();
    const ndjsonStream = new ReadableStream({
      async start(controller) {
        try {
          const reader = response.body?.getReader();
          if (!reader) {
            controller.close();
            return;
          }
          const decoder = new TextDecoder();
          let accumulatedAnswer = '';
          let done = false;

          while (!done) {
            const { value, done: doneReading } = await reader.read();
            done = doneReading;
            if (value) {
              const chunk = decoder.decode(value, { stream: !done });
              
              // Extract text tokens from the streamed JSON chunks
              const regex = /"text"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
              let match;
              while ((match = regex.exec(chunk)) !== null) {
                try {
                  const cleanToken = JSON.parse(`"${match[1]}"`);
                  accumulatedAnswer += cleanToken;
                  controller.enqueue(encoder.encode(JSON.stringify({ type: 'token', token: cleanToken }) + '\n'));
                } catch {
                  // Fallback for parsing anomalies
                }
              }
            }
          }

          // 6. Citation Ordering & Verification
          // Find all cited IDs in the accumulated answer text
          const citationRegex = /\[ID:([a-zA-Z0-9-]+)\]/g;
          const citedIds: string[] = [];
          let citationMatch;
          while ((citationMatch = citationRegex.exec(accumulatedAnswer)) !== null) {
            const id = citationMatch[1];
            if (validIds.has(id) && !citedIds.includes(id)) {
              citedIds.push(id);
            }
          }

          // Order citation list by similarity ranking score (descending index in optimizedMatches)
          const sortedCitedIds = [...citedIds].sort((a, b) => {
            const indexA = optimizedMatches.findIndex(m => m.id === a);
            const indexB = optimizedMatches.findIndex(m => m.id === b);
            return indexA - indexB;
          });

          // 7. Confidence Score (Cosine similarity percent conversion)
          const scores = optimizedMatches.filter(m => sortedCitedIds.includes(m.id)).map(m => m.score);
          const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0.5;
          const confidencePercent = Math.round(Math.min(Math.max(avgScore * 100, 0), 100));

          // Load cited records
          const citedItems = sortedCitedIds.length > 0
            ? await db.feedback.findMany({
                where: { id: { in: sortedCitedIds }, workspaceId },
                select: { id: true, content: true, channel: true, sentiment: true, createdAt: true },
              })
            : [];

          // Emit final metadata packet
          controller.enqueue(encoder.encode(JSON.stringify({
            type: 'metadata',
            answer: accumulatedAnswer,
            citedFeedbackIds: sortedCitedIds,
            citedItems,
            confidence: confidencePercent,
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
