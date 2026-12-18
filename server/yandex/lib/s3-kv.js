/* Адаптер хранилища для Yandex Object Storage (S3-совместимый API) без внешних зависимостей.
   Использует статический ключ доступа сервисного аккаунта (YC_ACCESS_KEY_ID / YC_SECRET_ACCESS_KEY)
   и бакет YC_BUCKET. Ключи те же, что и в Cloudflare KV:
     state            -> cafe-kv/state.json
     img:img-xxxx     -> cafe-kv/img_img-xxxx.json */
'use strict';

const crypto = require('node:crypto');

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}
function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}
function encodePath(objectPath) {
  return String(objectPath).split('/').map(function (seg) {
    return encodeURIComponent(seg).replace(/[!'()*]/g, function (c) {
      return '%' + c.charCodeAt(0).toString(16).toUpperCase();
    });
  }).join('/');
}

function createKv(options) {
  const opts = options || {};
  const bucket = opts.bucket || process.env.YC_BUCKET || '';
  const accessKey = opts.accessKeyId || process.env.YC_ACCESS_KEY_ID || '';
  const secretKey = opts.secretAccessKey || process.env.YC_SECRET_ACCESS_KEY || '';
  const endpoint = String(opts.endpoint || process.env.YC_S3_ENDPOINT || 'https://storage.yandexcloud.net').replace(/\/+$/, '');
  const region = String(opts.region || process.env.YC_S3_REGION || 'ru-central1');

  function pathFor(key) {
    return 'cafe-kv/' + String(key).replace(/[^a-zA-Z0-9._-]/g, '_') + '.json';
  }

  function sign(method, objectPath, payloadHash) {
    const base = new URL(endpoint);
    const host = base.host;
    const canonicalUri = '/' + bucket + '/' + encodePath(objectPath);
    const now = new Date();
    const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const dateStamp = amzDate.slice(0, 8);
    const canonicalHeaders = 'host:' + host + '\n' +
      'x-amz-content-sha256:' + payloadHash + '\n' +
      'x-amz-date:' + amzDate + '\n';
    const signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
    const canonicalRequest = [method, canonicalUri, '', canonicalHeaders, signedHeaders, payloadHash].join('\n');
    const scope = dateStamp + '/' + region + '/s3/aws4_request';
    const stringToSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256Hex(canonicalRequest)].join('\n');
    const kDate = hmac('AWS4' + secretKey, dateStamp);
    const kRegion = hmac(kDate, region);
    const kService = hmac(kRegion, 's3');
    const kSigning = hmac(kService, 'aws4_request');
    const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');
    const authorization = 'AWS4-HMAC-SHA256 Credential=' + accessKey + '/' + scope +
      ', SignedHeaders=' + signedHeaders + ', Signature=' + signature;
    return {
      url: endpoint + canonicalUri,
      headers: {
        'x-amz-date': amzDate,
        'x-amz-content-sha256': payloadHash,
        'Authorization': authorization
      }
    };
  }

  function configured() {
    return !!(bucket && accessKey && secretKey);
  }

  async function get(key) {
    if (!configured()) throw new Error('storage_not_configured');
    const payloadHash = sha256Hex('');
    const signed = sign('GET', pathFor(key), payloadHash);
    const res = await fetch(signed.url, { method: 'GET', headers: signed.headers });
    if (res.status === 404) return null;
    if (!res.ok) {
      const text = await res.text().catch(function () { return ''; });
      throw new Error('s3_get_' + res.status + ': ' + text.slice(0, 200));
    }
    return await res.text();
  }

  async function put(key, value) {
    if (!configured()) throw new Error('storage_not_configured');
    const body = String(value);
    const payloadHash = sha256Hex(body);
    const signed = sign('PUT', pathFor(key), payloadHash);
    const headers = Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, signed.headers);
    const res = await fetch(signed.url, { method: 'PUT', headers: headers, body: body });
    if (!res.ok) {
      const text = await res.text().catch(function () { return ''; });
      throw new Error('s3_put_' + res.status + ': ' + text.slice(0, 200));
    }
  }

  return { get, put, configured, pathFor };
}

module.exports = { createKv, sha256Hex };
