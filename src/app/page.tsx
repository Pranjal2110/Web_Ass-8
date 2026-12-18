'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  Play,
  Search,
  ShieldAlert,
  Sparkles,
  Terminal,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { SpanType, Trace, TraceStatus } from '@/lib/types';

const STATUS_STYLES: Record<TraceStatus, string> = {
  success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  error: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

const SPAN_COLORS: Record<SpanType, string> = {
  agent: 'bg-indigo-500',
  llm: 'bg-violet-500',
  tool: 'bg-cyan-500',
  retrieval: 'bg-emerald-500',
  guardrail: 'bg-amber-500',
};

function SpanIcon({ type }: { type: SpanType }) {
  switch (type) {
    case 'llm':
      return <Cpu className="w-3.5 h-3.5 text-violet-400" />;
    case 'tool':
      return <Wrench className="w-3.5 h-3.5 text-cyan-400" />;
    case 'retrieval':
      return <Database className="w-3.5 h-3.5 text-emerald-400" />;
    case 'guardrail':
      return <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />;
    default:
      return <Terminal className="w-3.5 h-3.5 text-indigo-400" />;
  }
}

export default function AgentTraceDashboard() {
  const [traces, setTraces] = useState<Trace[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [simulating, setSimulating] = useState(false);

  async function fetchTraces() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('q', search.trim());
      const res = await fetch(`/api/traces?${params.toString()}`);
      const data = await res.json();
      setTraces(data.traces || []);
      if (!selectedId && data.traces?.length > 0) {
        setSelectedId(data.traces[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTraces();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const selectedTrace = useMemo(
    () => traces.find((t) => t.id === selectedId) || traces[0] || null,
    [traces, selectedId]
  );

  const kpis = useMemo(() => {
    const total = traces.length;
    const errors = traces.filter((t) => t.status === 'error').length;
    const avgLatency = total
      ? Math.round(traces.reduce((a, b) => a + b.totalDurationMs, 0) / total)
      : 0;
    const totalTokens = traces.reduce((a, b) => a + b.totalTokens, 0);
    return {
      total,
      errorRate: total ? ((errors / total) * 100).toFixed(1) : '0.0',
      avgLatency,
      totalTokens,
    };
  }, [traces]);

  async function handleAnalyze(traceId: string) {
    setAnalyzing(true);
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ traceId }),
      });
      const data = await res.json();
      if (data.analysis) {
        setTraces((prev) =>
          prev.map((t) => (t.id === traceId ? { ...t, aiAnalysis: data.analysis } : t))
        );
      }
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSimulateTrace() {
    setSimulating(true);
    try {
      const isError = Math.random() > 0.55;
      const payload = {
        agentName: isError ? 'checkout-recovery-agent' : 'research-synthesizer',
        environment: 'production',
        spans: [
          {
            id: 'sp_sim_1',
            name: 'agent.run',
            type: 'agent',
            startTimeMs: 0,
            durationMs: isError ? 2950 : 1420,
            status: isError ? 'error' : 'success',
            input: isError
              ? 'Process refund for order #9041'
              : 'Summarize Q4 AI infrastructure trends',
          },
          {
            id: 'sp_sim_2',
            name: 'retrieval.qdrant.search',
            type: 'retrieval',
            startTimeMs: 40,
            durationMs: 620,
            status: 'success',
            output: 'Retrieved 5 relevant documents',
          },
          {
            id: 'sp_sim_3',
            name: isError ? 'tool.payment_gateway' : 'llm.gemini-2.5-flash',
            type: isError ? 'tool' : 'llm',
            startTimeMs: 670,
            durationMs: isError ? 2280 : 750,
            status: isError ? 'error' : 'success',
            model: isError ? undefined : 'gemini-2.5-flash',
            tokensIn: 1450,
            tokensOut: 380,
            error: isError ? 'TimeoutError: Upstream payment gateway exceeded 2000ms' : undefined,
            output: isError ? undefined : 'Generated executive summary with 4 citations.',
          },
        ],
      };

      const res = await fetch('/api/traces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.trace) {
        setTraces((prev) => [data.trace, ...prev]);
        setSelectedId(data.trace.id);
      }
    } finally {
      setSimulating(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center">
            <Activity className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight">AgentTrace</h1>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-medium">
                Inspired by Limnion (YC 2026)
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Open-Standards AI Agent Telemetry &amp; Root-Cause Observability
            </p>
          </div>
        </div>

        <button
          onClick={handleSimulateTrace}
          disabled={simulating}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium transition cursor-pointer"
        >
          <Play className="w-4 h-4" />
          {simulating ? 'Ingesting...' : 'Simulate Agent Trace'}
        </button>
      </header>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 px-6 py-4 border-b border-slate-800/60 bg-slate-900/30">
        <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
          <p className="text-xs text-slate-400">Total Traces</p>
          <p className="text-2xl font-semibold mt-1">{kpis.total}</p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
          <p className="text-xs text-slate-400">Avg Latency</p>
          <p className="text-2xl font-semibold mt-1">{kpis.avgLatency} ms</p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
          <p className="text-xs text-slate-400">Error Rate</p>
          <p className="text-2xl font-semibold mt-1 text-rose-400">{kpis.errorRate}%</p>
        </div>
        <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
          <p className="text-xs text-slate-400">Total Tokens</p>
          <p className="text-2xl font-semibold mt-1">{kpis.totalTokens.toLocaleString()}</p>
        </div>
      </section>

      {/* Main Split View */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0">
        {/* Left: Trace List */}
        <aside className="lg:col-span-4 border-r border-slate-800/80 flex flex-col">
          <div className="p-4 border-b border-slate-800/80 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                fetchTraces();
              }}
              className="relative"
            >
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search agent, trace ID, model..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-slate-900 border border-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </form>
            <div className="flex gap-1.5">
              {['all', 'success', 'warning', 'error'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition cursor-pointer ${
                    statusFilter === st
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
            {loading ? (
              <p className="p-6 text-sm text-slate-400">Loading traces...</p>
            ) : traces.length === 0 ? (
              <p className="p-6 text-sm text-slate-400">No traces match your filter.</p>
            ) : (
              traces.map((trace) => (
                <button
                  key={trace.id}
                  onClick={() => setSelectedId(trace.id)}
                  className={`w-full text-left p-4 transition cursor-pointer hover:bg-slate-900/70 ${
                    selectedTrace?.id === trace.id ? 'bg-slate-900 border-l-2 border-l-indigo-500' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-slate-100 truncate">
                      {trace.agentName}
                    </span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full border capitalize ${
                        STATUS_STYLES[trace.status]
                      }`}
                    >
                      {trace.status}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono">{trace.id}</span>
                    <span>
                      {trace.totalDurationMs}ms · {trace.totalTokens} tok
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Right: Trace Detail & AI Analyzer */}
        <section className="lg:col-span-8 p-6 overflow-y-auto space-y-6">
          {!selectedTrace ? (
            <div className="text-center py-20 text-slate-400">
              Select a trace to inspect spans and run AI root-cause analysis.
            </div>
          ) : (
            <>
              {/* Trace Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2.5">
                    {selectedTrace.status === 'success' && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    )}
                    {selectedTrace.status === 'warning' && (
                      <AlertTriangle className="w-5 h-5 text-amber-400" />
                    )}
                    {selectedTrace.status === 'error' && (
                      <XCircle className="w-5 h-5 text-rose-400" />
                    )}
                    <h2 className="text-xl font-semibold">{selectedTrace.agentName}</h2>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      {selectedTrace.environment}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-mono">
                    Trace ID: {selectedTrace.id} · {selectedTrace.spans.length} spans · $
                    {selectedTrace.estimatedCostUsd.toFixed(4)}
                  </p>
                </div>

                <button
                  onClick={() => handleAnalyze(selectedTrace.id)}
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-sm font-medium shadow-lg shadow-indigo-950/50 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  {analyzing ? 'Analyzing Trace...' : 'Analyze Trace with AI'}
                </button>
              </div>

              {/* AI Root-Cause Analysis Card */}
              {selectedTrace.aiAnalysis && (
                <div className="rounded-xl border border-violet-500/30 bg-violet-950/20 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-violet-400" />
                      <h3 className="font-semibold text-sm text-violet-200">
                        AI Root-Cause Diagnosis
                      </h3>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 font-mono">
                        engine: {selectedTrace.aiAnalysis.provider}
                      </span>
                      <span className="font-semibold text-amber-300">
                        Risk Score: {selectedTrace.aiAnalysis.riskScore}/100
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-200">{selectedTrace.aiAnalysis.rootCause}</p>

                  <div className="text-xs text-slate-300 bg-slate-900/70 rounded-lg p-3 border border-slate-800">
                    <span className="text-slate-400">Bottleneck Span: </span>
                    <span className="font-mono text-cyan-300">
                      {selectedTrace.aiAnalysis.bottleneckSpan}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
                      Recommended Fixes
                    </p>
                    <ul className="space-y-1.5">
                      {selectedTrace.aiAnalysis.recommendations.map((rec, i) => (
                        <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                          <span className="text-violet-400 mt-0.5">•</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Span Waterfall */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-300">Execution Span Waterfall</h3>
                <div className="space-y-2.5">
                  {selectedTrace.spans.map((span) => {
                    const leftPct = selectedTrace.totalDurationMs
                      ? (span.startTimeMs / selectedTrace.totalDurationMs) * 100
                      : 0;
                    const widthPct = selectedTrace.totalDurationMs
                      ? Math.max((span.durationMs / selectedTrace.totalDurationMs) * 100, 3)
                      : 100;

                    return (
                      <div
                        key={span.id}
                        className="rounded-xl bg-slate-900/70 border border-slate-800 p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <SpanIcon type={span.type} />
                            <span className="font-mono text-sm font-medium text-slate-100">
                              {span.name}
                            </span>
                            {span.model && (
                              <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                                {span.model}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-slate-400">
                            {(span.tokensIn || span.tokensOut) && (
                              <span>
                                {span.tokensIn ?? 0} in / {span.tokensOut ?? 0} out
                              </span>
                            )}
                            <span className="font-mono text-slate-200">{span.durationMs}ms</span>
                          </div>
                        </div>

                        {/* Timeline Bar */}
                        <div className="w-full h-2 rounded-full bg-slate-800 relative overflow-hidden">
                          <div
                            className={`h-full rounded-full ${SPAN_COLORS[span.type]}`}
                            style={{
                              marginLeft: `${Math.min(leftPct, 95)}%`,
                              width: `${Math.min(widthPct, 100 - leftPct)}%`,
                            }}
                          />
                        </div>

                        {(span.input || span.output || span.error) && (
                          <div className="text-xs font-mono space-y-1 pt-1">
                            {span.input && (
                              <p className="text-slate-400 truncate">
                                <span className="text-slate-500">in: </span>
                                {span.input}
                              </p>
                            )}
                            {span.output && (
                              <p className="text-emerald-300/90 truncate">
                                <span className="text-slate-500">out: </span>
                                {span.output}
                              </p>
                            )}
                            {span.error && (
                              <p className="text-rose-400">
                                <span className="text-rose-500 font-semibold">err: </span>
                                {span.error}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
