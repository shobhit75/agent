import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const investigationBoundary: Plugin = {
  name: "fincore-investigation-boundary",
  configureServer(server) {
    server.middlewares.use("/api/ai/investigate", async (req, res) => {
      if (req.method !== "POST") {
        res.statusCode = 405;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "method_not_allowed" }));
        return;
      }

      let raw = "";
      for await (const chunk of req) raw += chunk;
      let payload: { question?: string; context?: string } = {};
      try {
        payload = JSON.parse(raw || "{}");
      } catch {
        res.statusCode = 400;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "invalid_json" }));
        return;
      }

      const question = String(payload.question || "").trim().slice(0, 600);
      const correlationId = `fc-${Date.now().toString(36)}`;
      if (!question) {
        res.statusCode = 422;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "question_required", correlationId }));
        return;
      }

      // Server-side-only provider path. Live calls are explicit opt-in; the default remains deterministic for demos and CI.
      if (process.env.AI_LIVE_PROVIDER === "true" && process.env.MANUS_API_URL && process.env.MANUS_API_KEY) {
        try {
          const upstream = await fetch(`${process.env.MANUS_API_URL}/v1/chat/completions`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.MANUS_API_KEY}`,
            },
            body: JSON.stringify({
              model: process.env.AI_MODEL || undefined,
              messages: [
                {
                  role: "system",
                  content: "You are FinCore's evidence-first payment operations copilot. Distinguish verified records from suggestions, cite the provided record IDs, and never propose an irreversible action without approval.",
                },
                { role: "user", content: `Context: ${payload.context || "payment investigation"}\nQuestion: ${question}` },
              ],
              temperature: 0.2,
              max_tokens: 420,
            }),
          });
          const result = await upstream.json() as { choices?: Array<{ message?: { content?: string } }>; error?: { message?: string } };
          const content = result.choices?.[0]?.message?.content;
          if (!upstream.ok || !content) throw new Error(result.error?.message || "provider_empty");
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({
            correlationId,
            provider: process.env.AI_PROVIDER || "managed-openai-compatible",
            content,
            confidence: 0.82,
            sources: ["PAY-48392", "LEDGER-2024-11-07"],
          }));
          return;
        } catch {
          // Gracefully degrade to the deterministic answer below.
        }
      }

      const lower = question.toLowerCase();
      const content = lower.includes("why") || lower.includes("failed")
        ? "The settlement failed after the issuer returned a temporary do-not-honor response. The ledger shows the customer debit was never posted, so there is no duplicate debit to reverse. The safest next step is to retry settlement once the issuer window clears; a reversal is not required for this record."
        : "The payment is in a failed-settlement state with no posted customer debit. I found a single issuer decline, no duplicate webhook, and an open reconciliation checkpoint. I recommend holding the record for a controlled retry rather than creating a compensating reversal.";

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({
        correlationId,
        provider: "deterministic-demo",
        content,
        confidence: 0.87,
        sources: ["PAY-48392", "LEDGER-2024-11-07", "WEBHOOK-7F3A"],
      }));
    });
  },
};

export default defineConfig({
  plugins: [react(), investigationBoundary],
  server: { port: 3000, host: "0.0.0.0" },
});
