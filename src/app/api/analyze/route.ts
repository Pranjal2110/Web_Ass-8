import { NextRequest, NextResponse } from 'next/server';
import { getTraceById, saveAnalysis } from '@/lib/db';
import { AIAnalysisResult, Trace } from '@/lib/types';

function runHeuristicAnalysis(trace: Trace): AIAnalysisResult {
  const errorSpans = trace.spans.filter((s) => s.status === 'error');
  const warningSpans = trace.spans.filter((s) => s.status === 'warning');
  const slowestSpan = [...trace.spans]
    .filter((s) => s.type !== 'agent')
    .sort((a, b) => b.durationMs - a.durationMs)[0] ?? trace.spans[0];

  const bottleneckPct = trace.totalDurationMs
    ? Math.round((slowestSpan.durationMs / trace.totalDurationMs) * 100)
    : 0;

  let riskScore = 15;
  if (errorSpans.length > 0) riskScore += 55;
  if (warningSpans.length > 0) riskScore += 20;
  if (trace.totalDurationMs > 3000) riskScore += 10;
  riskScore = Math.min(98, riskScore);

  const rootCause =
    errorSpans.length > 0
      ? `Execution failed in "${errorSpans[0].name}": ${errorSpans[0].error || 'Unhandled tool/LLM error'}.`
      : warningSpans.length > 0
      ? `Guardrail or latency warning triggered in "${warningSpans[0].name}" (${warningSpans[0].output || 'threshold exceeded'}).`
      : `All ${trace.spans.length} spans completed cleanly. Primary latency driver is "${slowestSpan.name}" (${bottleneckPct}% of total duration).`;

  const recommendations: string[] = [];
  if (errorSpans.some((s) => s.error?.includes('429') || s.error?.includes('RateLimit'))) {
    recommendations.push('Add exponential backoff with jitter and response caching on external tool calls.');
  }
  if (slowestSpan && bottleneckPct > 45) {
    recommendations.push(
      `Optimize "${slowestSpan.name}" (${slowestSpan.durationMs}ms, ${bottleneckPct}% of trace) via streaming or smaller topK/context.`
    );
  }
  if (trace.totalTokens > 2500) {
    recommendations.push('Compress system prompt or summarize retrieved chunks to cut token cost by ~30%.');
  }
  if (warningSpans.some((s) => s.type === 'guardrail')) {
    recommendations.push('Log blocked prompt-injection payloads to security audit stream and rotate canary tokens.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Trace is healthy. Consider enabling semantic caching for repeated queries.');
  }

  return {
    summary: `Analyzed ${trace.spans.length} spans for ${trace.agentName} (${trace.totalDurationMs}ms, ${trace.totalTokens} tokens).`,
    rootCause,
    bottleneckSpan: `${slowestSpan.name} (${slowestSpan.durationMs}ms)`,
    riskScore,
    recommendations,
    provider: 'heuristic-engine',
    analyzedAt: new Date().toISOString(),
  };
}

async function callGemini(trace: Trace, apiKey: string): Promise<AIAnalysisResult | null> {
  const prompt = `You are an AI Agent Observability & SRE expert. Analyze this OpenTelemetry-style agent trace and return ONLY valid JSON with keys: summary (string), rootCause (string), bottleneckSpan (string), riskScore (number 0-100), recommendations (array of 2-3 concise strings).
Trace: ${JSON.stringify(trace)}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    }
  );

  if (!res.ok) return null;
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  const parsed = JSON.parse(text);
  return {
    summary: parsed.summary,
    rootCause: parsed.rootCause,
    bottleneckSpan: parsed.bottleneckSpan,
    riskScore: Number(parsed.riskScore) || 50,
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    provider: 'gemini',
    analyzedAt: new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  try {
    const { traceId } = await req.json();
    if (!traceId) {
      return NextResponse.json({ error: 'traceId is required' }, { status: 400 });
    }

    const trace = getTraceById(traceId);
    if (!trace) {
      return NextResponse.json({ error: 'Trace not found' }, { status: 404 });
    }

    let analysis: AIAnalysisResult | null = null;

    if (process.env.GEMINI_API_KEY) {
      try {
        analysis = await callGemini(trace, process.env.GEMINI_API_KEY);
      } catch {
        analysis = null;
      }
    }

    if (!analysis) {
      analysis = runHeuristicAnalysis(trace);
    }

    saveAnalysis(traceId, analysis);
    return NextResponse.json({ analysis });
  } catch {
    return NextResponse.json({ error: 'Failed to analyze trace' }, { status: 500 });
  }
}
