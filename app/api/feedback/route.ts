import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, requireRole } from '@/lib/auth';
import { classifyFeedback } from '@/lib/ai';
import { generateSimpleEmbedding } from '@/lib/search';
import { normalizeTags, serializeTags } from '@/lib/tags';
import { FeedbackCreateSchema, parseBody } from '@/lib/schemas';

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '15');
  const search = searchParams.get('search') || '';
  const channel = searchParams.get('channel') || '';
  const sentiment = searchParams.get('sentiment') || '';
  const status = searchParams.get('status') || '';
  const priority = searchParams.get('priority') || '';
  const themeName = searchParams.get('theme') || '';
  const dateFrom = searchParams.get('dateFrom') || '';
  const dateTo = searchParams.get('dateTo') || '';

  const whereClause: any = {
    workspaceId: session.workspaceId,
  };

  if (search) {
    whereClause.content = { contains: search };
  }
  if (channel) {
    whereClause.channel = channel;
  }
  if (sentiment) {
    whereClause.sentiment = sentiment;
  }
  if (status) {
    whereClause.status = status;
  }
  if (priority) {
    whereClause.priority = priority;
  }
  if (themeName) {
    whereClause.themes = {
      some: {
        theme: {
          name: themeName,
        },
      },
    };
  }
  if (dateFrom || dateTo) {
    whereClause.createdAt = {};
    if (dateFrom) {
      whereClause.createdAt.gte = new Date(dateFrom);
    }
    if (dateTo) {
      // Include the entire dateTo day (end of day UTC)
      const endDate = new Date(dateTo);
      endDate.setUTCHours(23, 59, 59, 999);
      whereClause.createdAt.lte = endDate;
    }
  }

  try {
    const total = await db.feedback.count({ where: whereClause });
    const items = await db.feedback.findMany({
      where: whereClause,
      include: {
        themes: {
          include: {
            theme: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    // Deserialize tags from DB string → string[] before sending to client
    const normalizedItems = items.map((item) => ({
      ...item,
      tags: normalizeTags(item.tags),
    }));

    return NextResponse.json({
      items: normalizedItems,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch feedback' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  const roleGuard = requireRole(session, ['ADMIN', 'ANALYST']);
  if (roleGuard) {
    return NextResponse.json({ error: roleGuard.error }, { status: roleGuard.status });
  }

  try {
    const parsed = parseBody(FeedbackCreateSchema, await req.json());
    if ('error' in parsed) return NextResponse.json(parsed, { status: 400 });
    const { content, channel, customerLabel, company, country, priority, status, sourceRef } = parsed.data;

    // 1. Get existing workspace themes for AI context
    const existingThemes = await db.theme.findMany({
      where: { workspaceId: session!.workspaceId },
      select: { name: true },
    });

    // 2. Auto-classify using Google Gemini AI
    const aiResult = await classifyFeedback(content, existingThemes.map(t => t.name));

    // 3. Create Feedback record
    const feedback = await db.feedback.create({
      data: {
        content,
        channel,
        company: company || null,
        country: country || null,
        priority: priority || aiResult.priority || 'MEDIUM',
        sourceRef: sourceRef || `REF-${Date.now()}`,
        customerLabel: customerLabel || 'Standard Customer',
        sentiment: aiResult.sentiment,
        sentimentScore: aiResult.sentimentScore,
        status: status || 'NEW',
        featureArea: aiResult.featureArea,
        rationale: aiResult.rationale,
        tags: serializeTags(Array.isArray(aiResult.themes) ? aiResult.themes : []),
        workspaceId: session!.workspaceId,
      },
    });

    // 4. Attach or create themes
    for (const themeName of aiResult.themes) {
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
        data: {
          feedbackId: feedback.id,
          themeId: theme.id,
          confidence: 0.9,
        },
      });
    }

    // 5. Generate and store vector embedding for Ask LOOP semantic search
    const vector = generateSimpleEmbedding(content);
    await db.embedding.create({
      data: {
        feedbackId: feedback.id,
        vectorJson: JSON.stringify(vector),
      },
    });

    await db.auditLog.create({
      data: {
        action: 'FEEDBACK_CREATED',
        entityType: 'Feedback',
        entityId: feedback.id,
        metadata: JSON.stringify({ channel, sentiment: aiResult.sentiment, featureArea: aiResult.featureArea }),
        userId: session!.id,
        workspaceId: session!.workspaceId,
      },
    });

    const fullFeedback = await db.feedback.findUnique({
      where: { id: feedback.id },
      include: { themes: { include: { theme: true } } },
    });

    // Deserialize tags before returning
    const normalizedFeedback = fullFeedback
      ? { ...fullFeedback, tags: normalizeTags(fullFeedback.tags) }
      : null;

    return NextResponse.json({ success: true, feedback: normalizedFeedback });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create feedback' }, { status: 500 });
  }
}
