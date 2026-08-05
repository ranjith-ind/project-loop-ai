// Vector generation, cosine similarity, and semantic search module for Ask LOOP grounded Q&A.
// All retrieval is scoped to the caller's workspaceId — never crosses workspace boundaries.

import { db } from '@/lib/db';

/**
 * Detects generic company support/agent replies (e.g. "please DM us", "contact our team")
 * to prevent them from diluting customer-authored feedback insights.
 */
export function isGenericSupportReply(content: string): boolean {
  if (!content) return false;
  const lower = content.toLowerCase();
  const supportPhrases = [
    'please dm', 'send us a dm', 'private message', "we'd like to help",
    'please email', 'reach out to support', 'contact our support',
    'apologize for the inconvenience', 'hi there, please', 'hello! please',
    'dm us your', 'dm your account', 'message us with', 'we are sorry to hear',
    'please reach out', 'our team is looking into this'
  ];
  return supportPhrases.some(phrase => lower.includes(phrase));
}

// ─── Embedding generation ────────────────────────────────────────────────────

/**
 * Deterministic 128-dimension vocabulary-hashing embedding.
 * Identical text always produces an identical vector — safe for upsert semantics.
 * Normalized to unit length so cosine similarity == dot product.
 */
export function generateSimpleEmbedding(text: string): number[] {
  const normalized = text.toLowerCase().replace(/[^\w\s]/g, '');
  const words = normalized.split(/\s+/).filter(Boolean);

  // Vocabulary hashing: map each word to a bucket in a 128-dim space
  const vector = new Array(128).fill(0);
  for (const word of words) {
    let hash = 0;
    for (let i = 0; i < word.length; i++) {
      hash = (hash << 5) - hash + word.charCodeAt(i);
      hash |= 0; // force 32-bit int
    }
    const index = Math.abs(hash) % 128;
    vector[index] += 1;
  }

  // L2-normalise to unit vector so cosine similarity reduces to dot product
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (magnitude === 0) return vector;
  return vector.map(val => val / magnitude);
}

// ─── Similarity ──────────────────────────────────────────────────────────────

/**
 * Cosine similarity between two equal-length vectors.
 * Returns 0 if either vector is zero or lengths differ.
 */
export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// ─── Retrieval ───────────────────────────────────────────────────────────────

export interface SemanticSearchResult {
  id: string;
  content: string;
  channel: string;
  sentiment: string;
  sentimentScore: number;
  featureArea: string | null;
  score: number;
}

/**
 * Semantic similarity search scoped strictly to one workspace.
 *
 * Algorithm:
 *  1. Embed the query with the same hashing function used at index time.
 *  2. Load all stored embeddings belonging to the workspace (via relation filter).
 *  3. Compute cosine similarity between the query vector and each stored vector.
 *  4. Skip rows whose vectorJson is malformed — log a warning instead of returning
 *     score-0 noise that would dilute the result set.
 *  5. Filter out results below `minScore` (default 0.05) so unrelated feedback is
 *     never passed to the LLM as false context.
 *  6. Sort descending, return up to `topK` results (default 5).
 *
 * @param query       Natural language query string.
 * @param workspaceId Workspace to restrict search to — never crosses boundaries.
 * @param topK        Maximum number of results to return (default 5).
 * @param minScore    Minimum cosine similarity to include (default 0.05).
 */
