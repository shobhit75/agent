# FinCore AI Operations — Architecture & Design

## Product architecture

The project is a Vite-powered React single page with a provider-agnostic AI boundary represented by the `/api/ai/investigate` contract in `server/aiBoundary.ts`. The browser sends only the operator's question and investigation context; provider credentials remain server-side. The interface uses a deterministic mock response by default so demos and CI are stable, while the boundary can proxy an OpenAI-compatible provider when `MANUS_API_URL` and `MANUS_API_KEY` are available. The UI is intentionally useful without a live model: the evidence ledger, payment timeline, status cards, source references, approval gates, feedback, and conversation history all remain available.

## Design movement

**Paper Audit Room**: a warm editorial operations console inspired by marked-up audit binders—bone backgrounds, ink typography, restrained rust accents, and strong evidence callouts. The mood is deliberate, transparent, and review-ready.

## Core principles

1. Evidence before confidence: every generated statement is paired with source material or marked as a suggestion.
2. Reviewable by construction: decisions, approvals, and feedback are visible in the same working surface.
3. Calm density: a data-rich operator workspace should feel considered, not noisy.
4. Graceful degradation: if AI is unavailable, core payment records and investigation context remain actionable.

## Color philosophy

Bone and parchment surfaces create the feeling of an open audit folder; near-black ink keeps the UI legible; rust and amber are reserved for risk and review; moss indicates reconciled truth; muted lavender differentiates AI-generated guidance from verified records. The signature brand color is **ledger rust `#B4573E`**, used sparingly so an approval or risk signal feels consequential.

## Layout paradigm

A persistent editorial rail anchors the product identity and navigation. The main area is an asymmetrical workbench: the investigation record and evidence timeline occupy the broad left field while the copilot is a tall right-side review panel. A compact top bar carries search and environment state; no centered hero or decorative marketing layout is used.

## Signature elements

- A rust vertical rule marks the active investigation and echoed evidence lines.
- “Verified record” and “AI suggestion” appear as explicit micro-labels, never implied by color alone.
- The copilot streams into a ruled paper surface with a confidence meter and source chips.

## Interaction philosophy

Actions reveal their consequence before they execute. Asking the copilot is low-risk and cancellable. Approval actions are explicitly labeled, require a second confirmation state, and write an audit note in the activity feed. Feedback is immediate and local to the answer. Empty/error states explain what is still usable rather than blocking the entire workspace.

## Animation

Use short, quiet transitions: 160–220ms fades and 1px vertical shifts for panel changes. Streaming uses a soft caret pulse and staged evidence rows, not a spinner-only experience. Approval confirmation uses a brief rust-to-moss state transition. Avoid bounce, parallax, and large scale effects.

## Typography system

Use a serif editorial display face for high-level product framing and a clean sans-serif UI face for dense operational content. The current implementation uses Georgia for the editorial headings and system sans for controls to preserve portability without external font dependencies. Uppercase micro-labels use generous tracking and small sizes; amounts use tabular numeric styling.

## Brand essence

**An evidence-first copilot for financial operations teams investigating what changed, what is true, and what needs approval.** Personality: deliberate, candid, composed.

## Brand voice

Headlines are concise and operational. CTAs state the action and its risk.

- “Trace the payment, then decide.”
- “Suggested next step — approval required.”

## Wordmark & logo

The wordmark is rendered as a compact “FC” monogram inside a double-rule ledger stamp. The mark is intentionally not a default app icon: it echoes a stamped audit sheet and appears with the FinCore name in the rail.
