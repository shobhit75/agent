# Assessment coverage map

| Assessment theme | Demonstrated in this project |
| --- | --- |
| AI-assisted user experience | Progressive copilot response, loading stages, cancellation, history, answer feedback, correction capture, source chips, and degraded mode. |
| LLM-backed application API | `/api/ai/investigate` validates the request shape, bounds the question length, returns a correlation ID, and keeps provider credentials server-side. Live calls are explicit opt-in; deterministic fallback is the default. |
| Grounded retrieval and evidence | The payment timeline and three source records remain visible beside generated text. The UI labels generated content as an AI suggestion rather than a verified fact. |
| Security and responsible access | The request context includes tenant and role scope, evidence rows expose that scope, PII redaction is visible, and consequential retry is approval-gated. |
| Workflow orchestration | The visible states are access check → authorized retrieval → evidence-aware response → approval or escalation. Cancellation and retry keep the payment record unchanged. |
| Tool calling and external systems | The retry proposal surfaces an idempotency key and an explicit human approval step; the action is presented as a controlled proposal, not an automatic write. |
| Versioned artifacts and evaluation | `ai/prompts/payment-investigation.v1.md`, `packages/tools-schema/retry-settlement.json`, and `ai/evals/golden.json` are committed alongside the page. |

## Known limits

This is a focused assessment page and deterministic demo boundary, not a production payment processor. The managed database, full tenant-aware retrieval service, worker ingestion pipeline, and external settlement adapter remain integration points for a next milestone. The UI intentionally communicates those limits instead of presenting generated suggestions as confirmed system actions.
