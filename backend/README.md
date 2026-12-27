# Mods Maker & Builder API

This Node.js service powers the website's AI assistant. GitHub Pages serves the frontend only; this backend must be deployed separately (the repository includes a Render blueprint).

## Local run
1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env`.
4. Set an API key for a provider you are authorized to use.
5. Run `npm run dev`.
6. Check `http://localhost:3000/health` and `http://localhost:3000/api/ai/models`.

## Recommended setup: live ten-model catalog

The backend now loads up to ten popular text models from OpenRouter's live model catalog, selecting across OpenAI, Anthropic, Google, xAI, DeepSeek, Qwen, Mistral, Moonshot, MiniMax, and Meta model families. The catalog refreshes every 15 minutes, so model IDs follow the provider catalog rather than a hard-coded Gemini-only entry.

The models appear in the website's AI selector even before a provider key is configured. They are marked unavailable until the server has a valid key. Actual requests are routed through OpenRouter's OpenAI-compatible chat-completions API.

## Required Render environment settings

In **Render → mods-maker-builder-api → Environment**, set:

- `NODE_ENV=production`
- `CORS_ORIGINS=https://ilyes933-ui.github.io`
- `OPENROUTER_API_KEY` to the private key for the OpenRouter account managed by the account owner.
- Optionally set `OPENROUTER_SITE_URL=https://ilyes933-ui.github.io/Mods-maker-and-builder/`

Keep all API keys in Render environment variables. Never put them in GitHub files, the website JavaScript, or a public issue. API usage may incur charges depending on the account and selected model; review pricing and usage controls before enabling requests. An adult account owner should manage any account, billing, and secret configuration.

## Optional manual model list

Set `AI_MODELS_JSON` to a JSON array to override the live catalog. Each item must include an exact model ID and provider:

```json
[
  { "id": "provider/model-id", "name": "Display name", "provider": "openrouter" }
]
```

The compare endpoint runs up to ten selected, configured models. Other direct providers remain supported through their own server-side keys: `OPENAI_API_KEY`, `XAI_API_KEY`, `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`, and `DEEPSEEK_API_KEY`.

## API routes

- `GET /health` — health check.
- `GET /api/ai/models` — live model list and configuration status.
- `POST /api/ai/chat` — request one selected model.
- `POST /api/ai/compare` — compare up to ten configured models.
