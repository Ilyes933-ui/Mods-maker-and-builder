import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const port = Number(process.env.PORT || 3000);
const allowedOrigins = (process.env.CORS_ORIGINS || "").split(",").map((x) => x.trim()).filter(Boolean);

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

// One OpenRouter key can route requests to models from these ten model families.
// The public catalog is refreshed periodically so model IDs do not become stale.
const MODEL_FAMILIES = [
  "openai", "anthropic", "google", "x-ai", "deepseek",
  "qwen", "mistralai", "moonshotai", "minimax", "meta-llama"
];
let catalogCache = { expiresAt: 0, models: [] };

function configured(model) {
  const provider = (model.provider || "compatible").toLowerCase();
  if (provider === "openrouter") return Boolean(process.env.OPENROUTER_API_KEY);
  const settings = providerSettings(provider);
  return Boolean(settings.key && settings.base);
}

function providerSettings(provider) {
  switch ((provider || "compatible").toLowerCase()) {
    case "openrouter": return { key: process.env.OPENROUTER_API_KEY, base: process.env.OPENROUTER_API_BASE_URL || "https://openrouter.ai/api/v1", kind: "openai" };
    case "openai": return { key: process.env.OPENAI_API_KEY, base: process.env.OPENAI_API_BASE_URL || "https://api.openai.com/v1", kind: "openai" };
    case "xai":
    case "grok": return { key: process.env.XAI_API_KEY, base: process.env.XAI_API_BASE_URL || "https://api.x.ai/v1", kind: "openai" };
    case "deepseek": return { key: process.env.DEEPSEEK_API_KEY, base: process.env.DEEPSEEK_API_BASE_URL || "https://api.deepseek.com", kind: "openai" };
    case "anthropic":
    case "claude": return { key: process.env.ANTHROPIC_API_KEY, base: process.env.ANTHROPIC_API_BASE_URL || "https://api.anthropic.com/v1", kind: "anthropic" };
    case "google":
    case "gemini": return { key: process.env.GEMINI_API_KEY, base: process.env.GEMINI_API_BASE_URL || "https://generativelanguage.googleapis.com/v1beta", kind: "gemini" };
    default: return { key: process.env.AI_API_KEY, base: process.env.AI_API_BASE_URL, kind: "openai" };
  }
}

function customModels() {
  const raw = process.env.AI_MODELS_JSON;
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter((m) => m && typeof m.id === "string" && typeof m.name === "string" && typeof m.provider === "string");
    // Ignore a leftover one-model Gemini setting from the old deployment; the live ten-model catalog is the default.
    return valid.length >= 10 ? valid.slice(0, 10) : null;
  } catch {
    return null;
  }
}

async function getModels() {
  const custom = customModels();
  if (custom?.length) return custom;
  if (catalogCache.expiresAt > Date.now() && catalogCache.models.length) return catalogCache.models;

  const url = "https://openrouter.ai/api/v1/models?output_modalities=text&sort=most-popular&limit=250";
  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error("Could not load the live OpenRouter model catalog (" + response.status + ").");
  const payload = await response.json();
  const entries = Array.isArray(payload.data) ? payload.data : [];
  const selected = [];

  for (const family of MODEL_FAMILIES) {
    const match = entries.find((item) => typeof item.id === "string" && item.id.startsWith(family + "/"));
    if (match) selected.push({ id: match.id, name: match.name || match.id, provider: "openrouter", family });
  }

  // Fill any missing slots from other popular text models, without duplicating IDs.
  for (const item of entries) {
    if (selected.length >= 10) break;
    if (typeof item.id === "string" && !selected.some((m) => m.id === item.id)) {
      selected.push({ id: item.id, name: item.name || item.id, provider: "openrouter", family: item.id.split("/")[0] });
    }
  }

  catalogCache = { models: selected.slice(0, 10), expiresAt: Date.now() + 15 * 60_000 };
  return catalogCache.models;
}

async function callModel(model, message, system) {
  const settings = providerSettings(model.provider);
  if (!settings.key || !settings.base) throw new Error("The selected model provider is not configured on the server.");
  const base = settings.base.replace(/\/$/, "");
  const headers = { "Content-Type": "application/json" };
  let url, body;

  if (settings.kind === "anthropic") {
    url = base + "/messages";
    headers["x-api-key"] = settings.key;
    headers["anthropic-version"] = "2023-06-01";
    body = {
      model: model.id, max_tokens: 4096,
      ...(system ? { system: system.slice(0, 4000) } : {}),
      messages: [{ role: "user", content: message }]
    };
  } else if (settings.kind === "gemini") {
    const modelId = model.id.replace(/^models\//, "");
    url = base + "/models/" + encodeURIComponent(modelId) + ":generateContent?key=" + encodeURIComponent(settings.key);
    body = {
      ...(system ? { systemInstruction: { parts: [{ text: system.slice(0, 4000) }] } } : {}),
      contents: [{ role: "user", parts: [{ text: message }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 4096 }
    };
  } else {
    url = base + "/chat/completions";
    headers.Authorization = "Bearer " + settings.key;
    if ((model.provider || "").toLowerCase() === "openrouter") {
      headers["HTTP-Referer"] = process.env.OPENROUTER_SITE_URL || "https://ilyes933-ui.github.io/Mods-maker-and-builder/";
      headers["X-Title"] = "Mods Maker and Builder";
    }
    body = {
      model: model.id,
      messages: [
        ...(system ? [{ role: "system", content: system.slice(0, 4000) }] : []),
        { role: "user", content: message }
      ],
      temperature: 0.2
    };
  }

  const upstream = await fetch(url, {
    method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(60_000)
  });
  const payload = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const detail = payload.error?.message || payload.message || "Provider request failed (" + upstream.status + ").";
    throw new Error(String(detail).slice(0, 500));
  }
  let answer = "";
  if (settings.kind === "anthropic") answer = (payload.content || []).filter((part) => part.type === "text").map((part) => part.text).join("\n");
  else if (settings.kind === "gemini") answer = (payload.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("\n");
  else answer = payload.choices?.[0]?.message?.content || "";
  if (typeof answer !== "string" || !answer.trim()) throw new Error("Provider returned no text answer.");
  return answer;
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "mods-maker-builder-api", timestamp: new Date().toISOString() });
});

