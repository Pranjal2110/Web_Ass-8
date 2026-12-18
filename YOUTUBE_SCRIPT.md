# YouTube Demo Script (3 Minutes) — AgentTrace

## 0:00 – 0:45 | Problem Statement & Startup Research
- **Hook:** "AI apps in 2026 aren't just chatbots—they're multi-step agents calling vector DBs, external APIs, and guardrails. When an agent fails or takes 5 seconds, how do you debug it?"
- **Startup:** Introduce **Limnion (YC 2026)**, an open-standards telemetry and observability startup for AI agents, and its open-source ecosystem (OpenTelemetry, Langfuse, Arize Phoenix).

## 0:45 – 1:30 | Solution & Architecture
- Introduce **AgentTrace**, built with **Next.js, TypeScript, Tailwind CSS, and Node.js API routes**.
- Show the KPI strip (Total Traces, Avg Latency, Error Rate, Total Tokens) and the filterable Trace List.

## 1:30 – 2:30 | Live Product Demonstration
1. Click on `rag-support-agent` (Error trace) and walk through the **Execution Span Waterfall** (showing `vector.pinecone.query` latency and `tool.stripe.get_invoice` 429 RateLimitError).
2. Click **"Analyze Trace with AI"** — show the **AI Root-Cause Diagnosis**, **Risk Score**, **Bottleneck Span**, and **Recommended Fixes**.
3. Click **"Simulate Agent Trace"** — show live trace ingestion via `POST /api/traces` appearing immediately in the dashboard.

## 2:30 – 3:00 | Wrap-Up
- Mention public GitHub repository and live deployment URL.
