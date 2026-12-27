# Mods Maker & Builder API

This is the first deployable backend foundation. GitHub Pages serves only static files; it cannot run this Node.js server. Deploy this folder as a separate web service (the included Render blueprint is one option).

## Local run
1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env` and configure the provider settings.
4. Run `npm run dev`.
5. Check `http://localhost:3000/health`.

## Environment
- `AI_API_BASE_URL`: base URL for an OpenAI-compatible API (not including `/chat/completions`).
- `AI_API_KEY`: secret API key. Set it only in the hosting provider's secret/environment settings.
- `AI_DEFAULT_MODEL`: exact model identifier accepted by that provider.
- `AI_MODELS_JSON`: JSON array of model choices exposed to the frontend. Each item has `id`, `name`, and `provider` (openai, xai, anthropic, gemini, deepseek, or compatible).
- `CORS_ORIGINS`: comma-separated allowed browser origins.

## Routes
- `GET /health`
- `GET /api/ai/models`
- `POST /api/ai/chat` with `{ "message": "...", "model": "provider/model-id" }`\n- `POST /api/ai/compare` with `{ "message": "...", "models": ["model-a", "model-b"] }`; compares up to 10 model IDs that are explicitly listed in `AI_MODELS_JSON` and uses the same server-side provider credentials.

Provider adapters are included for OpenAI-compatible OpenAI, xAI/Grok, and DeepSeek APIs, plus native Anthropic/Claude Messages and Google/Gemini generateContent APIs. Each model entry in AI_MODELS_JSON must include its exact provider model ID, display name, and provider value. Only providers with a server-side key are marked configured. Never put provider keys in browser code.

## Security
Never place provider keys in GitHub Pages files, browser JavaScript, or committed environment files. Add authentication, persistent database storage, upload scanning, and isolated build workers before enabling public accounts, uploads, marketplace publishing, or compilation.
