# Mods Maker & Builder API

This Node.js service powers the website's AI assistant. GitHub Pages serves the frontend only; this backend must be deployed separately (the repository includes a Render blueprint).

## Local run
1. Install Node.js 20 or newer.
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env`.
4. Add at least one provider API key and a non-empty `AI_MODELS_JSON` value.
5. Run `npm run dev`.
6. Check `http://localhost:3000/health` and `http://localhost:3000/api/ai/models`.

## Required Render environment settings

In **Render → mods-maker-builder-api → Environment**, set:

- `NODE_ENV=production`
- `CORS_ORIGINS=https://ilyes933-ui.github.io`
- `AI_MODELS_JSON` to a valid JSON array of model entries. If it is blank, unset, invalid, or set to an empty array (`[]`), the backend defaults to Gemini 3.8 Flash.
- `GEMINI_API_KEY` to your private Gemini API key (enter it only in Render, never in GitHub or chat).

A model entry has this format:

```json
[
  {
    "id": "EXACT_MODEL_ID_FROM_PROVIDER",
    "name": "Model display name",
    "provider": "openai"
  }
]
```

The starter model is `gemini-3.8-flash` using the Gemini Developer API. The backend defaults to this model only when `AI_MODELS_JSON` is blank or unset. You can add multiple entries, up to ten are used by the compare endpoint. The server does not create provider accounts or API keys automatically.

## Provider environment variables

| Provider value | Required secret | Optional base URL |
|---|---|---|
| `openai` | `OPENAI_API_KEY` | `OPENAI_API_BASE_URL` |
| `xai` or `grok` | `XAI_API_KEY` | `XAI_API_BASE_URL` |
| `deepseek` | `DEEPSEEK_API_KEY` | `DEEPSEEK_API_BASE_URL` |
| `anthropic` or `claude` | `ANTHROPIC_API_KEY` | `ANTHROPIC_API_BASE_URL` |
| `google` or `gemini` | `GEMINI_API_KEY` | `GEMINI_API_BASE_URL` |
| `compatible` | `AI_API_KEY` | `AI_API_BASE_URL` |

## Diagnose the website's current AI status

- `GET /health`: confirms that the backend process is running.
- `GET /api/ai/models`: lists the configured model entries and reports whether their provider credentials are present.
- If the response is `{"models":[],"configured":false}`, `AI_MODELS_JSON` is empty, missing, or invalid. Add a valid JSON array in Render and redeploy/restart.
- If a model appears with `"configured":false`, add its provider key (and base URL when required) in Render.
- After deployment, paste the Render service URL into the AI workspace and press **Test connection**.

## Routes
- `GET /health`
- `GET /api/ai/models`
- `POST /api/ai/chat` with `{ "message": "...", "model": "exact-model-id" }`
- `POST /api/ai/compare` with `{ "message": "...", "models": ["model-a", "model-b"] }`

## Security and cost

Never put provider API keys in GitHub, frontend JavaScript, or browser storage. Add authentication, persistent database storage, upload scanning, and isolated build workers before enabling public accounts, public uploads, marketplace publishing, or compilation. Provider usage may incur costs; check each provider's current terms and usage limits before enabling a key.
