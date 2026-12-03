# Darjeeling Explorer — backend MVP

A FastAPI backend demonstrating centralised orchestration for Discovery, Culture, Food, Navigation, Safety and Quest agents.

## Current behaviour

- Discovery runs first, then Culture/Food/Navigation/Safety run concurrently.
- Quest runs only when `include_quest=true`.
- Food returns regional cuisine only; it does not recommend restaurants, hotels, vendors or businesses.
- Discovery includes demo categories for sightseeing, wildlife, markets, heritage, nature and local experiences.
- Safety fails closed: if its agent cannot run, safety is `unknown`; the API never claims a route is safe.
- One shared workflow budget controls agent calls, steps, tool calls and estimated tokens.
- `ProviderClient` provides a shared process-local requests-per-minute gate, concurrency gate, timeout and bounded retry/backoff for 429/5xx responses.

## Run locally

```bash
cd backend
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000/docs`.

Example request:

```bash
curl -X POST http://127.0.0.1:8000/api/explore \\
  -H 'Content-Type: application/json' \\
  -d '{"area":"Darjeeling","interests":["nature","markets","food"],"include_quest":true}'
```

## Rate-limit integration

`ProviderClient` is the single gate to use for every external LLM/maps/weather/places API call. Example:

```python
async def send_request():
    response = await httpx_client.post(url, json=payload, headers=headers)
    response.raise_for_status()  # inside the operation so 429/5xx can be retried
    return response

result = await provider_client.call(send_request)
```

Construct one shared `ProviderClient` per provider per application process, not one per agent. Set RPM below the provider's actual project/key quota. Do not retry indefinitely; retries consume time and provider quota. Honour `Retry-After` when supplied.

The included provider client is a reusable primitive; the demo agents currently use local fixtures and do not make external API calls.

## Important production work still required

1. Replace demo discovery fixtures with a verified places/geospatial dataset. Validate coordinates, access permissions, opening status and source timestamps.
2. Add a real LLM adapter and pass every LLM request through the shared `ProviderClient` and workflow token reservation.
3. Add real routing/weather/official-alert providers. Until then Navigation is not connected and Safety remains unverified.
4. Add Redis-backed RPM counters and distributed concurrency control before running multiple workers/instances. The included limiter is process-local.
5. Add per-user quotas, authentication, caching, structured logs, monitoring and abuse protection.
6. Keep API keys server-side in environment secrets; never expose them to the React client.

## Workflow defaults

- 12 agent calls, 16 tool calls, 8 steps, 4 concurrent agents, 10,000 estimated tokens, 40 seconds per workflow.
- Provider default: 10 requests/minute, 2 concurrent requests, 3 bounded retries, 20-second timeout.

These are conservative starting values, not universal provider quotas. Tune them against the limits shown in your provider console.

## Gemini integration (optional)

The backend now supports one Gemini JSON-generation request per exploration workflow, shared across the specialist sections. This is intentional: making a separate LLM call from every agent can create a burst of requests and exhaust small free-tier quotas.

1. Copy `.env.example` to `.env` and set `GEMINI_ENABLED=true` and `GEMINI_API_KEY`.
2. Keep `PROVIDER_RPM` and `PROVIDER_CONCURRENCY` below the limits shown for your Google AI Studio project. Defaults are deliberately conservative (5 RPM, 1 concurrent request, 2 bounded retries).
3. Start with `uvicorn app.main:app --reload --env-file .env`.

The adapter uses Gemini's `generateContent` REST endpoint, requests JSON output, honours `Retry-After`, applies exponential backoff with jitter for 429/5xx/timeouts, and caches identical requests for a short TTL. Failed or unconfigured Gemini requests fall back to local demo fixtures. The API key stays on the backend.

**Important:** The cache and provider limiter are process-local. For multiple Uvicorn workers or multiple instances, move rate-limit admission and cache storage to Redis. Gemini-generated content is not a source of live facts: coordinates, access, opening status, wildlife sightings, weather, road closures and safety alerts remain unverified until connected to authoritative data sources.
