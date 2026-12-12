/* Aura-fy API, version 1: the anonymous reading counter.
   Stores one running number and, only if the app sends an aura key, a count per aura type per day.
   It stores no request data, no IP address and no user information. The visitor's IP is used only in memory,
   as the key for the edge rate limiter. */

const AURA_KEY = /^[HL][PN]-(in|out)-(gnd|img)$/
const MAX_BODY = 256

const BUMP = "UPDATE counters SET value = value + 1 WHERE name = 'readings' RETURNING value"
const DAILY = "INSERT INTO aura_daily (day, aura_key, count) VALUES (date('now'), ?1, 1) ON CONFLICT (day, aura_key) DO UPDATE SET count = count + 1"

/* ALLOWED_ORIGINS is a comma-separated list of exact origins, e.g. "https://aura-fy.com,https://www.aura-fy.com".
   "*" allows any origin (local testing only). Empty allows none, so a fresh deploy is closed until it is set. */
function allowedOrigin(origin, list) {
  const allowed = String(list || '').split(',').map((s) => s.trim()).filter(Boolean)
  if (allowed.includes('*')) return origin || '*'
  return origin && allowed.includes(origin) ? origin : null
}

function headers(origin, extra = {}) {
  const h = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    vary: 'Origin',
    ...extra,
  }
  if (origin) {
    h['access-control-allow-origin'] = origin
    h['access-control-allow-methods'] = 'GET, POST, OPTIONS'
    h['access-control-allow-headers'] = 'Content-Type'
    h['access-control-max-age'] = '86400'
  }
  return h
}

const json = (body, status, origin, extra) => new Response(JSON.stringify(body), { status, headers: headers(origin, extra) })

/* The body is optional. Returns the aura key, null for "no key", or false for a malformed request. */
async function readAuraKey(req) {
  const text = await req.text()
  if (text.length > MAX_BODY) return false
  if (!text.trim()) return null
  let body
  try { body = JSON.parse(text) } catch { return false }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false
  if (body.auraKey === undefined) return null
  return typeof body.auraKey === 'string' && AURA_KEY.test(body.auraKey) ? body.auraKey : false
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url)
    const origin = allowedOrigin(req.headers.get('Origin'), env.ALLOWED_ORIGINS)

    if (req.method === 'OPTIONS') return new Response(null, { status: origin ? 204 : 403, headers: headers(origin) })

    try {
      if (pathname === '/v1/health') {
        if (req.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, origin, { allow: 'GET' })
        return json({ ok: true }, 200, origin)
      }

      if (pathname === '/v1/counter') {
        if (req.method !== 'POST' && req.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, origin, { allow: 'GET, POST, OPTIONS' })
        if (!origin) return json({ error: 'origin_not_allowed' }, 403, null)
        /* GET reads the current count without adding to it (shown when the page loads). */
        if (req.method === 'GET') {
          const row = await env.DB.prepare("SELECT value FROM counters WHERE name = 'readings'").first()
          return json({ n: Number.isInteger(row?.value) ? row.value : 0 }, 200, origin)
        }

        if (env.LIMITER) {
          const { success } = await env.LIMITER.limit({ key: req.headers.get('CF-Connecting-IP') || 'unknown' })
          if (!success) return json({ error: 'rate_limited' }, 429, origin, { 'retry-after': '60' })
        }

        const auraKey = await readAuraKey(req)
        if (auraKey === false) return json({ error: 'bad_request' }, 400, origin)

        /* A batch runs as one transaction: the number and the daily count change together or not at all. */
        const stmts = [env.DB.prepare(BUMP)]
        if (auraKey) stmts.push(env.DB.prepare(DAILY).bind(auraKey))
        const [bump] = await env.DB.batch(stmts)
        const n = bump.results?.[0]?.value
        if (!Number.isInteger(n)) {
          console.error('counter row missing: run the migrations')
          return json({ error: 'server_error' }, 500, origin)
        }
        return json({ n }, 200, origin)
      }

      return json({ error: 'not_found' }, 404, origin)
    } catch (err) {
      console.error('request failed', err && err.message)
      return json({ error: 'server_error' }, 500, origin)
    }
  },
}
