# FinCore AI Operations

FinCore AI Operations is an evidence-first payment operations dashboard with a grounded copilot for investigating a failed settlement. The page is built for the uploaded AI and agentic engineering assessment: the operator can inspect a payment timeline, review source records, ask progressive questions, cancel a response, rate or correct an answer, and approve a controlled retry only after the proposal is visible.

## Run locally

```bash
pnpm install
pnpm dev
```

The default development path is deterministic and does not make live model calls. This keeps demos, CI, and reviewer walkthroughs repeatable. To opt into the server-side OpenAI-compatible boundary, provide `MANUS_API_URL`, `MANUS_API_KEY`, and `AI_LIVE_PROVIDER=true`; `AI_PROVIDER` and `AI_MODEL` are optional configuration values. Credentials are never read by browser code.

## Reviewer walkthrough

Open the root page and inspect the active settlement for Aster & Co. Click an evidence row to see the tenant and role scope. Ask “Why did this settlement fail?” to watch the staged retrieval and streamed answer. Use the thumbs controls to record feedback, toggle the AI status chip to demonstrate graceful degradation, and choose “Review action” to see the idempotent retry proposal and approval gate. The payment context remains available in every state.

## Verification

```bash
pnpm run check
pnpm run build
```

The page exposes `/manus-routes.json` for the managed runtime and `/api/ai/investigate` as the provider-agnostic investigation boundary. The default response cites `PAY-48392`, `LEDGER-2024-11-07`, and `WEBHOOK-7F3A`, while live-provider responses are required to return a correlation ID and source references.
