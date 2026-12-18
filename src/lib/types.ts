export type SpanType = 'llm' | 'tool' | 'retrieval' | 'agent' | 'guardrail';
export type TraceStatus = 'success' | 'error' | 'warning';

export interface Span {
  id: string;
  name: string;
  type: SpanType;
  startTimeMs: number;
  durationMs: number;
  status: TraceStatus;
  model?: string;
  tokensIn?: number;
  tokensOut?: number;
  input?: string;
  output?: string;
  error?: string;
}

export interface AIAnalysisResult {
  summary: string;
  rootCause: string;
  bottleneckSpan: string;
  riskScore: number;
  recommendations: string[];
  provider: 'gemini' | 'openai' | 'heuristic-engine';
  analyzedAt: string;
}

export interface Trace {
  id: string;
  agentName: string;
  environment: 'production' | 'staging' | 'dev';
  status: TraceStatus;
  totalDurationMs: number;
  totalTokens: number;
  estimatedCostUsd: number;
  createdAt: string;
  spans: Span[];
  aiAnalysis?: AIAnalysisResult;
}
