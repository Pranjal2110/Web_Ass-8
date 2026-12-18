# AgentTrace — AI Agent Observability & Telemetry Platform

> **Assignment 8: AI-Powered Startup Replication Challenge**
> Inspired by **Limnion** (Y Combinator 2026) — Open-standards telemetry storage & observability for AI agents.

## 1. Startup Research
- **Startup Inspiration:** **Limnion** (YC 2026)
- **Problem Statement:** Modern AI applications are shifting from single-turn chatbots to multi-step autonomous agents (calling LLMs, vector databases, external APIs, and guardrails). Traditional APM tools don't capture token usage, prompt-injection guardrails, or span-level LLM/tool latency bottlenecks.
- **Target Audience:** AI/ML engineers, SREs, and developer teams running production LLM agents.
- **Business Model:** Open-core / open-standards telemetry ingestion (OpenTelemetry-compatible) with hosted cloud storage, team collaboration, and AI-powered root-cause analysis.
- **Open-Source Ecosystem Studied:** OpenTelemetry (OTel), Langfuse, Arize Phoenix.

## 2. Tech Stack
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons
- **Backend:** Next.js API Routes (`/api/traces`, `/api/analyze`)
- **Database:** File-backed JSON store (`.data/traces.json`) with automatic in-memory fallback for serverless deployments
- **AI Feature:** **AI Root-Cause & Trace Analyzer** (`POST /api/analyze`) — Uses Google Gemini (`GEMINI_API_KEY`) when configured, with a built-in deterministic heuristic SRE engine fallback.

## 3. Running Locally
```bash
npm install
cp .env.example .env.local   # optional: add GEMINI_API_KEY
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

## 4. API Endpoints
- `GET /api/traces?status=all|success|warning|error&q=search` — List and filter agent traces
- `POST /api/traces` — Ingest a new OpenTelemetry-style agent trace
- `POST /api/analyze` — Run AI root-cause diagnosis on a trace (`{ "traceId": "..." }`)
