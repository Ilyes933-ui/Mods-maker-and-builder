import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const port = Number(process.env.PORT || 3000);
const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",").map((x) => x.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  }
}));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));

const models = (() => {
  try {
    const parsed = JSON.parse(process.env.AI_MODELS_JSON || "[]");
    return Array.isArray(parsed) ? parsed.filter((m) => m && typeof m.id === "string" && typeof m.name === "string") : [];
  } catch {
    return [];
  }
})();

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "mods-maker-builder-api", timestamp: new Date().toISOString() });
});

app.get("/api/ai/models", (_req, res) => {
  res.json({ models, configured: Boolean(process.env.AI_API_BASE_URL && process.env.AI_API_KEY) });
});

app.post("/api/ai/chat", async (req, res) => {
  const { message, model, system } = req.body || {};
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "message must be a non-empty string" });
  }
  if (message.length > 20_000) return res.status(413).json({ error: "message is too long" });

  const baseUrl = process.env.AI_API_BASE_URL;
  const apiKey = process.env.AI_API_KEY;
  if (!baseUrl || !apiKey) {
    return res.status(503).json({ error: "AI provider is not configured on the server yet." });
  }

  const selected = models.find((m) => m.id === model);
  const modelId = selected?.id || process.env.AI_DEFAULT_MODEL;
  if (!modelId) return res.status(400).json({ error: "No valid model is configured." });

  try {
    const endpoint = baseUrl.replace(/\/$/, "") + "/chat/completions";
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelId,
        messages: [
          ...(typeof system === "string" && system.trim() ? [{ role: "system", content: system.slice(0, 4000) }] : []),
          { role: "user", content: message }
        ],
        temperature: 0.2
      }),
      signal: AbortSignal.timeout(60_000)
    });
    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(502).json({ error: "AI provider request failed", providerStatus: upstream.status, details: payload.error?.message || "The provider returned an error." });
    }
    const answer = payload.choices?.[0]?.message?.content;
    if (typeof answer !== "string") return res.status(502).json({ error: "The provider response did not contain a text answer." });
    return res.json({ answer, model: modelId });
  } catch (error) {
    return res.status(502).json({ error: "Could not reach the AI provider.", details: error.name === "TimeoutError" ? "Request timed out." : "Check server logs and provider settings." });
  }
});


app.post("/api/ai/compare", async (req, res) => {
  const { message, system } = req.body || {};
  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "message must be a non-empty string" });
  }
  if (message.length > 20_000) return res.status(413).json({ error: "message is too long" });
  const baseUrl = process.env.AI_API_BASE_URL;
  const apiKey = process.env.AI_API_KEY;
  if (!baseUrl || !apiKey) {
    return res.status(503).json({ error: "AI provider is not configured on the server yet." });
  }
  const requested = Array.isArray(req.body.models) ? req.body.models : models.map((m) => m.id);
  const selected = [...new Set(requested.filter((id) => typeof id === "string" && models.some((m) => m.id === id)))].slice(0, 10);
  if (!selected.length) return res.status(400).json({ error: "No configured models were selected." });

  const results = await Promise.all(selected.map(async (modelId) => {
    try {
      const upstream = await fetch(baseUrl.replace(/\/$/, "") + "/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelId,
          messages: [
            ...(typeof system === "string" && system.trim() ? [{ role: "system", content: system.slice(0, 4000) }] : []),
            { role: "user", content: message }
          ],
          temperature: 0.2
        }),
        signal: AbortSignal.timeout(60_000)
      });
      const payload = await upstream.json().catch(() => ({}));
      if (!upstream.ok) return { model: modelId, error: payload.error?.message || "Provider request failed (" + upstream.status + ")." };
      const answer = payload.choices?.[0]?.message?.content;
      return typeof answer === "string" ? { model: modelId, answer } : { model: modelId, error: "No text answer returned." };
    } catch (error) {
      return { model: modelId, error: error.name === "TimeoutError" ? "Request timed out." : "Could not reach provider." };
    }
  }));
  return res.json({ results, count: results.length });
});

app.use((err, _req, res, _next) => {
  if (err.message === "Origin is not allowed by CORS") return res.status(403).json({ error: err.message });
  return res.status(400).json({ error: "Invalid request." });
});

app.listen(port, () => console.log(`Mods Maker & Builder API listening on ${port}`));
