/* Smoke test for the counter API. Works against `wrangler dev` or a deployed URL.
   Usage: node test/smoke.mjs <base-url> <allowed-origin>
   Example: node test/smoke.mjs http://127.0.0.1:8787 http://localhost:5173
   Note: each run adds to the real count. Against production, run it once, before launch. */

const [base, origin] = process.argv.slice(2)
if (!base || !origin) { console.error('usage: node test/smoke.mjs <base-url> <allowed-origin>'); process.exit(2) }
const url = (p) => new URL(p, base).toString()
let failed = 0
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? '  ' + detail : ''}`); if (!ok) failed++ }
const post = (body, o = origin) => fetch(url('/v1/counter'), { method: 'POST', headers: { ...(o ? { Origin: o } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body })

const h = await fetch(url('/v1/health'))
check('health 200', h.status === 200)

const a = await post(); const ja = await a.json()
check('counter 200', a.status === 200, JSON.stringify(ja))
check('returns integer', Number.isInteger(ja.n))
check('CORS echoes origin', a.headers.get('access-control-allow-origin') === origin)
check('no-store', a.headers.get('cache-control') === 'no-store')

const b = await post(); const jb = await b.json()
check('increments by one', jb.n === ja.n + 1, `${ja.n} -> ${jb.n}`)

const k = await post(JSON.stringify({ auraKey: 'HP-out-img' }))
check('valid aura key accepted', k.status === 200)
const bad = await post(JSON.stringify({ auraKey: 'nope' }))
check('invalid aura key rejected 400', bad.status === 400)
const junk = await post('{not json')
check('malformed body rejected 400', junk.status === 400)
const big = await post(JSON.stringify({ auraKey: 'x'.repeat(400) }))
check('oversized body rejected 400', big.status === 400)

const evil = await post(null, 'https://evil.example')
check('other origin rejected 403', evil.status === 403)
check('no CORS header for other origin', !evil.headers.get('access-control-allow-origin'))
const g = await fetch(url('/v1/counter'), { headers: { Origin: origin } }); const jg = await g.json()
check('GET counter reads without adding', g.status === 200 && jg.n === (await (await fetch(url('/v1/counter'), { headers: { Origin: origin } })).json()).n)
const d = await fetch(url('/v1/counter'), { method: 'DELETE', headers: { Origin: origin } })
check('DELETE counter 405', d.status === 405)
const pre = await fetch(url('/v1/counter'), { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' } })
check('preflight 204', pre.status === 204)
const nf = await fetch(url('/nope'))
check('unknown path 404', nf.status === 404)

if (process.env.CONCURRENCY) {
  const n = Number(process.env.CONCURRENCY)
  const rs = await Promise.all(Array.from({ length: n }, () => post().then((r) => r.status === 200 ? r.json() : null)))
  const nums = rs.filter(Boolean).map((r) => r.n)
  check(`${n} parallel requests get unique numbers`, new Set(nums).size === nums.length, `${nums.length} answered`)
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed')
process.exit(failed ? 1 : 0)
