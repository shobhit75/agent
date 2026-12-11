# FinCore AI Operations — Requirements

## Core workflow

- Show an operations dashboard centered on a payment investigation.
- Keep verified payment records, timeline events, account context, and source references visible.
- Provide an AI copilot that can summarize or investigate a payment in natural language.
- Show progressive response states: ready, working, streaming, cancelled, failed, and degraded.
- Keep question history so an operator can revisit previous investigation turns.
- Let the operator rate an answer and submit a correction note.
- Clearly distinguish verified system facts from AI-generated suggestions.
- Require an explicit approval gate before consequential account or payment actions.

## AI boundary

- Keep provider/model configuration and credentials on the server boundary.
- Validate input and output shapes; bound question length and response time.
- Surface a correlation ID for support and debugging.
- Support deterministic mock responses for demos and evaluation without live model calls.
- Use source references for grounded answers and avoid presenting generated text as verified fact.

## Safety and resilience

- Retrieval and future tool calls must respect tenant, role, and payment authorization boundaries.
- Tool writes must be allowlisted, idempotent, auditable, and approval-gated.
- Core payment context remains readable when AI is unavailable.
- Do not log secrets or unnecessary payment content.

## Delivery

- The app must render responsively for desktop and mobile-width screens.
- The root route is `/` and is declared in `public/manus-routes.json`.
- The default demo path uses seeded FinCore records and does not require a provider key.
