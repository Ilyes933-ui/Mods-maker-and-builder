# Backend architecture

This directory documents planned server-side services. No production backend or secrets are included in this front-end starter.

- `api/`: authenticated application endpoints
- `ai/`: provider adapters and prompt orchestration
- `converters/`: isolated conversion and validation jobs
- `database/`: schema and migrations

Security requirements: keep API keys server-side, validate uploads, scan untrusted files, enforce authorization, and isolate build jobs.
