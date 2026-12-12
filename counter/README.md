# Aura counter

A tiny Cloudflare Worker that hands out the next reading number. It stores one integer and nothing else.

1. Install: `npm i -g wrangler`, then `wrangler login`
2. In this folder run `wrangler deploy`. It prints a URL like `https://aura-counter.yourname.workers.dev`.
3. Set `ALLOWED_ORIGIN` in `wrangler.toml` to your website address, then deploy again.
4. Put the URL in `counterUrl` in `src/content.json`, then rebuild the app.

Why a Durable Object: it counts one request at a time, so two people never get the same number. Plain KV storage can give duplicates.

Limits to know:
- Anyone can call the URL, so the number can be pushed up by a script. ALLOWED_ORIGIN only stops other websites in a browser. For real protection add Cloudflare rate limiting.
- Cloudflare sees visitors' IP addresses as any host does. This code does not read or keep them.
- If the counter is down or the URL is empty, the app shows no number and carries on.
