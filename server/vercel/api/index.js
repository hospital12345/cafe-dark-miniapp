import { put, get } from '@vercel/blob';
import worker from '../lib/orders-worker.js';

const rwToken = process.env.BLOB_READ_WRITE_TOKEN;
const blobAuth = rwToken ? { token: rwToken } : {};

function pathFor(key) {
  // только безопасные символы, без percent-кодирования — иначе get(pathname) в @vercel/blob не находит файл
  return 'cafe-kv/' + String(key).replace(/[^a-zA-Z0-9._-]/g, '_') + '.json';
}

const kv = {
  async get(key) {
    try {
      const result = await get(pathFor(key), Object.assign({ access: 'private', useCache: false }, blobAuth));
      if (!result || result.statusCode !== 200 || !result.stream) return null;
      return await new Response(result.stream).text();
    } catch (e) {
      // BlobNotFoundError и т.п. — ключа ещё нет
      return null;
    }
  },
  async put(key, value) {
    await put(pathFor(key), String(value), Object.assign({
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json'
    }, blobAuth));
  }
};

export default async function handler(req, res) {
  try {
    const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const url = proto + '://' + host + (req.url || '/api');
    const chunks = [];
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      for await (const chunk of req) chunks.push(chunk);
    }
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers || {})) {
      if (v == null) continue;
      headers.set(k, Array.isArray(v) ? v.join(', ') : String(v));
    }
    const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    headers.set('cf-connecting-ip', forwarded || req.headers['x-real-ip'] || 'unknown');

    const request = new Request(url, {
      method: req.method,
      headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined
    });
    const env = {
      CAFE_DATA: kv,
      ADMIN_PIN: process.env.ADMIN_PIN || '',
      SESSION_SECRET: process.env.SESSION_SECRET || '',
      ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || ''
    };
    const response = await worker.fetch(request, env);
    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === 'content-encoding') return;
      res.setHeader(key, value);
    });
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    console.error('API_ERROR', e);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'server_error' }));
  }
}
