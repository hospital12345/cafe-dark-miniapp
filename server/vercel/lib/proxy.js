/* Прокси Vercel → Cloudflare Worker.
   Vercel даёт стабильный домен cafe-orders-api.vercel.app (доступен в РФ),
   а данные, заказы, каталог и картинки хранятся в Cloudflare KV. */
const UPSTREAM = process.env.CAFE_UPSTREAM_URL || 'https://cafe-orders.cafe-dark-miniapp.workers.dev';

const PASS_RESPONSE_HEADERS = [
  'content-type', 'cache-control', 'retry-after', 'vary', 'referrer-policy',
  'access-control-allow-origin', 'access-control-allow-methods',
  'access-control-allow-headers', 'access-control-max-age',
  'x-content-type-options'
];

export default async function proxy(req, res) {
  try {
    const chunks = [];
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      for await (const chunk of req) chunks.push(chunk);
    }
    const headers = {};
    for (const k of ['content-type', 'authorization', 'origin', 'accept', 'user-agent']) {
      if (req.headers[k]) headers[k] = req.headers[k];
    }
    const clientIp = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (clientIp) headers['x-cafe-client-ip'] = clientIp;
    const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'cafe-orders-api.vercel.app';
    headers['x-cafe-public-origin'] = proto + '://' + host;

    const target = UPSTREAM + (req.url || '/api');
    const upstream = await fetch(target, {
      method: req.method,
      headers: headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
      redirect: 'manual'
    });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.statusCode = upstream.status;
    for (const k of PASS_RESPONSE_HEADERS) {
      const v = upstream.headers.get(k);
      if (v != null) res.setHeader(k, v);
    }
    res.setHeader('Content-Length', String(buf.length));
    res.end(buf);
  } catch (e) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ ok: false, error: 'upstream_unavailable' }));
  }
}
