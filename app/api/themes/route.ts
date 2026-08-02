import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { ThemeCreateSchema, parseBody } from '@/lib/schemas';

// ── Spike detection constants ─────────────────────────────────────────────────
// A theme is flagged as a spike when it grows ≥ SPIKE_THRESHOLD_PCT percent
// relative to the previous window AND has at least SPIKE_MIN_VOLUME items in
// the current window (avoids flagging 0→1 transitions as spikes).
const SPIKE_THRESHOLD_PCT = 50;
const SPIKE_MIN_VOLUME = 2;
const WINDOW_DAYS = 14; // each comparison period is 14 days wide

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Window boundaries (computed once, reused for every theme)
    const now = new Date();
    const windowStart = new Date(now.getTime() - WINDOW_DAYS * 24 * 60 * 60 * 1000);
    const prevWindowStart = new Date(now.getTime() - WINDOW_DAYS * 2 * 24 * 60 * 60 * 1000);

    const themes = await db.theme.findMany({
      where: { workspaceId: session.workspaceId },
      include: {
        feedbacks: {
          include: {
            feedback: {
              // Add createdAt alongside sentiment for spike window slicing
              select: { sentiment: true, createdAt: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const themesWithStats = themes.map(theme => {
      const total = theme.feedbacks.length;
      let posCount = 0;
      let negCount = 0;
      let neuCount = 0;

      // Spike detection counters — sliced by rolling 14-day windows
      let currentWindowCount = 0;  // last 14 days
      let prevWindowCount = 0;     // 14–28 days ago

      theme.feedbacks.forEach(ft => {
        const { sentiment, createdAt } = ft.feedback;

        // Sentiment tallies (all-time, for existing fields)
        if (sentiment === 'POS') posCount++;
        else if (sentiment === 'NEG') negCount++;
        else neuCount++;

        // Rolling-window counts (for spike detection)
        if (createdAt >= windowStart) {
          currentWindowCount++;
        } else if (createdAt >= prevWindowStart) {
          prevWindowCount++;
        }
      });

      // ── Spike metrics ───────────────────────────────────────────────────────
      const growth = currentWindowCount - prevWindowCount;

      // growthPercent: percentage change relative to previous window.
      // If previous window is zero and current is non-zero → 100 % growth.
      // If both are zero → 0 %.
      const growthPercent =
        prevWindowCount > 0
          ? Math.round((growth / prevWindowCount) * 100)
          : currentWindowCount > 0
          ? 100
          : 0;

      const isSpike =
        growthPercent >= SPIKE_THRESHOLD_PCT &&
        currentWindowCount >= SPIKE_MIN_VOLUME;

      return {
        // ── Existing fields (unchanged) ───────────────────────────────────────
        id: theme.id,
        name: theme.name,
        description: theme.description,
        createdAt: theme.createdAt.toISOString().split('T')[0],
        count: total,
        pos: total ? Math.round((posCount / total) * 100) : 0,
        neg: total ? Math.round((negCount / total) * 100) : 0,
        neu: total ? Math.round((neuCount / total) * 100) : 0,
        // ── New spike detection fields ────────────────────────────────────────
        previousCount: prevWindowCount,   // items in the 14-28 day window
        growth,                           // raw delta (currentWindow - prevWindow)
        growthPercent,                    // % change vs previous window
        isSpike,                          // true when ≥ 50 % growth & ≥ 2 items
      };
    });

    return NextResponse.json({ themes: themesWithStats });
  } catch (error) {
    console.error('[GET /api/themes]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'ADMIN' && session.role !== 'ANALYST') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const parsed = parseBody(ThemeCreateSchema, await req.json());
    if ('error' in parsed) return NextResponse.json(parsed, { status: 400 });
    const { name, description } = parsed.data;

    const theme = await db.theme.create({
      data: {
        workspaceId: session.workspaceId,
        name,
        description,
      },
    });

    return NextResponse.json({ theme });
  } catch (error) {
    console.error('[POST /api/themes]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !session.workspaceId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const themeId = req.nextUrl.searchParams.get('themeId');
    if (!themeId) {
      return NextResponse.json({ error: 'Missing themeId' }, { status: 400 });
    }

    await db.theme.delete({
      where: { id: themeId, workspaceId: session.workspaceId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[DELETE /api/themes]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