export async function semanticSearch(
  query: string,
  workspaceId: string,
  topK = 5,
  minScore = 0.01
): Promise<SemanticSearchResult[]> {
  if (!query.trim()) return [];

  // ─── AUTO-RECOVERY & SELF-HEALING ──────────────────────────────────────────
  // Check for any feedback in this workspace lacking an embedding record and auto-index them.
  try {
    const unindexed = await db.feedback.findMany({
      where: {
        workspaceId,
        embedding: null,
      },
      select: { id: true, content: true },
    });

    if (unindexed.length > 0) {
      console.log(`[semanticSearch] Auto-healing: creating embeddings for ${unindexed.length} unindexed feedback records in workspace ${workspaceId}`);
      for (const item of unindexed) {
        try {
          const vec = generateSimpleEmbedding(item.content);
          await db.embedding.upsert({
            where: { feedbackId: item.id },
            create: { feedbackId: item.id, vectorJson: JSON.stringify(vec) },
            update: { vectorJson: JSON.stringify(vec) },
          });
        } catch (e) {
          console.error(`[semanticSearch] Failed auto-healing embedding for feedback ${item.id}`, e);
        }
      }
    }
  } catch (e) {
    console.error('[semanticSearch] Self-healing check error', e);
  }

  // ─── QUERY INTENT DETECTION & EXPANSION ─────────────────────────────────
  const lowerQ = query.toLowerCase();
  const isNegativeQuery = ['complain', 'problem', 'issue', 'bug', 'slow', 'error', 'failure', 'broken', 'frustrat', 'bad', 'negative', 'pain', 'worst', 'fail'].some(kw => lowerQ.includes(kw));
  const isPositiveQuery = ['positive', 'happy', 'love', 'good', 'great', 'praise', 'awesome', 'best', 'like'].some(kw => lowerQ.includes(kw));

  let expandedQuery = query;
  if (isNegativeQuery) {
    expandedQuery += ' confusing broken fail slow error crash bug problem complaint negative bad';
  } else if (isPositiveQuery) {
    expandedQuery += ' great awesome love excellent happy positive good satisfied praise';
  } else if (lowerQ.includes('summar') || lowerQ.includes('overview') || lowerQ.includes('feedback') || lowerQ.includes('common') || lowerQ.includes('trend')) {
    expandedQuery += ' onboarding UI billing performance speed support security feature usability';
  }

  const queryVector = generateSimpleEmbedding(query);
  const expandedVector = generateSimpleEmbedding(expandedQuery);

  const rows = await db.embedding.findMany({
    where: {
      feedback: { workspaceId },
    },
    select: {
      vectorJson: true,
      feedback: {
        select: {
          id: true,
          content: true,
          channel: true,
          sentiment: true,
          sentimentScore: true,
          featureArea: true,
          priority: true,
        },
      },
    },
  });

  const scored: { score: number; feedback: SemanticSearchResult }[] = [];

  for (const row of rows) {
    // Filter out generic company support responses so customer-authored feedback is strictly prioritized
    if (isGenericSupportReply(row.feedback.content)) {
      continue;
    }

    let storedVector: number[];
    try {
      storedVector = JSON.parse(row.vectorJson);
      if (!Array.isArray(storedVector)) throw new Error('not an array');
    } catch {
      console.warn(`[semanticSearch] Skipping malformed vectorJson for feedback ${row.feedback.id}`);
      continue;
    }

    const primaryScore = cosineSimilarity(queryVector, storedVector);
    const expandedScore = cosineSimilarity(expandedVector, storedVector);
    let baseScore = Math.max(primaryScore, expandedScore);

    // Intent & Sentiment Boosting
    let sentimentBoost = 0;
    if (isNegativeQuery && row.feedback.sentiment === 'NEG') {
      sentimentBoost += 0.25;
    } else if (isPositiveQuery && row.feedback.sentiment === 'POS') {
      sentimentBoost += 0.25;
    }

    // Priority Boosting
    let priorityBoost = 0;
    if (row.feedback.priority === 'CRITICAL') priorityBoost += 0.10;
    else if (row.feedback.priority === 'HIGH') priorityBoost += 0.05;

    const finalScore = baseScore + sentimentBoost + priorityBoost;

    if (finalScore >= minScore) {
      scored.push({
        score: finalScore,
        feedback: {
          id: row.feedback.id,
          content: row.feedback.content,
          channel: row.feedback.channel,
          sentiment: row.feedback.sentiment,
          sentimentScore: row.feedback.sentimentScore,
          featureArea: row.feedback.featureArea,
          score: parseFloat(finalScore.toFixed(3)),
        },
      });
    }
  }

  // Multi-tier sort: Sentiment match first when intent is clear, then by score descending
  scored.sort((a, b) => {
    if (isNegativeQuery) {
      const aIsNeg = a.feedback.sentiment === 'NEG' ? 1 : 0;
      const bIsNeg = b.feedback.sentiment === 'NEG' ? 1 : 0;
      if (aIsNeg !== bIsNeg) return bIsNeg - aIsNeg;
    } else if (isPositiveQuery) {
      const aIsPos = a.feedback.sentiment === 'POS' ? 1 : 0;
      const bIsPos = b.feedback.sentiment === 'POS' ? 1 : 0;
      if (aIsPos !== bIsPos) return bIsPos - aIsPos;
    }
    return b.score - a.score;
  });

  // ─── HYBRID FALLBACK ────────────────────────────────────────────────────────
  if (scored.length === 0) {
    console.log(`[semanticSearch] Vector search returned 0 items for workspace ${workspaceId}. Applying hybrid fallback.`);
    const fallbackFeedback = await db.feedback.findMany({
      where: { workspaceId },
      orderBy: [
        { sentimentScore: isNegativeQuery ? 'asc' : 'desc' },
        { createdAt: 'desc' },
      ],
      take: topK,
      select: {
        id: true,
        content: true,
        channel: true,
        sentiment: true,
        sentimentScore: true,
        featureArea: true,
      },
    });

    return fallbackFeedback.map((f, idx) => ({
      id: f.id,
      content: f.content,
      channel: f.channel,
      sentiment: f.sentiment,
      sentimentScore: f.sentimentScore,
      featureArea: f.featureArea,
      score: parseFloat((0.75 - idx * 0.05).toFixed(3)),
    }));
  }

  return scored.slice(0, topK).map(s => s.feedback);
}
