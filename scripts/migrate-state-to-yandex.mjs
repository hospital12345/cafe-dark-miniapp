/* Переносит текущее состояние (заказы, анкеты, каталог, seq) и загруженные картинки
   из старого API (Cloudflare/Vercel) в Yandex Object Storage нового API.
   Запуск: CAFE_ADMIN_PIN=... node scripts/migrate-state-to-yandex.mjs
   Ключи и бакет берутся из server/yandex/.deploy-state.json (или из переменных YC_*). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const { createKv } = require(path.join(root, 'server', 'yandex', 'lib', 's3-kv.js'));

const ORIGIN = 'https://hospital12345.github.io';
const OLD_URLS = [
  process.env.OLD_API_URL,
  'https://cafe-orders-api.vercel.app/api',
  'https://cafe-orders.cafe-dark-miniapp.workers.dev/api'
].filter(Boolean);
const PIN = process.env.CAFE_ADMIN_PIN || process.argv[2] || '';
if (!PIN) {
  console.error('Укажите код владельца в переменной CAFE_ADMIN_PIN');
  process.exit(1);
}

let stateCfg = {};
const stateFile = path.join(root, 'server', 'yandex', '.deploy-state.json');
if (fs.existsSync(stateFile)) {
  stateCfg = JSON.parse(fs.readFileSync(stateFile, 'utf8').replace(/^\uFEFF/, ''));
}
const kv = createKv({
  bucket: stateCfg.bucket || process.env.YC_BUCKET,
  accessKeyId: stateCfg.accessKeyId || process.env.YC_ACCESS_KEY_ID,
  secretAccessKey: stateCfg.secretAccessKey || process.env.YC_SECRET_ACCESS_KEY,
  region: stateCfg.region || process.env.YC_S3_REGION || 'ru-central1'
});
if (!kv.configured()) {
  console.error('Не настроены YC_BUCKET / YC_ACCESS_KEY_ID / YC_SECRET_ACCESS_KEY (или нет .deploy-state.json)');
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function postOld(body, token) {
  const payload = JSON.stringify(Object.assign({}, body, token ? { _auth: token } : {}));
  let lastErr = null;
  for (let round = 0; round < 3; round++) {
    for (const base of OLD_URLS) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 4000);
      try {
        const res = await fetch(base, {
          method: 'POST',
          headers: Object.assign({ 'Content-Type': 'application/json', Origin: ORIGIN },
            token ? { Authorization: 'Bearer ' + token } : {}),
          body: payload,
          signal: ctrl.signal
        });
        clearTimeout(timer);
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) {
          const err = new Error('old_api_' + (data.error || res.status));
          err.code = data.error || ('http_' + res.status);
          throw err;
        }
        return { base, data };
      } catch (e) {
        clearTimeout(timer);
        lastErr = e;
        await sleep(150);
      }
    }
  }
  throw lastErr || new Error('old_api_unavailable');
}

const login = await postOld({ action: 'admin-login', pin: PIN });
if (!login.data || !login.data.token) {
  console.error('Не удалось войти в старый API:', login.data);
  process.exit(1);
}
const token = login.data.token;
console.log('Старый API:', login.base, '| роль:', login.data.role);
const st = await postOld({ action: 'admin-state' }, token);
const d = st.data || {};
const orders = Array.isArray(d.orders) ? d.orders : [];
const surveys = Array.isArray(d.surveys) ? d.surveys : [];
const seq = d.seq && typeof d.seq === 'object' ? { date: String(d.seq.date || ''), n: Number(d.seq.n) || 0 } : { date: '', n: 0 };
const catalog = d.catalog && typeof d.catalog === 'object' ? d.catalog : { menu: [], offers: [] };

// Находим загруженные пользовательские картинки (img-...), чтобы перенести и их
const imgIds = new Set();
for (const list of [catalog.menu || [], catalog.offers || []]) {
  for (const it of list) {
    for (const v of [it.img, it.image]) {
      if (typeof v !== 'string') continue;
      const m = /\/api\/image\?id=(img-[a-z0-9]+)/.exec(v);
      if (m) imgIds.add(m[1]);
    }
  }
}
let copiedImages = 0;
for (const id of imgIds) {
  for (const base of OLD_URLS) {
    const origin = base.replace(/\/api\/?$/, '');
    const url = origin + '/api/image?id=' + id;
    const ctrl = new AbortController();
    const timer = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, 5000);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const mime = String(res.headers.get('content-type') || '').split(';')[0].trim();
      if (['image/jpeg', 'image/png', 'image/webp'].indexOf(mime) < 0) continue;
      const b64 = Buffer.from(await res.arrayBuffer()).toString('base64');
      await kv.put('img:' + id, JSON.stringify({ mime, b64 }));
      copiedImages += 1;
      break;
    } catch (e) { clearTimeout(timer); }
  }
}

const state = { orders, surveys, seq, catalog };
await kv.put('state', JSON.stringify(state));
console.log('Перенесено в Yandex Object Storage:');
console.log('  заказов:', orders.length, '| анкет:', surveys.length, '| меню:', (catalog.menu || []).length, '| предложений:', (catalog.offers || []).length);
console.log('  seq:', JSON.stringify(seq), '| картинок перенесено:', copiedImages, 'из', imgIds.size);
