import { NextRequest, NextResponse } from 'next/server';
import { addTrace, getTraces } from '@/lib/db';
import { Span, Trace } from '@/lib/types';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const query = searchParams.get('q')?.toLowerCase().trim();

  let traces = getTraces();

  if (status && status !== 'all') {
    traces = traces.filter((t) => t.status === status);
  }

  if (query) {
    traces = traces.filter(
      (t) =>
        t.agentName.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query) ||
        t.spans.some(
          (s) =>
            s.name.toLowerCase().includes(query) ||
            (s.model && s.model.toLowerCase().includes(query))
        )
    );
  }

  return NextResponse.json({ traces });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const spans: Span[] = Array.isArray(body.spans) ? body.spans : [];

    if (!body.agentName || spans.length === 0) {
      return NextResponse.json(
        { error: 'agentName and non-empty spans array are required' },
        { status: 400 }
      );
    }

    const totalDurationMs =
      body.totalDurationMs ??
      Math.max(...spans.map((s) => s.startTimeMs + s.durationMs), 0);

    const totalTokens =
      body.totalTokens ??
      spans.reduce((acc, s) => acc + (s.tokensIn ?? 0) + (s.tokensOut ?? 0), 0);

    const hasError = spans.some((s) => s.status === 'error');
    const hasWarning = spans.some((s) => s.status === 'warning');

    const newTrace: Trace = {
      id: body.id || `tr_${Math.random().toString(36).slice(2, 10)}`,
      agentName: String(body.agentName),
      environment: body.environment || 'production',
      status: body.status || (hasError ? 'error' : hasWarning ? 'warning' : 'success'),
      totalDurationMs,
      totalTokens,
      estimatedCostUsd:
        body.estimatedCostUsd ?? Number(((totalTokens / 1000) * 0.004).toFixed(4)),
      createdAt: new Date().toISOString(),
      spans,
    };

    const saved = addTrace(newTrace);
    return NextResponse.json({ trace: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }
}
