import { semanticSearch } from '../lib/search';
import { db } from '../lib/db';
import fs from 'fs';

try {
  const envText = fs.readFileSync('.env', 'utf8');
  envText.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const k = trimmed.slice(0, eqIdx).trim();
      let v = trimmed.slice(eqIdx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      process.env[k] = v;
    }
  });
} catch {}

async function main() {
  console.log('DATABASE_URL:', process.env.DATABASE_URL?.substring(0, 30));
  const ws = await db.workspace.findFirst();
  if (!ws) {
    console.log('No workspace found');
    return;
  }
  console.log('Workspace:', ws.id, ws.name);

  const feedbackCount = await db.feedback.count({ where: { workspaceId: ws.id } });
  const embeddingCount = await db.embedding.count({ where: { feedback: { workspaceId: ws.id } } });
  console.log('Feedback count in PostgreSQL:', feedbackCount);
  console.log('Embedding count in PostgreSQL:', embeddingCount);

  const firstEmbedding = await db.embedding.findFirst({
    where: { feedback: { workspaceId: ws.id } }
  });
  if (firstEmbedding) {
    const vec = JSON.parse(firstEmbedding.vectorJson);
    console.log('First embedding ID:', firstEmbedding.id);
    console.log('First embedding length:', vec.length);
    console.log('First embedding sample:', vec.slice(0, 5));
  } else {
    console.log('NO EMBEDDING IN POSTGRESQL!');
  }

  const question = 'What are customers complaining about?';
  const topMatches = await semanticSearch(question, ws.id, 15, 0.05);
  console.log('topMatches count:', topMatches.length);
  if (topMatches.length > 0) {
    console.log('Top match scores:', topMatches.map(m => m.score));
  }

  let cumulativeLength = 0;
  const maxContextLength = 8000;
  const optimizedMatches = [];
  for (const match of topMatches) {
    if (cumulativeLength + match.content.length > maxContextLength) break;
    optimizedMatches.push(match);
    cumulativeLength += match.content.length;
  }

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

  const apiKey = process.env.GEMINI_API_KEY;
  console.log('API Key exists:', !!apiKey);

  if (apiKey) {
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    const res = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    });

    const data = await res.json();
    console.log('Gemini Response Status:', res.status);
    console.log('Gemini Response Text:\n', data.candidates?.[0]?.content?.parts?.[0]?.text || JSON.stringify(data, null, 2));
  }
}

main().then(() => db.$disconnect()).catch(console.error);
