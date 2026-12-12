// Anonymous reading counter. It stores one number. It stores no request data, no IP address and no user info.
export class Counter {
  constructor(state) { this.state = state }
  async fetch() {
    const n = ((await this.state.storage.get('n')) || 0) + 1
    await this.state.storage.put('n', n)
    return Response.json({ n })
  }
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || ''
    const ok = !env.ALLOWED_ORIGIN || origin === env.ALLOWED_ORIGIN
    const cors = { 'Access-Control-Allow-Origin': ok ? origin || '*' : 'null', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin' }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
    if (req.method !== 'POST' || !ok) return new Response('no', { status: 403, headers: cors })
    const res = await env.COUNTER.get(env.COUNTER.idFromName('all')).fetch(req.url)
    return new Response(res.body, { status: res.status, headers: { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' } })
  },
}
