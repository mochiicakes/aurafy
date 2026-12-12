# Aura-fy API (Cloudflare Worker + D1)

Version 1 serves the anonymous reading counter. The full backend plan is in `../docs/BACKEND.md`.

| Path | Method | Result |
| --- | --- | --- |
| `/v1/counter` | `POST`, no body | `200 {"n": 42}`: adds one and returns the new number |
| `/v1/counter` | `POST {"auraKey": "HP-out-img"}` | Same, and adds one to today's count for that aura type. The app does not send this yet |
| `/v1/counter` | `GET` | `200 {"n": 42}`: the current count, without adding to it. The app shows it when the page loads |
| `/v1/health` | `GET` | `200 {"ok": true}` |

What it stores: one running number, and (only if a key is sent) a count per aura type per day. No IP addresses, no request data. The visitor's IP is used in memory as the rate-limit key (20 requests per minute) and is never written anywhere.

Errors: `400` bad body, `403` origin not allowed, `405` wrong method, `429` rate limited, `500` server error. If the counter fails, the app shows no number and carries on.

## Files

| File | What |
| --- | --- |
| `src/index.js` | The Worker |
| `migrations/0001_counter.sql` | Creates `counters` and `aura_daily` |
| `schema.sql` | Full planned schema, including the email tables (not applied yet) |
| `wrangler.toml` | Config: D1 binding, rate limiter, `ALLOWED_ORIGINS` |
| `test/smoke.mjs` | End-to-end checks against local or deployed URL |
| `.dev.vars.example` | Local settings; copy to `.dev.vars` (git-ignored) |

## Run locally

```bash
cd backend
cp .dev.vars.example .dev.vars
wrangler d1 migrations apply aura-fy --local
wrangler dev --port 8787
# in another terminal
CONCURRENCY=15 node test/smoke.mjs http://127.0.0.1:8787 http://localhost:5173
```

## Go to production

Done already (2026-12-12): D1 database `aura-fy` with tables, subdomain `aura-fy`, Worker deployed at `https://aura-fy-api.aura-fy.workers.dev`. Steps 1, 2 and 4 are done; it refuses every site until step 3.

1. **workers.dev subdomain.** In the Cloudflare dashboard: Workers & Pages, Subdomain, set it (for example `aura-fy`). Only once per account.
2. **Create the tables:** `wrangler d1 migrations apply aura-fy --remote`
3. **Allowed origins.** Set `ALLOWED_ORIGINS` in `wrangler.toml` to the site's exact address(es), for example `"https://aura-fy.com,https://www.aura-fy.com"`. While it is empty, every site is refused (safe default).
4. **Deploy:** `wrangler deploy`. It prints the URL, for example `https://aura-fy-api.aura-fy.workers.dev`.
5. **Check it:** `node test/smoke.mjs https://aura-fy-api.<subdomain>.workers.dev https://<your-site>` (adds about 3 to the real count). All checks should pass.
6. **Wire the app:** set `counterUrl` in `src/content.json` to `https://aura-fy-api.<subdomain>.workers.dev/v1/counter`, then `npm run build` and publish the site.
7. **Optional reset** before launch, so the first real reading is no. 1:
   `wrangler d1 execute aura-fy --remote --command "UPDATE counters SET value = 0 WHERE name = 'readings'"`

## Operating it

- Logs: Cloudflare dashboard, Workers, `aura-fy-api`, Logs (observability is on). Errors are logged without request data.
- Current number: `wrangler d1 execute aura-fy --remote --command "SELECT value FROM counters"`
- Backups: D1 Time Travel keeps 30 days. Restore: `wrangler d1 time-travel restore aura-fy --timestamp <ISO time>`
- Change the rate limit: `simple = { limit, period }` in `wrangler.toml` (period is 10 or 60 seconds), then deploy.
