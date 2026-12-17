import { get } from '@vercel/blob';

const rwToken = process.env.BLOB_READ_WRITE_TOKEN;
const blobAuth = rwToken ? { token: rwToken } : {};

export default async function handler(req, res) {
  try {
    const id = String((req.query && req.query.id) || '');
    if (!/^img-[a-z0-9]+$/.test(id)) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    const key = 'cafe-kv/' + String('img:' + id).replace(/[^a-zA-Z0-9._-]/g, '_') + '.json';
    const result = await get(key, Object.assign({ access: 'private', useCache: false }, blobAuth));
    if (!result || result.statusCode !== 200 || !result.stream) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    const obj = JSON.parse(await new Response(result.stream).text());
    if (!obj || typeof obj.b64 !== 'string' || ['image/jpeg', 'image/png', 'image/webp'].indexOf(obj.mime) < 0) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }
    const buf = Buffer.from(obj.b64, 'base64');
    res.statusCode = 200;
    res.setHeader('Content-Type', obj.mime);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(buf);
  } catch (e) {
    res.statusCode = 404;
    res.end('Not found');
  }
}
