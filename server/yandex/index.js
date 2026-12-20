/* HTTP-функция для Yandex Cloud Functions (Node.js 22, CommonJS).
   Вся логика API — в lib/orders-worker.mjs (копия server/orders-worker.js).
   Хранилище — Yandex Object Storage (lib/s3-kv.js).

   Точка входа: index.handler
   Переменные окружения:
     ADMIN_PIN, CASHIER_PIN, SESSION_SECRET (обязательные)
     YC_BUCKET, YC_ACCESS_KEY_ID, YC_SECRET_ACCESS_KEY (обязательные)
     YC_S3_REGION (по умолчанию ru-central1), YC_S3_ENDPOINT (по умолчанию https://storage.yandexcloud.net)
     CAFE_PUBLIC_URL — публичный адрес функции https://functions.yandexcloud.net/<id>
     ALLOWED_ORIGINS — необязательно
*/
'use strict';

const { createKv } = require('./lib/s3-kv.js');

let workerPromise = null;
function getWorker() {
  if (!workerPromise) workerPromise = import('./lib/orders-worker.mjs');
  return workerPromise;
}

let kvHolder = null;
function getEnv() {
  const bucket = process.env.YC_BUCKET || '';
  const accessKeyId = process.env.YC_ACCESS_KEY_ID || '';
  const secretAccessKey = process.env.YC_SECRET_ACCESS_KEY || '';
  const cacheKey = [bucket, accessKeyId, secretAccessKey, process.env.YC_S3_REGION || '', process.env.YC_S3_ENDPOINT || ''].join('|');
  if (!kvHolder || kvHolder.key !== cacheKey) {
    kvHolder = { key: cacheKey, kv: createKv({ bucket, accessKeyId, secretAccessKey }) };
  }
  return {
    CAFE_DATA: kvHolder.kv,
    ADMIN_PIN: process.env.ADMIN_PIN || '',
    CASHIER_PIN: process.env.CASHIER_PIN || '',
    SESSION_SECRET: process.env.SESSION_SECRET || '',
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || '',
    VK_NOTIFY_TOKEN: process.env.VK_NOTIFY_TOKEN || '',
    VK_NOTIFY_IDS: process.env.VK_NOTIFY_IDS || '',
    VK_GROUP_ID: process.env.VK_GROUP_ID || '',
    VK_APP_SECRET: process.env.VK_APP_SECRET || '',
    VK_APP_ID: process.env.VK_APP_ID || ''
  };
}

function publicBase(context) {
  const configured = (process.env.CAFE_PUBLIC_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  const fnId = context && (context.functionName || context.functionId);
  return fnId ? 'https://functions.yandexcloud.net/' + fnId : 'https://functions.yandexcloud.net';
}

function headerValue(headers, name) {
  if (!headers) return '';
  const lower = name.toLowerCase();
  for (const k of Object.keys(headers)) {
    if (k.toLowerCase() === lower) {
      const v = headers[k];
      return Array.isArray(v) ? v.join(', ') : String(v == null ? '' : v);
    }
  }
  return '';
}

module.exports.handler = async function handler(event, context) {
  try {
    const worker = (await getWorker()).default;
    const env = getEnv();
    const method = String(event.httpMethod || 'GET').toUpperCase();
    const params = event.queryStringParameters && typeof event.queryStringParameters === 'object' ? event.queryStringParameters : {};
    const query = new URLSearchParams();
    Object.keys(params).forEach(function (k) {
      if (params[k] !== undefined && params[k] !== null) query.append(k, String(params[k]));
    });

    const headers = {};
    const incoming = event.headers && typeof event.headers === 'object' ? event.headers : {};
    Object.keys(incoming).forEach(function (k) {
      const v = incoming[k];
      if (v === undefined || v === null) return;
      headers[k.toLowerCase()] = Array.isArray(v) ? v.join(', ') : String(v);
    });

    // реальный IP клиента для лимитов (Yandex передаёт его в requestContext.identity.sourceIp)
    const sourceIp = (event.requestContext && event.requestContext.identity && event.requestContext.identity.sourceIp) ||
      headerValue(incoming, 'x-forwarded-for').split(',')[0].trim();
    if (sourceIp) headers['x-cafe-client-ip'] = sourceIp;

    const base = publicBase(context);
    headers['x-cafe-public-origin'] = base;
    headers['x-cafe-image-base'] = base;

    const rawPath = String(event.path || '');
    const isImage = method === 'GET' &&
      ((rawPath.indexOf('/api/image') === 0) || (params.id && /^img-[a-z0-9]+$/.test(String(params.id))));
    const targetPath = isImage ? '/api/image' : '/api';

    let body;
    if (method !== 'GET' && method !== 'HEAD') {
      if (event.body === undefined || event.body === null) {
        body = '';
      } else if (event.isBase64Encoded) {
        body = Buffer.from(String(event.body), 'base64');
      } else {
        body = String(event.body);
      }
    }
    const url = 'https://yandex.cafe.local' + targetPath + (query.toString() ? '?' + query.toString() : '');
    const request = new Request(url, { method: method, headers: headers, body: body });

    const response = await worker.fetch(request, env);
    const responseHeaders = {};
    response.headers.forEach(function (value, key) {
      responseHeaders[key] = value;
    });
    // Yandex Cloud Functions сам управляет частью заголовков; X-Content-Type-Options удаляется шлюзом — не мешаем
    delete responseHeaders['content-encoding'];
    delete responseHeaders['transfer-encoding'];
    const buf = Buffer.from(await response.arrayBuffer());
    const contentType = String(responseHeaders['content-type'] || '').toLowerCase();
    if (contentType.indexOf('image/') === 0) {
      return {
        statusCode: response.status,
        headers: responseHeaders,
        body: buf.toString('base64'),
        isBase64Encoded: true
      };
    }
    return {
      statusCode: response.status,
      headers: responseHeaders,
      body: buf.toString('utf8'),
      isBase64Encoded: false
    };
  } catch (e) {
    console.error('YANDEX_API_ERROR', e && e.stack || e);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      body: JSON.stringify({ ok: false, error: 'server_error' }),
      isBase64Encoded: false
    };
  }
};