app.get("/api/ai/models", async (_req, res) => {
  try {
    const models = await getModels();
    const available = models.map((m) => ({
      id: m.id, name: m.name, provider: m.provider || "compatible",
      family: m.family || m.provider, configured: configured(m)
    }));
    res.json({
      models: available,
      configured: available.some((m) => m.configured),
      setupRequired: !process.env.OPENROUTER_API_KEY && !process.env.AI_MODELS_JSON,
      catalog: "OpenRouter live catalog"
    });
  } catch (error) {
    res.status(503).json({ models: [], configured: false, error: error.message });
  }
});

app.post("/api/ai/chat", async (req, res) => {
  const { message, model, system } = req.body || {};
  if (typeof message !== "string" || !message.trim()) return res.status(400).json({ error: "message must be a non-empty string" });
  if (message.length > 20_000) return res.status(413).json({ error: "message is too long" });
  try {
    const models = await getModels();
    const selected = models.find((m) => m.id === model) || models.find((m) => m.id === process.env.AI_DEFAULT_MODEL);
    if (!selected) return res.status(400).json({ error: "No valid model is available. Refresh the model list." });
    const answer = await callModel(selected, message, typeof system === "string" ? system : "");
    return res.json({ answer, model: selected.id, provider: selected.provider || "compatible" });
  } catch (error) {
    return res.status(502).json({ error: "AI provider request failed.", details: error.name === "TimeoutError" ? "Request timed out." : error.message });
  }
});

app.post("/api/ai/compare", async (req, res) => {
  const { message, system } = req.body || {};
  if (typeof message !== "string" || !message.trim()) return res.status(400).json({ error: "message must be a non-empty string" });
  if (message.length > 20_000) return res.status(413).json({ error: "message is too long" });
  try {
    const models = await getModels();
    const requested = Array.isArray(req.body.models) ? req.body.models : models.map((m) => m.id);
    const selected = [...new Set(requested.filter((id) => typeof id === "string"))]
      .map((id) => models.find((m) => m.id === id)).filter((m) => m && configured(m)).slice(0, 10);
    if (!selected.length) return res.status(400).json({ error: "No configured models were selected." });
    const results = await Promise.all(selected.map(async (model) => {
      try {
        return { model: model.id, name: model.name, provider: model.provider || "compatible", answer: await callModel(model, message, typeof system === "string" ? system : "") };
      } catch (error) {
        return { model: model.id, name: model.name, provider: model.provider || "compatible", error: error.name === "TimeoutError" ? "Request timed out." : error.message };
      }
    }));
    return res.json({ results, count: results.length });
  } catch (error) {
    return res.status(503).json({ error: "Could not load the AI model catalog.", details: error.message });
  }
});


app.get("/api/config/public", (_req, res) => {
  res.json({ supabaseUrl: process.env.SUPABASE_URL || "", supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "", authConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) });
});

app.post("/api/feedback", async (req, res) => {
  const { rating, category, message, email, page } = req.body || {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: "rating must be 1..5" });
  if (typeof message !== "string" || message.trim().length < 8 || message.length > 5000) return res.status(400).json({ error: "Please provide a message between 8 and 5000 characters." });
  if (!process.env.GITHUB_FEEDBACK_TOKEN) return res.status(503).json({ error: "Feedback inbox is not configured on the server yet." });
  const title = "[Website feedback] " + String(category || "General").slice(0, 60) + " · " + rating + "/5";
  const body = ["## User feedback","**Rating:** "+rating+"/5","**Category:** "+String(category||"General").slice(0,100),"**Contact:** "+String(email||"Not provided").slice(0,200),"**Page:** "+String(page||"Unknown").slice(0,300),"","## Details",message.trim(),"_Submitted through Mods Maker and Builder._"].join("\n");
  try {
    const response = await fetch("https://api.github.com/repos/"+(process.env.GITHUB_FEEDBACK_REPO||"Ilyes933-ui/Mods-maker-and-builder")+"/issues", {
      method:"POST",headers:{"Authorization":"Bearer "+process.env.GITHUB_FEEDBACK_TOKEN,"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},
      body:JSON.stringify({title,body,labels:["user-feedback"]}),signal:AbortSignal.timeout(12000)
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok)return res.status(502).json({error:"Could not submit feedback to the issue tracker.",details:data.message||response.status});
    return res.status(201).json({ok:true,issue:data.number,url:data.html_url});
  } catch(error){return res.status(502).json({error:"Feedback service unavailable.",details:error.message});}
});

app.use((err, _req, res, _next) => {
  if (err.message === "Origin is not allowed by CORS") return res.status(403).json({ error: err.message });
  return res.status(400).json({ error: "Invalid request." });
});

app.listen(port, () => console.log("Mods Maker & Builder API listening on " + port));
